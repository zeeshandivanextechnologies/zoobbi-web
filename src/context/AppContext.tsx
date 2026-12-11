import React, { createContext, useContext, useState, useEffect } from 'react';
import type { 
  ViewMode, 
  Restaurant, 
  MenuItem, 
  CartItem, 
  OrderOptions, 
  ExclusiveOffer, 
  Review, 
  StoreOffer, 
  DineInClaim,
  CashbackHistoryItem,
  HomeBanner
} from '../types';
import {
  getDynamicImageUrl,
  DEFAULT_HERO_IMAGE,
  DEFAULT_LOGO_IMAGE,
  API_BASE_URL
} from '../utils/imageUtils';
import { isLtoOffer } from '../utils/cashbackUtils';

function parseDealPrice(valueStr: any): number {
  if (valueStr === null || valueStr === undefined) return 0.0;
  const str = String(valueStr).trim().replace('$', '').replace('₹', '').replace(/,/g, '');
  if (!str) return 0.0;
  const parsed = parseFloat(str);
  if (isNaN(parsed)) return 0.0;
  return parsed;
}

interface ApiDeal {
  _id: string;
  title: string;
  description?: string;
  image?: string;
  images?: string[];
  value?: string | number;
  discountedPrice?: string | number;
  originalPrice?: string | number;
  rating?: number;
  numReviews?: number;
  offerType?: string;
  dealType?: string;
  type?: string;
  rank?: number;
  endDate?: string;
  createdAt?: string;
  category?: string;
  dealsCount?: number;
  redemptionExpiry?: string;
  purchaseExpiry?: string;
  isActive?: boolean;
  itemType?: string;
  comboContents?: ApiComboSlot[];
  customizations?: ApiCustomizationGroup[];
  variants?: ApiVariant[];
  toppings?: ApiToppingItem[];
  taxPercentage?: number;
  pstPercentage?: number;
  business?: {
    _id: string;
    businessName: string;
    logo?: string;
    images?: string[];
    formattedAddress?: string;
    phone?: string;
    rating?: number;
    numReviews?: number;
    cuisineType?: string;
    defaultTaxPercentage?: number;
    defaultPstPercentage?: number;
    socialLinks?: {
      ubereats?: string;
      doordash?: string;
      skipthedishes?: string;
    };
    businessHours?: any;
    pickupSettings?: any;
  };
}

interface ApiComboSlot {
  slotLabel?: string;
  itemName?: string;
  quantity?: number;
  isSwappable?: boolean;
  swapOptions?: string[];
}

interface ApiCustomizationOption {
  name?: string;
  price?: string | number;
}

interface ApiCustomizationGroup {
  groupName?: string;
  name?: string;
  selectionType?: string;
  displayStyle?: string;
  required?: boolean;
  minSelection?: number;
  maxSelection?: number;
  options?: ApiCustomizationOption[];
}

interface ApiVariant {
  name?: string;
  price?: string | number;
}

interface ApiToppingItem {
  name?: string;
  price?: string | number;
}

/** Days remaining until an ISO/date string, mirroring the Android daysLeft calculation. */
function calcDaysLeft(dateValue?: string): number {
  if (!dateValue) return 7;
  const parsed = Date.parse(dateValue);
  if (isNaN(parsed)) return 7;
  return Math.floor((parsed - Date.now()) / (1000 * 60 * 60 * 24));
}

/** Haversine distance in km between two lat/lng points */
function calcDistanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function getBusinessDistanceString(biz: any, userLat: number, userLng: number, fallback = '3.2 km'): string {
  try {
    const coords = biz?.location?.coordinates;
    if (Array.isArray(coords) && coords.length >= 2) {
      const lng = Number(coords[0]);
      const lat = Number(coords[1]);
      if (!isNaN(lat) && !isNaN(lng) && (lat !== 0 || lng !== 0)) {
        const km = calcDistanceKm(userLat, userLng, lat, lng);
        if (km < 1000) {
          return `${km.toFixed(1)} km`;
        }
      }
    }
    if (typeof biz?.lat === 'number' && typeof biz?.lng === 'number') {
      const km = calcDistanceKm(userLat, userLng, biz.lat, biz.lng);
      if (km < 1000) {
        return `${km.toFixed(1)} km`;
      }
    }
  } catch {
    // ignore
  }
  return fallback;
}

function parseTimeMinutes(timeStr?: string): number | null {
  if (!timeStr) return null;
  const clean = timeStr.replace(/\+/g, ' ').trim();
  const match12 = clean.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (match12) {
    let h = parseInt(match12[1], 10);
    const m = parseInt(match12[2], 10);
    const ampm = match12[3].toUpperCase();
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    return h * 60 + m;
  }
  const match24 = clean.match(/^(\d{1,2}):(\d{2})$/);
  if (match24) {
    return parseInt(match24[1], 10) * 60 + parseInt(match24[2], 10);
  }
  return null;
}

function computeBusinessStatus(businessHours: any): { status: 'Open' | 'Close'; closeTime?: string } {
  try {
    if (!businessHours || typeof businessHours !== 'object') {
      return { status: 'Open', closeTime: 'Until 10:00 PM' };
    }
    const now = new Date();
    const dayName = now.toLocaleDateString('en-US', { weekday: 'long' });
    const shortDay = now.toLocaleDateString('en-US', { weekday: 'short' });
    const dayEntry =
      businessHours[dayName] ||
      businessHours[dayName.toLowerCase()] ||
      businessHours[shortDay] ||
      businessHours[shortDay.toLowerCase()];

    if (!dayEntry) {
      return { status: 'Open', closeTime: 'Until 10:00 PM' };
    }
    if (dayEntry.isClosed || String(dayEntry.status || '').toLowerCase() === 'closed') {
      const openStr = (dayEntry.open || '09:00 AM').replace(/\+/g, ' ').trim();
      return { status: 'Close', closeTime: `Opens at ${openStr}` };
    }
    const openStr = (dayEntry.open || '09:00 AM').replace(/\+/g, ' ').trim();
    const closeStr = (dayEntry.close || '10:00 PM').replace(/\+/g, ' ').trim();
    const openMins = parseTimeMinutes(openStr);
    const closeMins = parseTimeMinutes(closeStr);
    const nowMins = now.getHours() * 60 + now.getMinutes();

    if (openMins !== null && closeMins !== null) {
      const isOpen =
        closeMins > openMins
          ? nowMins >= openMins && nowMins <= closeMins
          : nowMins >= openMins || nowMins <= closeMins;
      if (!isOpen) {
        return { status: 'Close', closeTime: `Until ${openStr}` };
      }
    }
    return { status: 'Open', closeTime: `Until ${closeStr}` };
  } catch {
    return { status: 'Open', closeTime: 'Until 10:00 PM' };
  }
}

/** Formats the redemption deadline as "dd MMMM yyyy (Until closing time: hh:mm A)" from a base date + redemptionExpiry days. */
function calcRedemptionDate(deal: ApiDeal): string {
  try {
    const days = parseInt(String(deal.redemptionExpiry ?? '').replace(/[^0-9]/g, ''), 10);
    const dayOffset = isNaN(days) ? 45 : days;
    const base = Date.parse(deal.createdAt || deal.endDate || '');
    if (isNaN(base)) return '26 June 2026';
    const d = new Date(base);
    d.setDate(d.getDate() + dayOffset);
    const dateStr = d.toLocaleDateString('en-US', { day: '2-digit', month: 'long', year: 'numeric' });
    const dayName = d.toLocaleDateString('en-US', { weekday: 'long' });
    const bizHours = deal.business?.businessHours as Record<string, { open?: string; close?: string; status?: string }> | undefined;
    const dayHours = (bizHours && bizHours[dayName]) || (bizHours && Object.values(bizHours).find(h => h?.status?.toLowerCase() !== 'closed'));
    const rawClose = (dayHours?.close || '10:00 PM').replace(/\+/g, ' ').trim();
    return `${dateStr} (Until closing time: ${rawClose})`;
  } catch {
    return '26 June 2026';
  }
}

/** Maps a raw API deal into the ExclusiveOffer shape used by the LTO views. */
function mapDealToExclusiveOffer(deal: ApiDeal, userLat = DEFAULT_LAT, userLng = DEFAULT_LNG): ExclusiveOffer {
  const businessName = (deal.business?.businessName || 'Zoobbi Merchant').replace(/\+/g, ' ');

  const offerPriceNum = parseDealPrice(deal.value ?? deal.discountedPrice);
  const originalPriceNum = deal.originalPrice
    ? parseDealPrice(deal.originalPrice)
    : (offerPriceNum > 0 ? offerPriceNum * 2 : 0);

  const originalPrice = `$${originalPriceNum.toFixed(2)}`;
  const offerPrice = `$${offerPriceNum.toFixed(2)}`;

  let discountText = 'Limited Time Offer';
  if (deal.dealType === 'discount' && deal.value !== undefined && deal.value !== null) {
    discountText = `${String(deal.value).replace(/[₹$]/g, '').trim()}% off`;
  } else if (originalPriceNum > offerPriceNum && originalPriceNum > 0) {
    discountText = `${Math.round(((originalPriceNum - offerPriceNum) / originalPriceNum) * 100)}% off`;
  } else if (offerPriceNum > 0) {
    discountText = `$${offerPriceNum.toFixed(2)} off`;
  }

  const rawImage = (deal.images && deal.images[0]) || deal.image;
  const isBirthday = Boolean(
    (deal as any).isBirthdayOffer ||
    String((deal as any).targetAudience || '').toLowerCase() === 'birthday' ||
    String(deal.offerType || '').toLowerCase() === 'birthday'
  );
  const noExpiry = isBirthday || !deal.endDate;

  return {
    id: deal._id,
    merchantName: businessName,
    category: deal.category || deal.offerType || '',
    distance: deal.type === 'online' ? 'Online Deal' : getBusinessDistanceString(deal.business, userLat, userLng, '3.2 km'),
    address: (deal.business?.formattedAddress || '').replace(/\+/g, ' '),
    title: (deal.title || 'Exclusive Offer').replace(/\+/g, ' '),
    description: (deal.description || '').replace(/\+/g, ' '),
    originalPrice,
    offerPrice,
    discountText,
    daysLeftCount: calcDaysLeft(deal.endDate),
    redemptionDate: noExpiry ? 'No Expiry' : calcRedemptionDate(deal),
    logoUrl: deal.business?.logo ? getDynamicImageUrl(deal.business.logo, DEFAULT_LOGO_IMAGE) : null,
    imageUrl: rawImage ? getDynamicImageUrl(rawImage, '') : null,
    status: 'Active',
    rating: deal.rating ?? deal.business?.rating ?? 0,
    numReviews: deal.numReviews ?? deal.business?.numReviews ?? 0,
    phone: deal.business?.phone,
    businessId: deal.business?._id,
    cuisineType: deal.business?.cuisineType,
    dealsCount: deal.dealsCount,
    purchaseExpiry: deal.purchaseExpiry,
    redemptionExpiry: deal.redemptionExpiry,
    taxPercentage: typeof (deal as any).taxPercentage === 'number' ? (deal as any).taxPercentage : (deal.business?.defaultTaxPercentage ?? 13.0),
    pstPercentage: typeof (deal as any).pstPercentage === 'number' ? (deal as any).pstPercentage : (deal.business?.defaultPstPercentage ?? 0.0),
    isBirthdayOffer: isBirthday,
    targetAudience: (deal as any).targetAudience,
    noExpiry,
  };
}

