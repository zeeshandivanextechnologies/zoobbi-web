export type ViewMode = 
  | 'home'
  | 'restaurant-detail'
  | 'restaurant-profile'
  | 'restaurant-full-menu'
  | 'favorites'
  | 'lto-favorites'
  | 'cart'
  | 'profile'
  | 'notifications'
  | 'login'
  | 'lto'
  | 'lto-detail'
  | 'lto-checkout'
  | 'lto-qr'
  | 'dine-in-qr'
  | 'dine-in-coupons'
  | 'my-lto-offers'
  | 'cashback-wallet';

export interface CashbackItemBreakdown {
  id: string;
  title: string;
  quantity: number;
  price: number;
  cashbackEarned: number;
}

export interface CashbackHistoryItem {
  id?: string;
  amount: number;
  type: 'EARNED' | 'REDEEMED' | 'CREDIT' | 'DEBIT' | string;
  orderId?: string;
  purchaseId?: string;
  businessName?: string;
  description?: string;
  date?: string;
  itemsBreakdown?: CashbackItemBreakdown[];
}

export interface ExclusiveOffer {
  id: string;
  merchantName: string;
  category: string;
  distance: string;
  address: string;
  title: string;
  description: string;
  originalPrice: string;
  offerPrice: string;
  discountText: string;
  daysLeftCount: number;
  redemptionDate: string;
  logoUrl: string | null;
  imageUrl: string | null;
  status: 'Active' | 'Claimed' | 'Redeemed';
  rating: number;
  numReviews: number;
  phone?: string;
  businessId?: string;
  cuisineType?: string;
  dealsCount?: number;
  purchaseExpiry?: string;
  redemptionExpiry?: string;
  taxPercentage?: number;
  pstPercentage?: number;
  isBirthdayOffer?: boolean;
  targetAudience?: string;
  noExpiry?: boolean;
}

export interface MenuItem {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  rating?: number;
  tags?: string[];
  category: string;
  isPopular?: boolean;
  isBestSeller?: boolean;
  endDate?: string;
  isActive?: boolean;
  itemType?: 'combo' | 'single';
  comboContents?: ComboSlot[];
  customizations?: CustomizationGroup[];
  variants?: MenuVariant[];
  selectedOptions?: string;
  toppings?: ToppingItem[];
  markupPercent?: number;
  zoobbiCashbackPercent?: number;
  basePrice?: string | number;
  taxPercentage?: number;
  pstPercentage?: number;
  offerType?: string;
  type?: string;
  views?: number;
  isLto?: boolean;
}

export interface ComboSlot {
  slotLabel: string;
  itemName: string;
  quantity: number;
  isSwappable?: boolean;
  swapOptions?: string[];
}

export interface CustomizationOption {
  name: string;
  price?: string | number;
}

export interface ToppingItem {
  name: string;
  price: number;
}

export interface CustomizationGroup {
  groupName?: string;
  name?: string;
  selectionType?: string;
  displayStyle?: string;
  required?: boolean;
  minSelection?: number;
  maxSelection?: number;
  options?: CustomizationOption[];
}

export interface MenuVariant {
  name: string;
  price?: string | number;
}

export interface Review {
  id: string;
  userId?: string;
  author: string;
  avatar: string;
  rating: number;
  date: string;
  comment: string;
}

export interface StoreOffer {
  _id?: string;
  id?: string;
  offerId?: string;
  title?: string;
  description?: string;
  offerType?: 'DINE_IN' | 'DISCOUNT' | 'CASHBACK' | 'BOGO' | 'FREE_ITEM' | string;
  discountValue?: string;
  minSpend?: string;
  validDays?: string;
  targetAudience?: string;
  bannerTheme?: 'emerald' | 'purple' | 'orange' | 'teal' | string;
  selectedItemId?: string;
  selectedItemName?: string;
  maxClaims?: number;
  totalClaims?: number;
  totalRedemptions?: number;
  isActive?: boolean;
  startDate?: string;
  endDate?: string;
}

export interface DineInClaim {
  id: string;
  orderId: string;
  restaurantId: string;
  restaurantName: string;
  restaurantAddress?: string;
  restaurantPhone?: string;
  offerId: string;
  offerTitle: string;
  discountValue: string;
  qrCode: string;
  claimedAt: string;
  isRedeemed?: boolean;
}

export interface Restaurant {
  id: string;
  name: string;
  logo: string;
  heroImage: string;
  rating: number;
  reviewCount: number;
  distance: string;
  status: 'Open' | 'Close' | 'Closing Soon';
  closeTime?: string;
  address: string;
  phone: string;
  isFollowing: boolean;
  isFavorite: boolean;
  cuisineType?: string;
  category?: string;
  halalAvailable?: string;
  description: string;
  orderLinks: {
    uberEats?: string;
    doorDash?: string;
    skipTheDishes?: string;
  };
  ambianceImages: string[];
  reviews: Review[];
  items: MenuItem[];
  storeOffer?: StoreOffer;
  storeOffers?: StoreOffer[];
  dineInPercent?: number;
  defaultTaxPercentage?: number;
  defaultPstPercentage?: number;
  availableFor?: string;
  businessHours?: {
    [day: string]: {
      open?: string;
      close?: string;
      isClosed?: boolean;
    };
  };
  lastOrderBufferMinutes?: number;
  pickupSettings?: {
    standardPrepTime?: string;
    allowSchedule?: boolean;
    openingTime?: string;
    closingTime?: string;
    slotIntervalMins?: number;
    lastOrderBufferMinutes?: number;
  };
}

export interface CartItem {
  id: string;
  menuItem: MenuItem;
  restaurantId: string;
  restaurantName: string;
  quantity: number;
  selectedOptions: string;
  unitPrice: number;
  specialInstructions?: string;
}

export interface OrderOptions {
  pickupType: 'standard' | 'schedule';
  scheduleTime?: string;
  promoCode?: string;
  discountPercentage?: number;
}

export interface HomeBanner {
  id?: string;
  _id?: string;
  title: string;
  subtitle?: string;
  badgeText?: string;
  buttonText?: string;
  image?: string;
  linkType?: 'none' | 'deal' | 'exclusive_offer' | 'business' | 'category' | 'screen' | 'url' | string;
  linkValue?: string;
  backgroundColor?: string;
  textColor?: string;
  subtitleColor?: string;
  buttonBgColor?: string;
  buttonTextColor?: string;
  badgeBgColor?: string;
  badgeTextColor?: string;
  isActive?: boolean;
  order?: number;
}