// Default coordinates (Mississauga, ON) used for geo-filtered deal requests
// when browser geolocation is unavailable or denied.
const DEFAULT_LAT = 43.6369188;
const DEFAULT_LNG = -79.6238539;

function getCurrentCoords(): Promise<{ lat: number; lng: number }> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) {
      resolve({ lat: DEFAULT_LAT, lng: DEFAULT_LNG });
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => resolve({ lat: DEFAULT_LAT, lng: DEFAULT_LNG }),
      { timeout: 6000, maximumAge: 600000 }
    );
  });
}

interface AppContextType {
  currentView: ViewMode;
  setCurrentView: (view: ViewMode) => void;
  itemDetailOriginView: ViewMode;
  setItemDetailOriginView: (view: ViewMode) => void;
  targetCartRestaurantId: string | null;
  setTargetCartRestaurantId: (id: string | null) => void;
  openCartForRestaurant: (restaurantId?: string | null) => void;
  restaurants: Restaurant[];
  selectedRestaurant: Restaurant | null;
  selectedMenuItem: MenuItem | null;
  setSelectedRestaurantId: (id: string) => void;
  setSelectedMenuItemId: (id: string | null) => void;
  cart: CartItem[];
  addToCart: (item: MenuItem, restaurantId: string, restaurantName: string, quantity?: number, selectedOptions?: string, specialInstructions?: string, explicitUnitPrice?: number) => void;
  removeFromCart: (cartItemId: string) => void;
  updateQuantity: (cartItemId: string, newQty: number) => void;
  clearCart: () => void;
  clearCartForRestaurant: (restaurantId: string) => void;
  cartTotal: number;
  cartCount: number;
  orderOptions: OrderOptions;
  setOrderOptions: React.Dispatch<React.SetStateAction<OrderOptions>>;
  toggleFollowRestaurant: (id: string) => void;
  toggleFavoriteItem: (id: string) => void;
  favoriteItemIds: string[];
  favoriteBusinessIds: string[];
  toggleFavoriteBusiness: (businessId: string) => void;
  recentBusinessIds: string[];
  recordBusinessVisit: (businessId: string) => void;
  clearRecentBusinesses: () => void;
  mutedBusinessIds: string[];
  toggleMuteBusiness: (businessId: string) => Promise<void>;
  cancelAndRefundOrder: (orderId: string, reason?: string) => Promise<{ success: boolean; message: string }>;
  reportDeal: (dealId: string, reason: string, details?: string) => Promise<{ success: boolean; message: string }>;
  refreshReviewsForRestaurant: (restaurantId?: string) => Promise<void>;
  location: string;
  setLocation: (loc: string) => void;
  locations: string[];
  detectCurrentLocation: () => void;
  isDetectingLocation: boolean;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isMobileFrame: boolean;
  setIsMobileFrame: React.Dispatch<React.SetStateAction<boolean>>;
  isLoggedIn: boolean;
  user: {
    _id: string;
    name?: string;
    firstName?: string;
    lastName?: string;
    dob?: string;
    gender?: string;
    email?: string;
    mobile?: string;
    city?: string;
    state?: string;
    isProfileComplete?: boolean;
    profileImage?: string;
    cashbackBalance?: number;
  } | null;
  showAuthModal: boolean;
  setShowAuthModal: (show: boolean) => void;
  showAuthBarrier: boolean;
  setShowAuthBarrier: (show: boolean) => void;
  requireAuth: () => boolean;
  checkUser: (mobile: string, role?: string) => Promise<{ exists: boolean; isComplete: boolean }>;
  uploadProfileImage: (file: File) => Promise<{ success: boolean; url?: string; message?: string }>;
  sendOtp: (mobile: string) => Promise<{ success: boolean; message: string }>;
  verifyOtp: (mobile: string, otp: string) => Promise<{ success: boolean; message: string; isProfileComplete?: boolean }>;
  completeProfile: (
    nameOrData: string | {
      firstName: string;
      lastName: string;
      name?: string;
      dob: string;
      gender: string;
      email: string;
      mobile?: string;
      state?: string;
      city?: string;
      profileImage?: string | null;
    },
    email?: string,
    city?: string
  ) => Promise<{ success: boolean; message: string }>;
  logout: () => void;
  token: string | null;
  cashbackBalance: number;
  updateCashbackBalance: (newBalance: number) => void;
  cashbackHistory: CashbackHistoryItem[];
  fetchCashbackWallet: () => Promise<{ balance: number; history: CashbackHistoryItem[] }>;
  fetchUserProfile: () => Promise<void>;
  userPurchases: any[];
  fetchUserPurchases: () => Promise<any[]>;
  ltoDeals: ExclusiveOffer[];
  ltoCategories: string[];
  selectedLtoDeal: ExclusiveOffer | null;
  setSelectedLtoDeal: (deal: ExclusiveOffer | null) => void;
  navigateToLtoDetail: (deal: ExclusiveOffer) => void;
  purchasedLtoDealIds: string[];
  purchaseLtoDeal: (dealId: string) => void;
  activeLtoPurchase: any | null;
  setActiveLtoPurchase: (p: any | null) => void;
  claimLtoDeal: (dealId: string) => Promise<{ success: boolean; purchase?: any; message?: string }>;
  isLtoPurchased: (dealId: string) => boolean;
  getLtoPurchase: (dealId: string) => any | null;
  dineInClaims: DineInClaim[];
  selectedDineInClaim: { claim?: DineInClaim; restaurant?: Restaurant; offer?: StoreOffer } | null;
  setSelectedDineInClaim: (data: { claim?: DineInClaim; restaurant?: Restaurant; offer?: StoreOffer } | null) => void;
  navigateToDineInQR: (claim?: DineInClaim, restaurant?: Restaurant, offer?: StoreOffer) => void;
  claimDineInOffer: (restaurant: Restaurant, offer: StoreOffer) => DineInClaim;
  getClaimedDineInOffer: (restaurantId: string, offerId?: string) => DineInClaim | undefined;
  productMarkupPercent: number;
  userCashbackPercent: number;
  banners: HomeBanner[];
  fetchBanners: () => Promise<void>;
  followingIds: string[];
  fetchFollowing: () => Promise<void>;
  isFollowing: (businessId: string) => boolean;
}

const getInitialRouteState = (): { view: ViewMode; businessId: string } => {
  if (typeof window === 'undefined') return { view: 'home', businessId: '' };
  
  const pathname = window.location.pathname;
  const pathParts = pathname.split('/').filter(Boolean);
  
  // 1. Path-based /business/:id, /share/business/:id, or /web/business/:id
  const bizIndex = pathParts.indexOf('business');
  if (bizIndex !== -1 && pathParts[bizIndex + 1]) {
    return { view: 'restaurant-profile', businessId: pathParts[bizIndex + 1] };
  }
  if (pathParts[0] === 'share' && pathParts.length >= 2) {
    return { view: 'restaurant-profile', businessId: pathParts[1] };
  }
  
  // 2. Query param ?type=business&id=..., ?businessId=..., ?business=..., ?id=...
  const params = new URLSearchParams(window.location.search);
  const qType = (params.get('type') || '').toLowerCase();
  const qId = params.get('id') || '';
  const qBizId = params.get('businessId') || 
                 params.get('business') || 
                 (qType === 'business' ? qId : (!qType && qId ? qId : ''));
  if (qBizId) {
    return { view: 'restaurant-profile', businessId: qBizId };
  }

  // 3. Other views like /lto or /cart
  if (pathParts.includes('lto') || qType === 'lto' || qType === 'deal' || qType === 'exclusive_offer') return { view: 'lto', businessId: '' };
  if (pathParts.includes('cart')) return { view: 'cart', businessId: '' };
  if (pathParts.includes('profile')) return { view: 'profile', businessId: '' };
  if (pathParts.includes('favorites')) return { view: 'favorites', businessId: '' };

  return { view: 'home', businessId: '' };
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const initialRoute = React.useMemo(() => getInitialRouteState(), []);
  const [currentView, setCurrentView] = useState<ViewMode>(() => initialRoute.view);
  const [itemDetailOriginView, setItemDetailOriginView] = useState<ViewMode>('restaurant-profile');
  const [targetCartRestaurantId, setTargetCartRestaurantId] = useState<string | null>(null);

  const handleSetCurrentView = React.useCallback((nextView: ViewMode) => {
    if (nextView === 'restaurant-detail' && currentView !== 'restaurant-detail') {
      setItemDetailOriginView(currentView);
    }
    setCurrentView(nextView);
  }, [currentView]);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurantId, setSelectedRestaurantId] = useState<string>(() => initialRoute.businessId);
  const [selectedMenuItemId, setSelectedMenuItemId] = useState<string | null>(null);
  const [favoriteItemIds, setFavoriteItemIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('zoobbi_favorite_items');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [favoriteBusinessIds, setFavoriteBusinessIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('zoobbi_favorite_businesses');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [recentBusinessIds, setRecentBusinessIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('zoobbi_recent_businesses');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [mutedBusinessIds, setMutedBusinessIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('zoobbi_muted_businesses');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [location, setLocation] = useState<string>('');
  const [locations, setLocations] = useState<string[]>([
    'Mississauga',
    'Toronto',
    'Brampton',
    'Scarborough',
    'Etobicoke',
    'Markham',
    'Vaughan',
    'Oakville'
  ]);
  const [isDetectingLocation, setIsDetectingLocation] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isMobileFrame, setIsMobileFrame] = useState<boolean>(true);

  // Authentication State Variables
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    return localStorage.getItem('zoobbi_is_logged_in') === 'true';
  });
  const [user, setUser] = useState<any>(() => {
    const saved = localStorage.getItem('zoobbi_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [token, setToken] = useState<string | null>(() => {
    return localStorage.getItem('zoobbi_token');
  });
  const [showAuthModal, setShowAuthModal] = useState<boolean>(false);
  const [showAuthBarrier, setShowAuthBarrier] = useState<boolean>(false);

  // Cashback Wallet & Balance State (Live from Backend)
  const [cashbackBalance, setCashbackBalance] = useState<number>(() => {
    try {
      const saved = localStorage.getItem('zoobbi_cashback_balance');
      if (saved !== null && !isNaN(parseFloat(saved))) return parseFloat(saved);
      const userBal = user?.cashbackBalance;
      if (typeof userBal === 'number') return userBal;
      return 0.00;
    } catch {
      return 0.00;
    }
  });

  const [cashbackHistory, setCashbackHistory] = useState<CashbackHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem('zoobbi_cashback_history');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [productMarkupPercent, setProductMarkupPercent] = useState<number>(0);
  const [userCashbackPercent, setUserCashbackPercent] = useState<number>(3);
  const [banners, setBanners] = useState<HomeBanner[]>([]);

  // User Followed Businesses State
  const [followingIds, setFollowingIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('zoobbi_following_ids');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const isFollowing = (businessId: string): boolean => {
    return followingIds.includes(businessId);
  };

  const fetchFollowing = async () => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/users/following`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const ids: string[] = (data.following || []).map((f: any) => typeof f === 'string' ? f : (f._id || f.id || String(f)));
        setFollowingIds(ids);
        localStorage.setItem('zoobbi_following_ids', JSON.stringify(ids));
        setRestaurants(prev => prev.map(r => ({
          ...r,
          isFollowing: ids.includes(r.id)
        })));
      }
    } catch (e) {
      console.warn('Could not fetch user following list:', e);
    }
  };

  const fetchUserFavoritesAndMuted = async () => {
    if (!token) return;
    try {
      const [favDealsRes, favBizRes, mutedRes] = await Promise.all([
        fetch(`${API_BASE_URL}/users/favorites`, { headers: { 'Authorization': `Bearer ${token}` } }).catch(() => null),
        fetch(`${API_BASE_URL}/users/favorite-businesses`, { headers: { 'Authorization': `Bearer ${token}` } }).catch(() => null),
        fetch(`${API_BASE_URL}/users/muted`, { headers: { 'Authorization': `Bearer ${token}` } }).catch(() => null),
      ]);

      if (favDealsRes && favDealsRes.ok) {
        const data = await favDealsRes.json();
        const list = Array.isArray(data) ? data : (data.favorites || []);
        const ids: string[] = list.map((d: any) => typeof d === 'string' ? d : (d._id || d.id)).filter(Boolean);
        setFavoriteItemIds(ids);
        localStorage.setItem('zoobbi_favorite_items', JSON.stringify(ids));
      }

      if (favBizRes && favBizRes.ok) {
        const data = await favBizRes.json();
        const list = Array.isArray(data) ? data : (data.favoriteBusinesses || []);
        const ids: string[] = list.map((b: any) => typeof b === 'string' ? b : (b._id || b.id)).filter(Boolean);
        setFavoriteBusinessIds(ids);
        localStorage.setItem('zoobbi_favorite_businesses', JSON.stringify(ids));
        setRestaurants(prev => prev.map(r => ({ ...r, isFavorite: ids.includes(r.id) })));
      }

      if (mutedRes && mutedRes.ok) {
        const data = await mutedRes.json();
        const list = Array.isArray(data) ? data : (data.muted || []);
        const ids: string[] = list.map((m: any) => typeof m === 'string' ? m : (m._id || m.id)).filter(Boolean);
        setMutedBusinessIds(ids);
        localStorage.setItem('zoobbi_muted_businesses', JSON.stringify(ids));
      }
    } catch (e) {
      console.warn('Could not fetch favorites/muted lists:', e);
    }
  };

  const fetchBanners = async () => {
    try {
      const res = await fetch(`${API_BASE_URL}/banners?platform=web&targetApp=user_app`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          setBanners(data);
          return;
        }
      }
      // Fallback: try fetching all active banners if platform query returned empty
      const fallbackRes = await fetch(`${API_BASE_URL}/banners`);
      if (fallbackRes.ok) {
        const fallbackData = await fallbackRes.json();
        if (Array.isArray(fallbackData)) {
          setBanners(fallbackData);
        }
      }
    } catch (e) {
      console.warn('Error loading banners:', e);
    }
  };

  useEffect(() => {
    const fetchPublicSettings = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/admin/settings/public`);
        if (res.ok) {
          const data = await res.json();
          if (typeof data.productMarkupPercent === 'number') {
            setProductMarkupPercent(data.productMarkupPercent);
          }
          const userCb = typeof data.userCashbackPercent === 'number'
            ? data.userCashbackPercent
            : (typeof data.zoobbiCashbackPercent === 'number'
              ? data.zoobbiCashbackPercent
              : Math.max(0, (data.productMarkupPercent || 0) - (data.adminMarkupCutPercent || 0)));
          if (typeof userCb === 'number') {
            setUserCashbackPercent(userCb);
          }
        }
      } catch (e) {
        console.warn('Error loading public settings:', e);
      }
    };
    const fetchPublicCities = async () => {
      try {
        const res = await fetch(`${API_BASE_URL}/users/public/cities`);
        if (res.ok) {
          const data = await res.json();
          const list = Array.isArray(data) ? data : (data.cities || []);
          const cityNames: string[] = list
            .map((c: any) => typeof c === 'string' ? c : (c.name || c.city))
            .filter(Boolean);
          if (cityNames.length > 0) {
            setLocations(Array.from(new Set(cityNames)));
          }
        }
      } catch (e) {
        console.warn('Error loading public cities:', e);
      }
    };
    fetchPublicSettings();
    fetchPublicCities();
    fetchBanners();
  }, []);

  const [userPurchases, setUserPurchases] = useState<any[]>([]);

  const updateCashbackBalance = (newBalance: number) => {
    const cleanBal = Math.max(0, Math.round(newBalance * 100) / 100);
    setCashbackBalance(cleanBal);
    try {
      localStorage.setItem('zoobbi_cashback_balance', String(cleanBal));
      if (user) {
        const updatedUser = { ...user, cashbackBalance: cleanBal };
        setUser(updatedUser);
        localStorage.setItem('zoobbi_user', JSON.stringify(updatedUser));
      }
    } catch (e) {
      console.warn('Failed to persist cashback balance:', e);
    }
  };

  const computeCashbackFromPurchases = (purchasesList: any[]): number => {
    if (!Array.isArray(purchasesList) || purchasesList.length === 0) return 0.0;
    let localCalc = 0.0;
    for (const p of purchasesList) {
      const isCancelledOrRefunded = p.status === 'refunded' || (p.orderStatus && String(p.orderStatus).toLowerCase() === 'cancelled');
      const isPaymentSuccessful = p.status && String(p.status).toLowerCase() === 'succeeded';
      const isCompleted = p.cashbackCredited === true || (p.orderStatus && String(p.orderStatus).toLowerCase() === 'completed') || p.isRedeemed === true;
      const earned = (isPaymentSuccessful && isCompleted && !isCancelledOrRefunded) ? (Number(p.cashbackEarned) || 0) : 0;
      localCalc += earned - (Number(p.cashbackUsed) || 0);
      if (isCancelledOrRefunded) {
        const cbRefund = (p.refundBreakdown && Number(p.refundBreakdown.cashbackRefunded)) || (Number(p.cashbackUsed) || 0);
        localCalc += cbRefund;
      }
    }
    return Math.max(0, Math.round(localCalc * 100) / 100);
  };

  const fetchUserProfile = async (): Promise<void> => {
    if (!token) return;
    try {
      const res = await fetch(`${API_BASE_URL}/users/profile`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data) {
          setUser((prev: any) => {
            const updated = { ...prev, ...data };
            localStorage.setItem('zoobbi_user', JSON.stringify(updated));
            return updated;
          });
          if (typeof data.cashbackBalance === 'number' && data.cashbackBalance > 0) {
            setCashbackBalance(prev => {
              const next = Math.max(prev, data.cashbackBalance);
              localStorage.setItem('zoobbi_cashback_balance', String(next));
              return next;
            });
          }
        }
      }
    } catch (e) {
      console.warn('Error fetching user profile:', e);
    }
  };

  const fetchCashbackWallet = async (): Promise<{ balance: number; history: CashbackHistoryItem[] }> => {
    if (!token) {
      return { balance: cashbackBalance, history: cashbackHistory };
    }
    try {
      const res = await fetch(`${API_BASE_URL}/users/cashback-wallet`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const purchaseCalc = computeCashbackFromPurchases(userPurchases);
        const backendBal = typeof data.balance === 'number' ? data.balance : 0;
        const userBal = typeof user?.cashbackBalance === 'number' ? user.cashbackBalance : 0;
        const bal = Math.max(backendBal, purchaseCalc, userBal);
        const hist: CashbackHistoryItem[] = Array.isArray(data.history) ? data.history : [];
        setCashbackBalance(bal);
        setCashbackHistory(hist);
        localStorage.setItem('zoobbi_cashback_balance', String(bal));
        localStorage.setItem('zoobbi_cashback_history', JSON.stringify(hist));
        return { balance: bal, history: hist };
      }
    } catch (e) {
      console.warn('Error fetching cashback wallet API:', e);
    }
    return { balance: cashbackBalance, history: cashbackHistory };
  };

  useEffect(() => {
    if (token) {
      fetchUserProfile();
      fetchCashbackWallet();
      fetchUserPurchases();
      fetchFollowing();
      fetchUserFavoritesAndMuted();
    }
  }, [token]);

  const fetchUserPurchases = async (): Promise<any[]> => {
    if (!token) return [];
    try {
      const res = await fetch(`${API_BASE_URL}/payments/purchases`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        const data = await res.json();
        const purchases = data.purchases || [];
        setUserPurchases(purchases);

        const purchaseCalc = computeCashbackFromPurchases(purchases);
        if (purchaseCalc > 0) {
          setCashbackBalance(prev => {
            const next = Math.max(prev, purchaseCalc);
            localStorage.setItem('zoobbi_cashback_balance', String(next));
            return next;
          });
        }

        // Sync any API dine-in purchases into local dineInClaims
        const dineInPurchases = purchases.filter((p: any) => 
          p.couponType === 'DINE_IN' || p.deal?.offerType === 'dine_in' || p.deal?.type === 'dine_in'
        );
        if (dineInPurchases.length > 0) {
          setDineInClaims(prevClaims => {
            const merged = [...prevClaims];
            dineInPurchases.forEach((p: any) => {
              const rId = p.business?._id || p.business?.id || p.deal?.business?._id;
              const oId = p.dineInOffer?.offerId || p.dineInOffer?._id || p.orderId;
              const exists = merged.some(c => c.orderId === p.orderId || (c.restaurantId === rId && c.offerId === oId));
              if (!exists) {
                merged.unshift({
                  id: p._id || `claim-${Date.now()}`,
                  orderId: p.orderId || `DINE-${Math.floor(100000 + Math.random() * 900000)}`,
                  restaurantId: rId,
                  restaurantName: (p.business?.businessName || p.deal?.business?.businessName || 'Restaurant').replace(/\+/g, ' '),
                  restaurantAddress: p.business?.formattedAddress || p.deal?.business?.formattedAddress,
                  restaurantPhone: p.business?.phone || p.deal?.business?.phone,
                  offerId: oId || 'dine-in-offer',
                  offerTitle: (p.dineInOffer?.title || p.deal?.title || 'Dine-in Discount').replace(/\+/g, ' '),
                  discountValue: p.dineInOffer?.discountValue || p.deal?.value || '20%',
                  qrCode: p.qrCode || `ZOOBBI_DINEIN_${p.orderId}_${rId}`,
                  claimedAt: p.createdAt || new Date().toISOString(),
                  isRedeemed: p.isRedeemed || false,
                });
              }
            });
            localStorage.setItem('zoobbi_dine_in_claims', JSON.stringify(merged));
            return merged;
          });
        }
        return purchases;
      }
    } catch (e) {
      console.warn('Error fetching user purchases:', e);
    }
    return [];
  };

  // Limited Time Offers (LTO) State
  const [ltoDeals, setLtoDeals] = useState<ExclusiveOffer[]>([]);
  const [selectedLtoDeal, setSelectedLtoDeal] = useState<ExclusiveOffer | null>(null);
  const [activeLtoPurchase, setActiveLtoPurchase] = useState<any | null>(null);
  const [purchasedLtoDealIds, setPurchasedLtoDealIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('zoobbi_purchased_lto');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Dine-In Claims State
  const [dineInClaims, setDineInClaims] = useState<DineInClaim[]>(() => {
    try {
      const saved = localStorage.getItem('zoobbi_dine_in_claims');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [selectedDineInClaim, setSelectedDineInClaim] = useState<{ claim?: DineInClaim; restaurant?: Restaurant; offer?: StoreOffer } | null>(null);

  const navigateToDineInQR = (claim?: DineInClaim, restaurant?: Restaurant, offer?: StoreOffer) => {
    setSelectedDineInClaim({ claim, restaurant, offer });
    setCurrentView('dine-in-qr');
  };

  const claimDineInOffer = (restaurant: Restaurant, offer: StoreOffer): DineInClaim => {
    const existing = dineInClaims.find(
      c => c.restaurantId === restaurant.id && (c.offerId === offer._id || c.offerId === offer.id || c.offerId === offer.offerId)
    );
    if (existing) return existing;

    const randomOrderId = `ORD${Math.floor(100000 + Math.random() * 900000)}`;
    const newClaim: DineInClaim = {
      id: `claim-${Date.now()}`,
      orderId: randomOrderId,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      restaurantAddress: restaurant.address,
      restaurantPhone: restaurant.phone,
      offerId: offer._id || offer.id || offer.offerId || 'dine-in-offer',
      offerTitle: offer.title || 'Dine-in Offer',
      discountValue: offer.discountValue || 'Discount',
      qrCode: `ZOOBBI_DINEIN_${randomOrderId}_${restaurant.id}`,
      claimedAt: new Date().toISOString(),
      isRedeemed: false,
    };

    const updated = [newClaim, ...dineInClaims];
    setDineInClaims(updated);
    try {
      localStorage.setItem('zoobbi_dine_in_claims', JSON.stringify(updated));
    } catch (e) {
      console.error('Failed to save dine-in claim:', e);
    }

    // Hit backend API asynchronously if logged in
    if (token) {
      fetch(`${API_BASE_URL}/payments/claim-dine-in`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          businessId: restaurant.id,
          offerId: offer._id || offer.id || offer.offerId
        })
      }).catch(err => console.warn('Background dine-in claim sync note:', err));
    }

    return newClaim;
  };

  const getClaimedDineInOffer = (restaurantId: string, offerId?: string): DineInClaim | undefined => {
    return dineInClaims.find(c => {
      if (c.restaurantId !== restaurantId) return false;
      if (!offerId) return true;
      return c.offerId === offerId;
    });
  };

  const checkUser = async (mobile: string, role: string = 'user'): Promise<{ exists: boolean; isComplete: boolean }> => {
    try {
      const res = await fetch(`${API_BASE_URL}/users/check/${mobile}?role=${role}`);
      if (res.ok) {
        const data = await res.json();
        return {
          exists: Boolean(data.exists),
          isComplete: Boolean(data.isComplete),
        };
      }
      return { exists: false, isComplete: false };
    } catch (e) {
      console.warn('checkUser failed:', e);
      return { exists: false, isComplete: false };
    }
  };

  const uploadProfileImage = async (file: File): Promise<{ success: boolean; url?: string; message?: string }> => {
    try {
      const activeToken = token || localStorage.getItem('zoobbi_token');
      const formData = new FormData();
      formData.append('image', file);
      const headers: Record<string, string> = {};
      if (activeToken) {
        headers['Authorization'] = `Bearer ${activeToken}`;
      }
      const res = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        headers,
        body: formData,
      });
      const data = await res.json();
      if (res.ok && data.url) {
        return { success: true, url: data.url };
      }
      return { success: false, message: data.message || 'Image upload failed' };
    } catch (e: any) {
      console.warn('uploadProfileImage failed:', e);
      return { success: false, message: 'Image upload failed' };
    }
  };

  const sendOtp = async (mobile: string): Promise<{ success: boolean; message: string }> => {
    try {
      const res = await fetch(`${API_BASE_URL}/users/send-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, role: 'user' }),
      });
      const data = await res.json();
      if (res.ok) {
        return { success: true, message: data.message || 'OTP sent successfully via SMS' };
      }
      return { success: false, message: data.message || 'Failed to send OTP' };
    } catch (e: any) {
      console.warn('sendOtp failed, fallback to mock:', e);
      return { success: true, message: 'OTP sent (Mock Fallback)' };
    }
  };

  const verifyOtp = async (mobile: string, otp: string): Promise<{ success: boolean; message: string; isProfileComplete?: boolean }> => {
    try {
      const res = await fetch(`${API_BASE_URL}/users/verify-otp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mobile, otp }),
      });
      const data = await res.json();
      if (res.ok && data.token) {
        const profileComplete = Boolean(data.isProfileComplete);
        setUser(data);
        setToken(data.token);
        localStorage.setItem('zoobbi_user', JSON.stringify(data));
        localStorage.setItem('zoobbi_token', data.token);

        if (profileComplete) {
          setIsLoggedIn(true);
          localStorage.setItem('zoobbi_is_logged_in', 'true');
        } else {
          setIsLoggedIn(false);
          localStorage.setItem('zoobbi_is_logged_in', 'false');
        }

        if (data.following && Array.isArray(data.following)) {
          const ids: string[] = data.following.map((f: any) => typeof f === 'string' ? f : (f._id || f.id));
          setFollowingIds(ids);
          localStorage.setItem('zoobbi_following_ids', JSON.stringify(ids));
        } else {
          // Fetch following list with newly acquired token
          setTimeout(() => fetchFollowing(), 100);
        }

        return { success: true, message: 'Verified successfully', isProfileComplete: profileComplete };
      }
      return { success: false, message: data.message || 'Invalid OTP' };
    } catch (e: any) {
      console.warn('verifyOtp failed, fallback to mock:', e);
      if (otp === '1234' || otp.length >= 4) {
        const mockUser = {
          _id: 'mock-user-123',
          name: '',
          email: '',
          mobile,
          token: 'mock-jwt-token',
          isProfileComplete: false
        };
        setIsLoggedIn(false);
        setUser(mockUser);
        setToken(mockUser.token);
        localStorage.setItem('zoobbi_is_logged_in', 'false');
        localStorage.setItem('zoobbi_user', JSON.stringify(mockUser));
        localStorage.setItem('zoobbi_token', mockUser.token);
        return { success: true, message: 'Verified successfully (Mock)', isProfileComplete: false };
      }
      return { success: false, message: 'Invalid OTP (use 1234 for mock)' };
    }
  };

  const completeProfile = async (
    nameOrData: string | {
      firstName: string;
      lastName: string;
      name?: string;
      dob: string;
      gender: string;
      email: string;
      mobile?: string;
      state?: string;
      city?: string;
      profileImage?: string | null;
    },
    emailArg?: string,
    cityArg?: string
  ): Promise<{ success: boolean; message: string }> => {
    const activeToken = token || localStorage.getItem('zoobbi_token');
    const payload = typeof nameOrData === 'string'
      ? {
          firstName: nameOrData.trim().split(' ')[0] || nameOrData.trim(),
          lastName: nameOrData.trim().split(' ').slice(1).join(' ') || '',
          name: nameOrData.trim(),
          dob: user?.dob || '',
          gender: user?.gender || 'Male',
          email: emailArg || user?.email || '',
          mobile: user?.mobile || '',
          state: user?.state || '',
          city: cityArg ?? user?.city ?? '',
          profileImage: user?.profileImage || undefined,
        }
      : {
          firstName: nameOrData.firstName,
          lastName: nameOrData.lastName,
          name: nameOrData.name || `${nameOrData.firstName} ${nameOrData.lastName}`.trim(),
          dob: nameOrData.dob,
          gender: nameOrData.gender,
          email: nameOrData.email,
          mobile: nameOrData.mobile || user?.mobile || '',
          state: nameOrData.state ?? '',
          city: nameOrData.city ?? '',
          ...(nameOrData.profileImage ? { profileImage: nameOrData.profileImage } : {}),
        };

    try {
      const res = await fetch(`${API_BASE_URL}/users/profile`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${activeToken}`
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        const updatedUser = { ...user, ...payload, ...data, isProfileComplete: true };
        setUser(updatedUser);
        setIsLoggedIn(true);
        localStorage.setItem('zoobbi_user', JSON.stringify(updatedUser));
        localStorage.setItem('zoobbi_is_logged_in', 'true');
        return { success: true, message: 'Profile completed successfully' };
      }
      return { success: false, message: data.message || 'Failed to update profile' };
    } catch (e: any) {
      console.warn('completeProfile failed, fallback to mock:', e);
      const updatedUser = { ...user, ...payload, isProfileComplete: true };
      setUser(updatedUser);
      setIsLoggedIn(true);
      localStorage.setItem('zoobbi_user', JSON.stringify(updatedUser));
      localStorage.setItem('zoobbi_is_logged_in', 'true');
      return { success: true, message: 'Profile completed successfully (Mock)' };
    }
  };

  const logout = () => {
    setIsLoggedIn(false);
    setUser(null);
    setToken(null);
    setFollowingIds([]);
    localStorage.removeItem('zoobbi_is_logged_in');
    localStorage.removeItem('zoobbi_user');
    localStorage.removeItem('zoobbi_token');
    localStorage.removeItem('zoobbi_following_ids');
    setRestaurants(prev => prev.map(r => ({ ...r, isFollowing: false })));
    showToast('Logged out successfully');
  };

  const requireAuth = (): boolean => {
    if (!isLoggedIn) {
      setShowAuthModal(true);
      return false;
    }
    return true;
  };

  const detectCurrentLocation = () => {
    if (typeof window === 'undefined' || !('geolocation' in navigator)) return;
    setIsDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          const res = await fetch(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lng}&localityLanguage=en`);
          if (res.ok) {
            const data = await res.json();
            const city = data.city || data.locality || data.principalSubdivision;
            if (city) {
              setLocation(city);
            }
          }
        } catch (e) {
          console.error('Failed to detect current location:', e);
        } finally {
          setIsDetectingLocation(false);
        }
      },
      (err) => {
        console.warn('Geolocation permission or detection error:', err);
        setIsDetectingLocation(false);
      },
      { timeout: 10000 }
    );
  };

  useEffect(() => {
    detectCurrentLocation();
  }, []);

  useEffect(() => {
    async function loadDynamicData() {
      try {
        const businessMap = new Map<string, Restaurant>();
        const coords = await getCurrentCoords();

        // 1. Fetch Businesses from API
        try {
          const bizRes = await fetch(`${API_BASE_URL}/business`);
          if (bizRes.ok) {
            const bizData = await bizRes.json();
            const bizList = Array.isArray(bizData) ? bizData : (bizData.businesses || []);
            bizList.forEach((b: any) => {
              const bId = b._id || b.id;
              if (bId) {
                const logo = getDynamicImageUrl(b.logo, DEFAULT_LOGO_IMAGE);
                const heroImgRaw = b.images?.[0] || b.bannerImage || b.coverImage;
                const heroImage = getDynamicImageUrl(heroImgRaw, DEFAULT_HERO_IMAGE);
                const ambianceImages = (b.images && b.images.length > 0)
                  ? b.images.map((img: string) => getDynamicImageUrl(img, DEFAULT_HERO_IMAGE))
                  : [heroImage];

                const rawOffers: any[] = b.storeOffers || (b.storeOffer ? [b.storeOffer] : []);
                const mappedStoreOffers = rawOffers.filter(o => o && (o.offerType || o.title)).map((o: any) => ({
                  _id: o._id || o.id,
                  id: o.id || o._id,
                  title: (o.title || (o.offerType === 'DINE_IN' ? 'Dine-in Special' : 'Cashback Offer')).replace(/\+/g, ' '),
                  description: o.description || 'Special store offer.',
                  offerType: o.offerType || (o.title?.toLowerCase().includes('dine') ? 'DINE_IN' : 'DISCOUNT'),
                  discountValue: o.discountValue || (o.offerType === 'DINE_IN' ? '20% Dine-in' : '15%'),
                  minSpend: o.minSpend || '0',
                  validDays: o.validDays || '7 Days',
                  targetAudience: o.targetAudience || 'All Customers',
                  bannerTheme: o.bannerTheme || (o.offerType === 'DINE_IN' ? 'teal' : 'emerald'),
                  isActive: o.isActive !== false,
                  maxClaims: o.maxClaims,
                  totalClaims: o.totalClaims || 0,
                }));

                const primaryOffer = mappedStoreOffers[0] || (b.storeOffer ? {
                  _id: b.storeOffer._id || b.storeOffer.id,
                  id: b.storeOffer.id || b.storeOffer._id,
                  title: (b.storeOffer.title || 'Store Special Offer').replace(/\+/g, ' '),
                  description: b.storeOffer.description || 'Special store offer.',
                  offerType: b.storeOffer.offerType || 'DISCOUNT',
                  discountValue: b.storeOffer.discountValue || '15%',
                  minSpend: b.storeOffer.minSpend || '0',
                  isActive: b.storeOffer.isActive !== false,
                } : (b.dineInPercent ? {
                  id: `${bId}-dinein`,
                  title: 'Dine-in Special',
                  description: `${b.dineInPercent}% Off Dine In Orders`,
                  offerType: 'DINE_IN',
                  discountValue: `${b.dineInPercent}% Dine-in`,
                  minSpend: '0',
                  bannerTheme: 'teal',
                  isActive: true
                } : undefined));

                const bizStatus = computeBusinessStatus(b.businessHours);

                businessMap.set(bId, {
                  id: bId,
                  name: (b.businessName || b.name || 'Zoobbi Partner').replace(/\+/g, ' '),
                  logo,
                  heroImage,
                  rating: typeof b.rating === 'number' ? b.rating : (parseFloat(String(b.rating || 0)) || 0),
                  reviewCount: typeof b.numReviews === 'number' ? b.numReviews : (parseInt(String(b.numReviews || 0)) || 0),
                  distance: getBusinessDistanceString(b, coords.lat, coords.lng, '3.5 km'),
                  status: bizStatus.status,
                  closeTime: bizStatus.closeTime,
                  address: b.formattedAddress || b.address || 'Main St',
                  phone: b.phone || '+1 (555) 000-1111',
                  isFollowing: followingIds.includes(bId),
                  isFavorite: favoriteBusinessIds.includes(bId),
                  cuisineType: b.cuisineType || b.cuisine || b.category || 'Restaurant',
                  halalAvailable: b.halalAvailable,
                  description: b.description || `Offers and deals from ${b.businessName || 'this partner'}.`,
                  orderLinks: {
                    uberEats: b.socialLinks?.ubereats || 'https://ubereats.com',
                    doorDash: b.socialLinks?.doordash || 'https://doordash.com',
                    skipTheDishes: b.socialLinks?.skipthedishes || 'https://skipthedishes.com',
                  },
                  ambianceImages,
                  reviews: [],
                  items: [],
                  storeOffer: primaryOffer,
                  storeOffers: mappedStoreOffers.length > 0 ? mappedStoreOffers : (primaryOffer ? [primaryOffer] : undefined),
                  dineInPercent: typeof b.dineInPercent === 'number' ? b.dineInPercent : (parseFloat(String(b.dineInPercent || 0)) || undefined),
                  availableFor: b.availableFor || 'Both',
                  businessHours: b.businessHours,
                  pickupSettings: b.pickupSettings,
                  lastOrderBufferMinutes: b.lastOrderBufferMinutes ?? b.pickupSettings?.lastOrderBufferMinutes ?? 10
                });
              }
            });
          }
        } catch (e) {
          console.warn('Could not fetch business API list:', e);
        }

        // 2. Fetch Deals from API
        const dealsRes = await fetch(`${API_BASE_URL}/deals`);
        if (dealsRes.ok) {
          const deals: ApiDeal[] = await dealsRes.json();
          if (Array.isArray(deals)) {
            // Extract exclusive (LTO) deals for the Limited Time Offers views.
            let exclusiveRaw: ApiDeal[] = [];
            try {
              const ltoRes = await fetch(
                `${API_BASE_URL}/deals?offerType=exclusive&lat=${coords.lat}&lng=${coords.lng}`
              );
              if (ltoRes.ok) {
                const ltoData = await ltoRes.json();
                if (Array.isArray(ltoData) && ltoData.length > 0) {
                  exclusiveRaw = ltoData;
                }
              }
            } catch { /* ignore, fall back to full-list filter */ }

            if (exclusiveRaw.length === 0) {
              exclusiveRaw = deals.filter(d => d.offerType === 'exclusive' || d.type === 'exclusive');
            }

            const exclusive = exclusiveRaw.map(d => mapDealToExclusiveOffer(d, coords.lat, coords.lng));
            setLtoDeals(exclusive);

            // Auto-select deal if navigated via share link
            if (typeof window !== 'undefined') {
              const urlParams = new URLSearchParams(window.location.search);
              const linkType = (urlParams.get('type') || '').toLowerCase();
              const linkId = urlParams.get('id') || '';
              if (['lto', 'exclusive_offer', 'deal', 'normal_deal'].includes(linkType) && linkId) {
                const targetDeal = exclusive.find(d => d.id === linkId);
                if (targetDeal) {
                  setSelectedLtoDeal(targetDeal);
                  setCurrentView('lto-detail');
                }
              }
            }

            const sortedDeals = [...deals].sort((a, b) => ((b as any).views || 0) - ((a as any).views || 0));
            sortedDeals.forEach((deal) => {
              const biz = deal.business;
              const bizId = biz?._id || 'dynamic-business';
              const bizName = (biz?.businessName || 'Zoobbi Restaurant').replace(/\+/g, ' ');
              const logo = getDynamicImageUrl(biz?.logo, DEFAULT_LOGO_IMAGE);
              const heroImgRaw = biz?.images?.[0] || deal.images?.[0] || deal.image;
              const heroImage = getDynamicImageUrl(heroImgRaw, DEFAULT_HERO_IMAGE);
              const ambianceImages = (biz?.images && biz.images.length > 0)
                ? biz.images.map(img => getDynamicImageUrl(img, DEFAULT_HERO_IMAGE))
                : [heroImage];

              if (!businessMap.has(bizId)) {
                const bizStatus = computeBusinessStatus(biz?.businessHours);
                businessMap.set(bizId, {
                  id: bizId,
                  name: bizName,
                  logo,
                  heroImage,
                  rating: typeof biz?.rating === 'number' ? biz.rating : (parseFloat(String(biz?.rating || 0)) || 0),
                  reviewCount: typeof biz?.numReviews === 'number' ? biz.numReviews : (parseInt(String(biz?.numReviews || 0)) || 0),
                  distance: getBusinessDistanceString(biz, coords.lat, coords.lng, '3.2 km'),
                  status: bizStatus.status,
                  closeTime: bizStatus.closeTime,
                  address: biz?.formattedAddress || 'Main Street, Food City',
                  phone: biz?.phone || '+1 (555) 019-2831',
                  isFollowing: followingIds.includes(bizId),
                  isFavorite: favoriteBusinessIds.includes(bizId),
                  cuisineType: biz?.cuisineType || 'Restaurant',
                  halalAvailable: (biz as any)?.halalAvailable,
                  description: `Enjoy dynamic deals and LTO offers from ${bizName}.`,
                  orderLinks: {
                    uberEats: biz?.socialLinks?.ubereats || 'https://ubereats.com',
                    doorDash: biz?.socialLinks?.doordash || 'https://doordash.com',
                    skipTheDishes: biz?.socialLinks?.skipthedishes || 'https://skipthedishes.com',
                  },
                  ambianceImages,
                  reviews: [],
                  items: [],
                  storeOffer: (biz as any)?.storeOffer,
                  storeOffers: (biz as any)?.storeOffers?.length > 0
                    ? (biz as any).storeOffers
                    : ((biz as any)?.storeOffer ? [(biz as any).storeOffer] : undefined),
                  businessHours: biz?.businessHours,
                  dineInPercent: typeof (biz as any)?.dineInPercent === 'number' ? (biz as any).dineInPercent : undefined,
                  defaultTaxPercentage: typeof (biz as any)?.defaultTaxPercentage === 'number' ? (biz as any).defaultTaxPercentage : 13.0,
                  defaultPstPercentage: typeof (biz as any)?.defaultPstPercentage === 'number' ? (biz as any).defaultPstPercentage : 0.0,
                  availableFor: (biz as any)?.availableFor || 'Both',
                  lastOrderBufferMinutes: (biz as any)?.lastOrderBufferMinutes ?? biz?.pickupSettings?.lastOrderBufferMinutes ?? 10,
                  pickupSettings: biz?.pickupSettings ? {
                    ...biz.pickupSettings,
                    lastOrderBufferMinutes: biz?.pickupSettings?.lastOrderBufferMinutes ?? (biz as any)?.lastOrderBufferMinutes ?? 10
                  } : undefined,
                });
              } else {
                const existing = businessMap.get(bizId)!;
                if (!existing.storeOffer && (biz as any)?.storeOffer) {
                  existing.storeOffer = (biz as any).storeOffer;
                }
                if ((!existing.storeOffers || existing.storeOffers.length === 0) && (biz as any)?.storeOffers?.length > 0) {
                  existing.storeOffers = (biz as any).storeOffers;
                }
              }

              // Limited Time Offers (exclusive / LTO deals) must NOT be added to regular restaurant menu items.
              // They belong strictly to the Exclusive / LTO Deals views (matching Android & iOS apps).
              if (isLtoOffer(deal)) {
                return;
              }

              const rawPrice = deal.value ?? deal.discountedPrice ?? deal.originalPrice;
              const priceVal = parseDealPrice(rawPrice) || 12.99;
              const itemImage = getDynamicImageUrl(deal.image || (deal.images && deal.images[0]), '');

              const dealCat = (deal.category && deal.category.trim())
                ? deal.category.trim()
                : (deal.offerType === 'best_seller' ? 'Most Popular' : 'food');

              const menuItem: MenuItem = {
                id: deal._id,
                name: (deal.title || 'Special Deal').replace(/\+/g, ' '),
                description: deal.description || 'Fresh and high quality ingredients.',
                price: priceVal,
                image: itemImage,
                rating: deal.rating || biz?.rating || 4.8,
                category: dealCat,
                isPopular: deal.offerType === 'popular' || deal.type === 'popular' || deal.offerType === 'best_seller' || deal.type === 'best_seller',
                isBestSeller: deal.offerType === 'best_seller' || deal.type === 'best_seller',
                endDate: deal.endDate,
                isActive: deal.isActive,
                itemType: deal.itemType === 'combo' ? 'combo' : 'single',
                comboContents: deal.comboContents?.map(c => ({
                  slotLabel: c.slotLabel || 'Item',
                  itemName: c.itemName || '',
                  quantity: c.quantity || 1,
                  isSwappable: c.isSwappable,
                  swapOptions: c.swapOptions,
                })) || [],
                customizations: deal.customizations?.map(g => ({
                  groupName: g.groupName,
                  name: g.name || g.groupName,
                  selectionType: g.selectionType,
                  displayStyle: g.displayStyle,
                  required: g.required,
                  minSelection: g.minSelection,
                  maxSelection: g.maxSelection,
                  options: g.options?.map(o => ({ name: o.name || '', price: o.price })),
                })) || [],
                variants: deal.variants?.map(v => ({ name: v.name || '', price: v.price })) || [],
                toppings: deal.toppings?.map(t => ({ name: t.name || '', price: parseFloat(String(t.price || 0)) })) || [],
                markupPercent: (deal as any).markupPercent ?? productMarkupPercent,
                zoobbiCashbackPercent: (deal as any).zoobbiCashbackPercent ?? userCashbackPercent,
                basePrice: (deal as any).basePrice ?? deal.value,
                taxPercentage: typeof (deal as any).taxPercentage === 'number' ? (deal as any).taxPercentage : undefined,
                pstPercentage: typeof (deal as any).pstPercentage === 'number' ? (deal as any).pstPercentage : undefined,
                offerType: deal.offerType,
                type: deal.type,
                views: (deal as any).views || 0,
                isLto: false,
              };

              const existing = businessMap.get(bizId)!;
              if (!existing.items.some(i => i.id === menuItem.id)) {
                existing.items.push(menuItem);
                existing.items.sort((a, b) => (b.views || 0) - (a.views || 0));
              }
            });
          }
        }

        const dynamicList = Array.from(businessMap.values());

        const targetBizId = initialRoute.businessId;
        if (targetBizId && !businessMap.has(targetBizId)) {
          // If specific business was requested by URL but not in general list, fetch it first
          try {
            const bizRes = await fetch(`${API_BASE_URL}/business/${targetBizId}`);
            if (bizRes.ok) {
              const b = await bizRes.json();
              const bId = b._id || b.id || targetBizId;
              const logo = getDynamicImageUrl(b.logo || (b.images && b.images[0]), DEFAULT_LOGO_IMAGE);
              const heroImage = getDynamicImageUrl((b.images && b.images[0]) || b.logo, DEFAULT_HERO_IMAGE);
              const rawOffers: any[] = b.storeOffers || (b.storeOffer ? [b.storeOffer] : []);
              const mappedStoreOffers = rawOffers.filter(o => o && (o.offerType || o.title)).map((o: any) => ({
                _id: o._id || o.id,
                id: o.id || o._id,
                title: (o.title || (o.offerType === 'DINE_IN' ? 'Dine-in Special' : 'Cashback Offer')).replace(/\+/g, ' '),
                description: o.description || 'Special store offer.',
                offerType: o.offerType || (o.title?.toLowerCase().includes('dine') ? 'DINE_IN' : 'DISCOUNT'),
                discountValue: o.discountValue || (o.offerType === 'DINE_IN' ? '20% Dine-in' : '15%'),
                minSpend: o.minSpend || '0',
                validDays: o.validDays || '7 Days',
                targetAudience: o.targetAudience || 'All Customers',
                bannerTheme: o.bannerTheme || (o.offerType === 'DINE_IN' ? 'teal' : 'emerald'),
                isActive: o.isActive !== false,
                maxClaims: o.maxClaims,
                totalClaims: o.totalClaims || 0,
              }));

              const bizStatus = computeBusinessStatus(b.businessHours);

              const newRest: Restaurant = {
                id: bId,
                name: (b.businessName || b.name || 'Zoobbi Partner').replace(/\+/g, ' '),
                logo,
                heroImage,
                rating: typeof b.rating === 'number' ? b.rating : (parseFloat(String(b.rating || 0)) || 0),
                reviewCount: typeof b.numReviews === 'number' ? b.numReviews : (parseInt(String(b.numReviews || 0)) || 0),
                distance: getBusinessDistanceString(b, coords.lat, coords.lng, '3.2 km'),
                status: bizStatus.status,
                closeTime: bizStatus.closeTime,
                address: b.formattedAddress || 'Main Street, Food City',
                phone: b.phone || '+1 (555) 019-2831',
                isFollowing: followingIds.includes(bId),
                isFavorite: favoriteBusinessIds.includes(bId),
                cuisineType: b.cuisineType || 'Restaurant',
                halalAvailable: b.halalAvailable,
                description: `Enjoy delicious food and special offers from ${b.businessName || 'this store'}.`,
                orderLinks: {
                  uberEats: b.socialLinks?.ubereats || 'https://ubereats.com',
                  doorDash: b.socialLinks?.doordash || 'https://doordash.com',
                  skipTheDishes: b.socialLinks?.skipthedishes || 'https://skipthedishes.com',
                },
                ambianceImages: b.images && Array.isArray(b.images) ? b.images.map((img: string) => getDynamicImageUrl(img, DEFAULT_HERO_IMAGE)) : [heroImage],
                reviews: [],
                items: [],
                storeOffer: mappedStoreOffers[0],
                storeOffers: mappedStoreOffers.length > 0 ? mappedStoreOffers : undefined,
                businessHours: b.businessHours,
                dineInPercent: typeof b.dineInPercent === 'number' ? b.dineInPercent : undefined,
                availableFor: b.availableFor || 'Both',
              };

              try {
                const dealsRes = await fetch(`${API_BASE_URL}/deals?businessId=${bId}`);
                if (dealsRes.ok) {
                  const dealsData = await dealsRes.json();
                  const dealsList = Array.isArray(dealsData) ? dealsData : (dealsData.deals || []);
                  dealsList.forEach((d: any) => {
                    if (isLtoOffer(d)) return;
                    newRest.items.push({
                      id: d._id || d.id,
                      name: (d.title || d.name || 'Special Item').replace(/\+/g, ' '),
                      description: (d.description || '').replace(/\+/g, ' '),
                      price: parseFloat(String(d.value || d.price || 12.99)),
                      image: getDynamicImageUrl(d.image || d.imageUrl || (d.images && d.images[0]), ''),
                      rating: d.rating || 4.8,
                      category: d.category || 'Specialty',
                      isPopular: true,
                      isBestSeller: true,
                      isActive: d.isActive !== false,
                      variants: d.variants || [],
                      customizations: d.customizations || [],
                      toppings: d.toppings || [],
                      offerType: d.offerType,
                      type: d.type,
                      isLto: false,
                    });
                  });
                }
              } catch (e) {
                console.warn('Failed to load deals for requested business:', e);
              }

              dynamicList.unshift(newRest);
              businessMap.set(bId, newRest);
            }
          } catch (e) {
            console.warn('Error fetching requested business by URL ID:', e);
          }
        }

        const currentSavedFollows = (() => {
          try {
            const saved = localStorage.getItem('zoobbi_following_ids');
            return saved ? JSON.parse(saved) : [];
          } catch {
            return [];
          }
        })();
        const currentSavedFavBiz = (() => {
          try {
            const saved = localStorage.getItem('zoobbi_favorite_businesses');
            return saved ? JSON.parse(saved) : [];
          } catch {
            return [];
          }
        })();
        const activeFollowIds = followingIds.length > 0 ? followingIds : currentSavedFollows;
        const activeFavBizIds = favoriteBusinessIds.length > 0 ? favoriteBusinessIds : currentSavedFavBiz;
        dynamicList.forEach(r => {
          r.isFollowing = activeFollowIds.includes(r.id);
          r.isFavorite = activeFavBizIds.includes(r.id);
        });

        setRestaurants(dynamicList);
        if (targetBizId && businessMap.has(targetBizId)) {
          setSelectedRestaurantId(targetBizId);
          setCurrentView('restaurant-profile');
          const targetRest = businessMap.get(targetBizId);
          if (targetRest && targetRest.items[0]) {
            setSelectedMenuItemId(targetRest.items[0].id);
          }
        } else if (dynamicList[0]) {
          setSelectedRestaurantId(dynamicList[0].id);
          if (dynamicList[0].items[0]) {
            setSelectedMenuItemId(dynamicList[0].items[0].id);
          }
        }
      } catch (err) {
        console.error('Failed to load dynamic backend data:', err);
      }
    }

    loadDynamicData();
  }, []);

  // Periodic lightweight store-offers sync (Cashback & Dine-in) without refetching full deals
  useEffect(() => {
    const syncStoreOffers = async () => {
      try {
        const ids = restaurants.map(r => r.id).filter(Boolean);
        if (ids.length === 0) return;
        const res = await fetch(`${API_BASE_URL}/business/store-offers/batch`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ businessIds: ids })
        });
        if (res.ok) {
          const data = await res.json();
          const offers = data.offers;
          if (Array.isArray(offers) && offers.length > 0) {
            const map = new Map<string, any>();
            offers.forEach((o: any) => {
              if (o.businessId) map.set(o.businessId, o);
            });
            setRestaurants(prev => {
              let changed = false;
              const next = prev.map(rest => {
                const update = map.get(rest.id);
                if (update) {
                  const newStoreOffer = update.storeOffer;
                  const newStoreOffers = update.storeOffers || [];
                  const curOffer = rest.storeOffer;
                  const curOffers = rest.storeOffers || [];
                  const isOfferDiff = JSON.stringify(curOffer) !== JSON.stringify(newStoreOffer);
                  const isOffersDiff = JSON.stringify(curOffers) !== JSON.stringify(newStoreOffers);
                  if (isOfferDiff || isOffersDiff) {
                    changed = true;
                    return {
                      ...rest,
                      storeOffer: newStoreOffer,
                      storeOffers: newStoreOffers
                    };
                  }
                }
                return rest;
              });
              return changed ? next : prev;
            });
          }
        }
      } catch {
        // Silently ignore background polling errors
      }
    };

    const interval = setInterval(syncStoreOffers, 8000);
    return () => clearInterval(interval);
  }, [restaurants.length]);

  const refreshReviewsForRestaurant = async (targetRestId?: string) => {
    const restId = targetRestId || selectedRestaurantId;
    if (!restId) return;
    try {
      const res = await fetch(`${API_BASE_URL}/business/${restId}/reviews`);
      if (res.ok) {
        const reviewsData = await res.json();
        const fetchedReviews = Array.isArray(reviewsData) ? reviewsData : (reviewsData.reviews || []);

        const mappedReviews: Review[] = fetchedReviews.map((r: any) => ({
          id: r._id || r.id,
          userId: r.user?._id || r.user?.id || (typeof r.user === 'string' ? r.user : undefined),
          author: r.user?.name || 'Verified User',
          avatar: r.user?.profileImage || '',
          rating: r.rating || 5,
          date: r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-US', { day: '2-digit', month: 'long', year: 'numeric' }) : '2 days ago',
          comment: r.comment || r.text || ''
        }));

        setRestaurants(prev => prev.map(rest => {
          if (rest.id === restId) {
            return {
              ...rest,
              reviews: mappedReviews,
              rating: reviewsData.averageRating || rest.rating,
              reviewCount: reviewsData.totalReviews ?? mappedReviews.length
            };
          }
          return rest;
        }));
      }
    } catch (err) {
      console.error('Failed to fetch reviews for selected restaurant:', err);
    }
  };

  const recordBusinessVisit = (businessId: string) => {
    if (!businessId) return;
    setRecentBusinessIds(prev => {
      const next = [businessId, ...prev.filter(id => id !== businessId)].slice(0, 30);
      localStorage.setItem('zoobbi_recent_businesses', JSON.stringify(next));
      return next;
    });
    // NOTE: Do NOT call /users/scan/:businessId here. That endpoint is strictly for physical QR scans.
    // Calling it on profile views causes false QR scan push notifications in the business app.
  };

  const clearRecentBusinesses = () => {
    setRecentBusinessIds([]);
    localStorage.removeItem('zoobbi_recent_businesses');
    showToast('Cleared recent businesses');
  };

  useEffect(() => {
    if (!selectedRestaurantId) return;
    refreshReviewsForRestaurant(selectedRestaurantId);
  }, [selectedRestaurantId]);

  useEffect(() => {
    if (currentView === 'restaurant-profile' && selectedRestaurantId) {
      recordBusinessVisit(selectedRestaurantId);
    }
  }, [currentView, selectedRestaurantId]);

  // Cart State (persisted in localStorage, mirroring iOS UserDefaults & Android SessionManager)
  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem('zoobbi_user_cart_items');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  useEffect(() => {
    try {
      localStorage.setItem('zoobbi_user_cart_items', JSON.stringify(cart));
    } catch {
      // ignore storage errors
    }
  }, [cart]);

  const [orderOptions, setOrderOptions] = useState<OrderOptions>({
    pickupType: 'standard',
    promoCode: '',
    discountPercentage: 0,
  });

  const selectedRestaurant = restaurants.find(r => r.id === selectedRestaurantId) || 
    (!selectedRestaurantId ? (restaurants[0] || null) : null);

  const selectedMenuItem = selectedRestaurant?.items.find(i => i.id === selectedMenuItemId) || 
    restaurants.flatMap(r => r.items).find(i => i.id === selectedMenuItemId) || 
    selectedRestaurant?.items?.[0] || null;

  const openCartForRestaurant = React.useCallback((restaurantId?: string | null) => {
    const targetId = restaurantId === undefined ? (selectedRestaurant?.id || selectedRestaurantId || null) : restaurantId;
    setTargetCartRestaurantId(targetId);
    handleSetCurrentView('cart');
  }, [selectedRestaurant, selectedRestaurantId, handleSetCurrentView]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  };

  const addToCart = (
    item: MenuItem,
    restaurantId: string,
    restaurantName: string,
    quantity = 1,
    selectedOptions = '',
    specialInstructions?: string,
    explicitUnitPrice?: number
  ) => {
    let unitPrice: number;
    if (typeof explicitUnitPrice === 'number' && !isNaN(explicitUnitPrice) && explicitUnitPrice >= 0) {
      unitPrice = explicitUnitPrice;
    } else {
      const basePrice = item.price;

      // Compute extras sum from selected variant / customization / topping prices
      // Handles both " | " and ", " delimiters, "GroupName: Option (x2)" prefixes & qty suffixes
      let extrasSum = 0;
      const rawTokens = selectedOptions
        .split(/\s*\|\s*|\s*,\s*/)
        .map(s => s.trim())
        .filter(Boolean);

      rawTokens.forEach(token => {
        const colonIdx = token.indexOf(':');
        const afterColon = colonIdx >= 0 ? token.slice(colonIdx + 1).trim() : token;
        const qtyMatch = afterColon.match(/\(x(\d+)\)\s*$/i);
        const optQty = qtyMatch ? Math.max(1, parseInt(qtyMatch[1], 10)) : 1;
        const optName = afterColon.replace(/\s*\(x\d+\)\s*$/i, '').trim().toLowerCase();
        if (!optName) return;

        let matchedPrice = 0;
        let matched = false;
        item.customizations?.forEach(group => {
          group.options?.forEach(o => {
            if (!matched && o.name && optName === o.name.trim().toLowerCase()) {
              matchedPrice = parseDealPrice(o.price);
              matched = true;
            }
          });
        });
        if (!matched) {
          item.variants?.forEach(v => {
            if (!matched && v.name && optName === v.name.trim().toLowerCase()) {
              matchedPrice = parseDealPrice(v.price);
              matched = true;
            }
          });
        }
        if (!matched) {
          item.toppings?.forEach(t => {
            if (!matched && t.name && optName === t.name.trim().toLowerCase()) {
              matchedPrice = parseFloat(String(t.price || 0)) || 0;
              matched = true;
            }
          });
        }
        extrasSum += matchedPrice * optQty;
      });

      unitPrice = basePrice + extrasSum;
    }

    setCart(prevCart => {
      // Match existing cart item only if selections are identical (mirrors iOS & Android behavior)
      const existing = prevCart.find(c => c.menuItem.id === item.id && c.selectedOptions === selectedOptions);
      if (existing) {
        return prevCart.map(c =>
          c.id === existing.id
            ? { ...c, quantity: c.quantity + quantity, unitPrice }
            : c
        );
      }
      return [
        ...prevCart,
        {
          id: `cart-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
          menuItem: item,
          restaurantId,
          restaurantName,
          quantity,
          selectedOptions,
          unitPrice,
          specialInstructions,
        }
      ];
    });
    showToast(`Added "${item.name}" to cart!`);
  };

  const removeFromCart = (cartItemId: string) => {
    setCart(prevCart => prevCart.filter(c => c.id !== cartItemId));
    showToast('Item removed from cart');
  };

  const updateQuantity = (targetId: string, newQty: number) => {
    setCart(prevCart => {
      return prevCart.map(c => {
        if (c.id === targetId || c.menuItem.id === targetId) {
          if (newQty <= 0) return null;
          return { ...c, quantity: newQty };
        }
        return c;
      }).filter(Boolean) as CartItem[];
    });
  };

  const clearCart = () => {
    setCart([]);
  };

  const clearCartForRestaurant = (restaurantId: string) => {
    setCart(prevCart => prevCart.filter(c => c.restaurantId !== restaurantId));
    showToast('Cart cleared');
  };

  const toggleFollowRestaurant = async (id: string) => {
    if (!isLoggedIn) {
      setShowAuthModal(true);
      showToast('Please log in to follow businesses');
      return;
    }
    const isCurrentlyFollowing = followingIds.includes(id);
    const nextFollowingIds = isCurrentlyFollowing
      ? followingIds.filter(fId => fId !== id)
      : [...followingIds, id];

    setFollowingIds(nextFollowingIds);
    localStorage.setItem('zoobbi_following_ids', JSON.stringify(nextFollowingIds));
    setRestaurants(prev => prev.map(r => r.id === id ? { ...r, isFollowing: !isCurrentlyFollowing } : r));

    const targetRest = restaurants.find(r => r.id === id);
    const name = targetRest?.name || 'this business';
    showToast(!isCurrentlyFollowing ? `You are now following ${name}` : `Unfollowed ${name}`);

    if (token) {
      try {
        const res = await fetch(`${API_BASE_URL}/users/follow/${id}`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
          }
        });
        if (res.ok) {
          const data = await res.json();
          if (data && Array.isArray(data.following)) {
            const serverIds: string[] = data.following.map((f: any) => typeof f === 'string' ? f : (f._id || f.id));
            setFollowingIds(serverIds);
            localStorage.setItem('zoobbi_following_ids', JSON.stringify(serverIds));
            setRestaurants(prev => prev.map(r => ({
              ...r,
              isFollowing: serverIds.includes(r.id)
            })));
          }
        }
      } catch (e) {
        console.warn('Failed to update follow on server:', e);
      }
    }
  };

  const toggleFavoriteItem = (itemId: string) => {
    setFavoriteItemIds(prev => {
      const next = prev.includes(itemId)
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId];
      showToast(prev.includes(itemId) ? 'Removed from favorites' : 'Added to favorites!');
      localStorage.setItem('zoobbi_favorite_items', JSON.stringify(next));
      return next;
    });
    if (token) {
      fetch(`${API_BASE_URL}/users/favorite/${itemId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      }).catch(() => {});
    }
  };

  const toggleFavoriteBusiness = (businessId: string) => {
    const isFav = favoriteBusinessIds.includes(businessId);
    const next = isFav
      ? favoriteBusinessIds.filter(id => id !== businessId)
      : [...favoriteBusinessIds, businessId];
    setFavoriteBusinessIds(next);
    localStorage.setItem('zoobbi_favorite_businesses', JSON.stringify(next));
    setRestaurants(prev => prev.map(r => r.id === businessId ? { ...r, isFavorite: !isFav } : r));
    showToast(isFav ? 'Removed business from liked' : 'Added business to liked!');

    if (token) {
      fetch(`${API_BASE_URL}/users/favorite-business/${businessId}`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${token}` }
      }).catch(() => {});
    }
  };

  const toggleMuteBusiness = async (businessId: string) => {
    const isMuted = mutedBusinessIds.includes(businessId);
    const next = isMuted
      ? mutedBusinessIds.filter(id => id !== businessId)
      : [...mutedBusinessIds, businessId];
    setMutedBusinessIds(next);
    localStorage.setItem('zoobbi_muted_businesses', JSON.stringify(next));
    showToast(isMuted ? 'Notifications unmuted for this business' : 'Notifications muted for this business');

    if (token) {
      try {
        await fetch(`${API_BASE_URL}/users/mute/${businessId}`, {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` }
        });
      } catch (e) {
        console.warn('Failed to sync mute state:', e);
      }
    }
  };

  const cancelAndRefundOrder = async (orderId: string, reason = 'Cancelled by customer'): Promise<{ success: boolean; message: string }> => {
    if (!token) {
      return { success: false, message: 'Please log in first' };
    }
    try {
      const res = await fetch(`${API_BASE_URL}/payments/orders/${orderId}/cancel-refund`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ reason })
      });
      const data = await res.json();
      if (res.ok) {
        await fetchUserPurchases();
        await fetchCashbackWallet();
        showToast(data.message || 'Order cancelled & refund initiated');
        return { success: true, message: data.message || 'Order cancelled & refund initiated' };
      }
      return { success: false, message: data.message || 'Could not cancel order' };
    } catch (e: any) {
      return { success: false, message: e?.message || 'Error cancelling order' };
    }
  };

  const reportDeal = async (dealId: string, reason: string, details = ''): Promise<{ success: boolean; message: string }> => {
    const activeToken = token || localStorage.getItem('zoobbi_token');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (activeToken) headers['Authorization'] = `Bearer ${activeToken}`;
      const res = await fetch(`${API_BASE_URL}/users/report/${dealId}`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ reason, details })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        showToast(data.message || 'Deal reported to our moderation team.');
        return { success: true, message: data.message || 'Deal reported successfully' };
      }
      showToast(data.message || 'Report submitted');
      return { success: true, message: data.message || 'Report submitted' };
    } catch {
      showToast('Report submitted');
      return { success: true, message: 'Report submitted' };
    }
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.unitPrice * item.quantity), 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // Check if an LTO deal has been claimed/purchased by current user
  const isLtoPurchased = (dealId: string): boolean => {
    return userPurchases.some((p: any) => 
      p.deal?._id === dealId || p.deal?.id === dealId || p._id === dealId || (p.deal && String(p.deal) === dealId)
    ) || purchasedLtoDealIds.includes(dealId);
  };

  const getLtoPurchase = (dealId: string): any | null => {
    return userPurchases.find((p: any) => 
      p.deal?._id === dealId || p.deal?.id === dealId || p._id === dealId || (p.deal && String(p.deal) === dealId)
    ) || null;
  };

  const claimLtoDeal = async (dealId: string): Promise<{ success: boolean; purchase?: any; message?: string }> => {
    if (!token) {
      requireAuth();
      return { success: false, message: 'Please log in to claim this offer' };
    }
    try {
      const res = await fetch(`${API_BASE_URL}/payments/claim-lto`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ dealId })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.purchase) {
        setUserPurchases(prev => {
          const filtered = prev.filter(p => p._id !== data.purchase._id && p.orderId !== data.purchase.orderId);
          return [data.purchase, ...filtered];
        });
        setPurchasedLtoDealIds(prev => prev.includes(dealId) ? prev : [...prev, dealId]);
        setActiveLtoPurchase(data.purchase);
        fetchUserPurchases();
        return { success: true, purchase: data.purchase, message: data.message };
      } else {
        return { success: false, message: data.message || 'Failed to claim offer' };
      }
    } catch (e: any) {
      return { success: false, message: e.message || 'Network error claiming offer' };
    }
  };

  // Mark deals the user already claimed as Claimed or Redeemed, matching mobile app
  const decoratedLtoDeals = ltoDeals.map(deal => {
    const p = userPurchases.find((pur: any) => 
      pur.deal?._id === deal.id || pur.deal?.id === deal.id || pur._id === deal.id || (pur.deal && String(pur.deal) === deal.id)
    );
    if (p) {
      const isRedeemed = Boolean(p.isRedeemed) || (p.orderStatus || '').toLowerCase() === 'completed';
      return {
        ...deal,
        status: isRedeemed ? ('Redeemed' as const) : ('Claimed' as const)
      };
    }
    if (purchasedLtoDealIds.includes(deal.id)) {
      return { ...deal, status: 'Claimed' as const };
    }
    return deal;
  });

  const ltoCategories = ['All', ...Array.from(
    new Set(decoratedLtoDeals.map(d => d.category.trim()).filter(Boolean))
  )];

  const navigateToLtoDetail = (deal: ExclusiveOffer) => {
    setSelectedLtoDeal(deal);
    const existing = getLtoPurchase(deal.id);
    if (existing) {
      setActiveLtoPurchase(existing);
    }
    setCurrentView('lto-detail');
  };

  const purchaseLtoDeal = (dealId: string) => {
    setPurchasedLtoDealIds(prev => {
      if (prev.includes(dealId)) return prev;
      const next = [...prev, dealId];
      localStorage.setItem('zoobbi_purchased_lto', JSON.stringify(next));
      return next;
    });
  };

  return (
    <AppContext.Provider value={{
      currentView,
      setCurrentView: handleSetCurrentView,
      itemDetailOriginView,
      setItemDetailOriginView,
      targetCartRestaurantId,
      setTargetCartRestaurantId,
      openCartForRestaurant,
      restaurants,
      selectedRestaurant,
      selectedMenuItem,
      setSelectedRestaurantId,
      setSelectedMenuItemId,
      cart,
      addToCart,
      removeFromCart,
      updateQuantity,
      clearCart,
      clearCartForRestaurant,
      cartTotal,
      cartCount,
      orderOptions,
      setOrderOptions,
      toggleFollowRestaurant,
      toggleFavoriteItem,
      favoriteItemIds,
      favoriteBusinessIds,
      toggleFavoriteBusiness,
      recentBusinessIds,
      recordBusinessVisit,
      clearRecentBusinesses,
      mutedBusinessIds,
      toggleMuteBusiness,
      cancelAndRefundOrder,
      reportDeal,
      refreshReviewsForRestaurant,
      location,
      setLocation,
      locations,
      detectCurrentLocation,
      isDetectingLocation,
      toastMessage,
      showToast,
      searchQuery,
      setSearchQuery,
      isMobileFrame,
      setIsMobileFrame,
      isLoggedIn,
      user,
      showAuthModal,
      setShowAuthModal,
      showAuthBarrier,
      setShowAuthBarrier,
      checkUser,
      uploadProfileImage,
      sendOtp,
      verifyOtp,
      completeProfile,
      logout,
      token,
      cashbackBalance,
      updateCashbackBalance,
      cashbackHistory,
      fetchCashbackWallet,
      fetchUserProfile,
      userPurchases,
      fetchUserPurchases,
      requireAuth,
      ltoDeals: decoratedLtoDeals,
      ltoCategories,
      selectedLtoDeal,
      setSelectedLtoDeal,
      navigateToLtoDetail,
      purchasedLtoDealIds,
      purchaseLtoDeal,
      activeLtoPurchase,
      setActiveLtoPurchase,
      claimLtoDeal,
      isLtoPurchased,
      getLtoPurchase,
      dineInClaims,
      selectedDineInClaim,
      setSelectedDineInClaim,
      navigateToDineInQR,
      claimDineInOffer,
      getClaimedDineInOffer,
      productMarkupPercent,
      userCashbackPercent,
      banners,
      fetchBanners,
      followingIds,
      fetchFollowing,
      isFollowing,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error('useApp must be used within an AppProvider');
  return context;
};
