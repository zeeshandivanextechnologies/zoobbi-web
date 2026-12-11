import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import { Star, Plus, Minus, ChevronRight, Utensils, Users, X, Search, Heart, Coffee } from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { StoreOfferRibbonSlider } from '../components/StoreOfferRibbon';
import { getDynamicImageUrl, DEFAULT_HERO_IMAGE } from '../utils/imageUtils';
import { getUnifiedStoreOffers, isLtoOffer } from '../utils/cashbackUtils';
import { hasCustomizations } from '../utils/menuUtils';

// Vector icons for categories matching Mobile App (iOS / Android)
const AllUtensilsIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor">
    <path d="M11 9H9V2H7v7H5V2H3v7c0 2.12 1.66 3.84 3.75 3.97V22h2.5v-9.03C11.34 12.84 13 11.12 13 9V2h-2v7zm5-3v8h2.5v8H21V2c-2.76 0-5 2.24-5 4z"/>
  </svg>
);

const FollowingHeartIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/>
  </svg>
);

const CashbackTagIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor">
    <path d="M21.41 11.58l-9-9C12.05 2.22 11.55 2 11 2H4c-1.1 0-2 .9-2 2v7c0 .55.22 1.05.59 1.42l9 9c.36.36.86.58 1.41.58.55 0 1.05-.22 1.41-.59l7-7c.37-.36.59-.86.59-1.41 0-.55-.23-1.06-.59-1.42zM5.5 7C4.67 7 4 6.33 4 5.5S4.67 4 5.5 4 7 4.67 7 5.5 6.33 7 5.5 7z"/>
  </svg>
);

const DineInTableVectorIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg className={className} style={style} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="4" y1="9" x2="20" y2="9" />
    <line x1="6" y1="9" x2="6" y2="19" />
    <line x1="18" y1="9" x2="18" y2="19" />
    <line x1="2" y1="5" x2="22" y2="5" />
  </svg>
);

const PizzaGridIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor">
    <circle cx="7" cy="7" r="3.2" />
    <circle cx="17" cy="7" r="3.2" />
    <circle cx="7" cy="17" r="3.2" />
    <circle cx="17" cy="17" r="3.2" />
  </svg>
);

const CuisineSquareGridIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor">
    <rect x="3.5" y="3.5" width="7" height="7" rx="1.75" />
    <rect x="13.5" y="3.5" width="7" height="7" rx="1.75" />
    <rect x="3.5" y="13.5" width="7" height="7" rx="1.75" />
    <rect x="13.5" y="13.5" width="7" height="7" rx="1.75" />
  </svg>
);

const IndianVectorIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 18c-4.41 0-8-3.59-8-8 0-.55.45-1 1-1h14c.55 0 1 .45 1 1 0 4.41-3.59 8-8 8zm-6-11c.5-1.5 2-3 4-3s3.5 1.5 4 3H6z"/>
  </svg>
);

const BurgerVectorIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 13H5c-1.1 0-2 .9-2 2v1c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2v-1c0-1.1-.9-2-2-2zm-7-8c-4.42 0-8 2.69-8 6h16c0-3.31-3.58-6-8-6zm-7 14h14v1c0 .55-.45 1-1 1H6c-.55 0-1-.45-1-1v-1z"/>
  </svg>
);

const ChineseVectorIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 6h-2c0-1.1-.9-2-2-2s-2 .9-2 2H7c-1.1 0-2 .9-2 2v1h14V8c0-1.1-.9-2-2-2zm-1 5H6l1.5 9h9l1.5-9z"/>
  </svg>
);

const ItalianVectorIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 4C7.58 4 4 7.58 4 12c0 3.86 2.74 7.08 6.42 7.82.52.1.84-.4.84-.82v-2.88c0-.7-.34-1.35-.91-1.74-1.22-.84-1.85-2.31-1.61-3.84.28-1.8 1.76-3.26 3.56-3.51 2.37-.33 4.41 1.28 4.67 3.52.14 1.2-.28 2.36-1.13 3.19-.48.47-.74 1.12-.74 1.79v2.59c0 .46.37.89.89.82 3.65-.54 6.47-3.72 6.47-7.61 0-4.42-3.58-8-8-8z"/>
  </svg>
);

const MexicanVectorIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 16.5c-3.03 0-5.5-2.47-5.5-5.5S10 7.5 13 7.5s5.5 2.47 5.5 5.5-2.47 5.5-5.5 5.5z"/>
  </svg>
);

const HalalVectorIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor">
    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 15h-2v-6h2v6zm4 0h-2v-6h2v6zm-2-8c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1z"/>
  </svg>
);

const getCuisineTheme = (name: string): { bgColor: string; iconTint: string; Icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }> } => {
  const lower = (name || '').toLowerCase();
  if (lower.includes('indian') || lower.includes('curry') || lower.includes('tandoor')) {
    return { bgColor: '#FEF3D6', iconTint: '#E65100', Icon: IndianVectorIcon };
  }
  if (lower.includes('chinese') || lower.includes('asian') || lower.includes('noodle') || lower.includes('dim sum')) {
    return { bgColor: '#FFEBEF', iconTint: '#E53935', Icon: ChineseVectorIcon };
  }
  if (lower.includes('pizza')) {
    return { bgColor: '#FFF3E0', iconTint: '#F57C00', Icon: PizzaGridIcon };
  }
  if (lower.includes('burger') || lower.includes('sandwich') || lower.includes('subway') || lower.includes('fast')) {
    return { bgColor: '#FFF8E1', iconTint: '#FFA000', Icon: BurgerVectorIcon };
  }
  if (lower.includes('italian') || lower.includes('pasta')) {
    return { bgColor: '#FFF3E0', iconTint: '#E65100', Icon: ItalianVectorIcon };
  }
  if (lower.includes('mexican') || lower.includes('taco') || lower.includes('burrito')) {
    return { bgColor: '#FEF3D6', iconTint: '#C62828', Icon: MexicanVectorIcon };
  }
  if (lower.includes('halal')) {
    return { bgColor: '#FFF3E0', iconTint: '#FB8C00', Icon: HalalVectorIcon };
  }
  if (lower.includes('cafe') || lower.includes('coffee') || lower.includes('bakery')) {
    return { bgColor: '#EDE7F6', iconTint: '#7E57C2', Icon: Coffee };
  }
  return { bgColor: '#FFF3E0', iconTint: '#F57C00', Icon: PizzaGridIcon };
};

export const HomeView: React.FC = () => {
  const { 
    restaurants, 
    setSelectedRestaurantId, 
    setSelectedMenuItemId,
    setItemDetailOriginView,
    setCurrentView, 
    cart,
    addToCart,
    updateQuantity,
    searchQuery,
    navigateToDineInQR,
    userCashbackPercent,
    banners,
    followingIds,
    toggleFollowRestaurant,
  } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showMoreModal, setShowMoreModal] = useState<boolean>(false);
  const [cuisineSearch, setCuisineSearch] = useState<string>('');
  const [currentBannerIndex, setCurrentBannerIndex] = useState<number>(0);
  const categoryScrollRef = React.useRef<HTMLDivElement>(null);
  const bannerScrollRef = React.useRef<HTMLDivElement>(null);
  const isBannerInteractingRef = React.useRef<boolean>(false);
  const bannerDragStateRef = React.useRef<{ isDown: boolean; startX: number; scrollLeft: number; moved: boolean }>({
    isDown: false,
    startX: 0,
    scrollLeft: 0,
    moved: false,
  });

  // Auto-scroll selected category pill into view
  React.useEffect(() => {
    if (!categoryScrollRef.current) return;
    const selectedBtn = categoryScrollRef.current.querySelector<HTMLButtonElement>(`[data-category-id="${selectedCategory}"]`);
    if (selectedBtn) {
      selectedBtn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [selectedCategory]);

  const activeBanners = (banners || []).filter(b => b.isActive !== false);

  const scrollToBanner = React.useCallback((index: number) => {
    const el = bannerScrollRef.current;
    if (!el || activeBanners.length === 0) return;
    const bounded = ((index % activeBanners.length) + activeBanners.length) % activeBanners.length;
    el.scrollTo({
      left: bounded * el.clientWidth,
      behavior: 'smooth',
    });
    setCurrentBannerIndex(bounded);
  }, [activeBanners.length]);

  React.useEffect(() => {
    if (activeBanners.length <= 1) return;
    const interval = setInterval(() => {
      if (isBannerInteractingRef.current) return;
      const nextIndex = (currentBannerIndex + 1) % activeBanners.length;
      scrollToBanner(nextIndex);
    }, 4000);
    return () => clearInterval(interval);
  }, [activeBanners.length, currentBannerIndex, scrollToBanner]);

  const handleBannerClick = (banner: any) => {
    const linkType = banner.linkType || 'none';
    const linkValue = banner.linkValue || '';

    switch (linkType) {
      case 'deal':
      case 'exclusive_offer':
        setCurrentView('lto');
        break;
      case 'business':
        if (linkValue) {
          setSelectedRestaurantId(linkValue);
          setCurrentView('restaurant-profile');
        }
        break;
      case 'category':
        if (linkValue) {
          const catNorm = linkValue.trim().toLowerCase();
          if (catNorm === 'dine in' || catNorm === 'dine-in' || catNorm === 'dine_in') {
            setSelectedCategory('Dine In');
          } else if (catNorm === 'cashback') {
            setSelectedCategory('Cashback');
          } else {
            setSelectedCategory(linkValue);
          }
          setCurrentView('home');
        } else {
          setSelectedCategory('Cashback');
          setCurrentView('home');
        }
        break;
      case 'screen':
        const screenNorm = (linkValue || '').trim().toLowerCase();
        switch (screenNorm) {
          case 'exclusive_offers':
          case 'lto':
            setCurrentView('lto');
            break;
          case 'cashback':
            setSelectedCategory('Cashback');
            setCurrentView('home');
            break;
          case 'dine_in':
          case 'dinein':
          case 'dine-in':
            setSelectedCategory('Dine In');
            setCurrentView('home');
            break;
          case 'deals':
          case 'all':
            setSelectedCategory('All');
            setCurrentView('home');
            break;
          case 'wallet':
            setCurrentView('cashback-wallet');
            break;
          case 'profile':
            setCurrentView('profile');
            break;
          default:
            setSelectedCategory('Cashback');
            setCurrentView('home');
        }
        break;
      case 'url':
        if (linkValue) {
          window.open(linkValue, '_blank');
        }
        break;
      default:
        setSelectedCategory('Cashback');
    }
  };

  // Dynamic top cuisine matching Android / iOS Home experience
  const isSpecialCategory = ['all', 'following', 'cashback', 'dine in', 'dine-in'].includes(selectedCategory.toLowerCase());
  const dynamicCuisineName = !isSpecialCategory && selectedCategory.trim() 
    ? selectedCategory.trim() 
    : 'Pizza';
  const dynamicTheme = getCuisineTheme(dynamicCuisineName);

  // Exact 6 categories matching Mobile App (Android / iOS):
  // 1. All
  // 2. Following
  // 3. Cashback
  // 4. Dine In
  // 5. [Dynamic Cuisine: Pizza / selected cuisine]
  // 6. Cuisine
  const categoryItems = [
    {
      id: 'All',
      label: 'All',
      bgColor: '#E8F0EE',
      iconTint: '#0E373B',
      Icon: AllUtensilsIcon,
      isCuisineAction: false,
    },
    {
      id: 'Following',
      label: 'Following',
      bgColor: '#EEF2FF',
      iconTint: '#4F46E5',
      Icon: FollowingHeartIcon,
      isCuisineAction: false,
    },
    {
      id: 'Cashback',
      label: 'Cashback',
      bgColor: '#FFEBEF',
      iconTint: '#E53935',
      Icon: CashbackTagIcon,
      isCuisineAction: false,
    },
    {
      id: 'Dine In',
      label: 'Dine In',
      bgColor: '#E8F5E9',
      iconTint: '#2E7D32',
      Icon: DineInTableVectorIcon,
      isCuisineAction: false,
    },
    {
      id: dynamicCuisineName,
      label: dynamicCuisineName,
      bgColor: dynamicTheme.bgColor,
      iconTint: dynamicTheme.iconTint,
      Icon: dynamicTheme.Icon,
      isCuisineAction: false,
    },
    {
      id: 'Cuisine',
      label: 'Cuisine',
      bgColor: '#E0F2F1',
      iconTint: '#00796B',
      Icon: CuisineSquareGridIcon,
      isCuisineAction: true,
    },
  ];

  // List of Cuisine Types for All Categories sheet matching Mobile App
  const allCuisineTypes = [
    { name: 'Pizza', icon: '🍕', bg: '#FFF7ED', color: '#E65100', defaultPlaces: 2 },
    { name: 'Greek', icon: '🍴', bg: '#E1F5FE', color: '#0288D1', defaultPlaces: 1 },
    { name: 'Subway', icon: '🥪', bg: '#FFF8E1', color: '#FFA000', defaultPlaces: 1 },
    { name: 'Momo', icon: '🥟', bg: '#FEF3D6', color: '#E65100', defaultPlaces: 1 },
    { name: 'British', icon: '🍴', bg: '#F3E5F5', color: '#8E24AA', defaultPlaces: 5 },
    { name: 'Italian', icon: '🍝', bg: '#FFE8D6', color: '#FF6D00', defaultPlaces: 1 },
    { name: 'Chinese', icon: '🥡', bg: '#FFEBEF', color: '#E53935', defaultPlaces: 1 },
    { name: 'Japanese', icon: '🍣', bg: '#E0F7FA', color: '#0097A7', defaultPlaces: 1 },
    { name: 'Halal', icon: '🍖', bg: '#FFF3E0', color: '#FB8C00', defaultPlaces: 1 },
    { name: 'Indian', icon: '🍛', bg: '#FEF3D6', color: '#E65100', defaultPlaces: 3 },
    { name: 'Burger', icon: '🍔', bg: '#FFF3E0', color: '#FB8C00', defaultPlaces: 2 },
    { name: 'Mexican', icon: '🌮', bg: '#E8F5E9', color: '#43A047', defaultPlaces: 1 },
  ];

  // Dynamically calculate place count for each cuisine
  const getPlaceCount = (cuisineName: string, defaultPlaces: number) => {
    const lower = cuisineName.toLowerCase();
    const count = restaurants.filter(r => 
      (r.cuisineType && r.cuisineType.toLowerCase().includes(lower)) ||
      (r.name && r.name.toLowerCase().includes(lower)) ||
      r.items.some(i => (i.category && i.category.toLowerCase().includes(lower)) || i.name.toLowerCase().includes(lower))
    ).length;
    return count > 0 ? count : defaultPlaces;
  };

  // Filter cuisines by search term in modal
  const filteredCuisines = allCuisineTypes.filter(c => 
    !cuisineSearch || c.name.toLowerCase().includes(cuisineSearch.toLowerCase().trim())
  );

  // Handle category selection
  const handleCategoryClick = (item: typeof categoryItems[0]) => {
    if (item.isCuisineAction) {
      setShowMoreModal(true);
    } else {
      setSelectedCategory(item.id);
    }
  };

  // Filter restaurants by active category and search query
  const filteredRestaurants = restaurants.filter(r => {
    const regularItems = (r.items || []).filter(i => !isLtoOffer(i));
    if (regularItems.length === 0) return false;

    // Search Query Filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase().trim();
      const matchesName = r.name.toLowerCase().includes(query);
      const matchesAddress = r.address ? r.address.toLowerCase().includes(query) : false;
      const matchesItems = r.items.some(i => 
        i.name.toLowerCase().includes(query) ||
        i.description.toLowerCase().includes(query) ||
        (i.category ? i.category.toLowerCase().includes(query) : false)
      );
      if (!matchesName && !matchesAddress && !matchesItems) return false;
    }

    // Category Filter
    if (selectedCategory === 'All') return true;

    if (selectedCategory === 'Following') {
      return r.isFollowing === true || followingIds.includes(r.id);
    }

    if (selectedCategory === 'Cashback') {
      const allOffers = [
        ...(r.storeOffers || []),
        ...(r.storeOffer ? [r.storeOffer] : [])
      ];
      const hasCashbackOffer = allOffers.some(o => {
        if (!o || o.isActive === false) return false;
        const type = (o.offerType || '').toUpperCase();
        if (type === 'DINE_IN' || type === 'DINE-IN') return false;
        if (o.title && o.title.toLowerCase().includes('dine')) return false;
        return true;
      });
      const hasCashbackItem = r.items.some(i => 
        (i as any).type?.toLowerCase().includes('cashback') || 
        (i.category && i.category.toLowerCase().includes('cashback')) ||
        i.name.toLowerCase().includes('cashback')
      );
      return hasCashbackOffer || hasCashbackItem;
    }

    if (selectedCategory === 'Dine In') {
      const allOffers = [
        ...(r.storeOffers || []),
        ...(r.storeOffer ? [r.storeOffer] : [])
      ];
      const hasDineInOffer = allOffers.some(o => {
        if (!o || o.isActive === false) return false;
        const type = (o.offerType || '').toUpperCase();
        if (type === 'DINE_IN' || type === 'DINE-IN') return true;
        if (o.title && o.title.toLowerCase().includes('dine')) return true;
        if ((o as any).dineInPercent && Number((o as any).dineInPercent) > 0) return true;
        return false;
      });
      return hasDineInOffer;
    }

    const catLower = selectedCategory.toLowerCase();
    return r.items.some(i => 
      (i.category && i.category.toLowerCase().includes(catLower)) ||
      i.name.toLowerCase().includes(catLower)
    ) || (r.cuisineType && r.cuisineType.toLowerCase().includes(catLower));
  });

  return (
    <main className="flex-1 bg-[#f8fafb] pb-24 animate-fade-in relative" data-purpose="restaurant-feed">
      {/* 1. Top Promotional Hero Banner Card (Scrollable / Swipeable Carousel matching Mobile User Apps) */}
      <div className="mx-4 mt-2.5 mb-3 select-none">
        {activeBanners.length > 0 ? (
          <div className="relative overflow-hidden rounded-[22px] shadow-xs">
            {/* Scrollable Banner Slider Container */}
            <div 
              ref={bannerScrollRef}
              onScroll={(e) => {
                const el = e.currentTarget;
                if (el.clientWidth > 0) {
                  const idx = Math.round(el.scrollLeft / el.clientWidth);
                  if (idx !== currentBannerIndex && idx >= 0 && idx < activeBanners.length) {
                    setCurrentBannerIndex(idx);
                  }
                }
              }}
              onTouchStart={() => {
                isBannerInteractingRef.current = true;
              }}
              onTouchEnd={() => {
                setTimeout(() => {
                  isBannerInteractingRef.current = false;
                }, 1500);
              }}
              onMouseDown={(e) => {
                const el = bannerScrollRef.current;
                if (!el) return;
                isBannerInteractingRef.current = true;
                bannerDragStateRef.current = {
                  isDown: true,
                  startX: e.pageX - el.offsetLeft,
                  scrollLeft: el.scrollLeft,
                  moved: false,
                };
              }}
              onMouseMove={(e) => {
                const el = bannerScrollRef.current;
                const state = bannerDragStateRef.current;
                if (!el || !state.isDown) return;
                const x = e.pageX - el.offsetLeft;
                const walk = x - state.startX;
                if (Math.abs(walk) > 6) {
                  state.moved = true;
                  el.scrollLeft = state.scrollLeft - walk;
                }
              }}
              onMouseUp={() => {
                const el = bannerScrollRef.current;
                const state = bannerDragStateRef.current;
                if (el && state.isDown && state.moved && el.clientWidth > 0) {
                  const snapIdx = Math.round(el.scrollLeft / el.clientWidth);
                  scrollToBanner(snapIdx);
                }
                state.isDown = false;
                setTimeout(() => {
                  state.moved = false;
                  isBannerInteractingRef.current = false;
                }, 200);
              }}
              onMouseLeave={() => {
                const state = bannerDragStateRef.current;
                if (state.isDown) {
                  state.isDown = false;
                  state.moved = false;
                  isBannerInteractingRef.current = false;
                }
              }}
              className="flex overflow-x-auto snap-x snap-mandatory no-scrollbar scroll-smooth touch-pan-x cursor-grab active:cursor-grabbing"
            >
              {activeBanners.map((banner, index) => {
                const bg = banner.backgroundColor || '#EAF5EE';
                const titleColor = banner.textColor || '#0B382C';
                const subColor = banner.subtitleColor || '#1E5144';
                const btnBg = banner.buttonBgColor || '#0E373B';
                const btnText = banner.buttonTextColor || '#FFFFFF';
                const badgeBg = banner.badgeBgColor || btnBg;
                const badgeText = banner.badgeTextColor || btnText;
                const bannerImg = getDynamicImageUrl(banner.image, DEFAULT_HERO_IMAGE);

                return (
                  <div
                    key={banner.id || banner._id || index}
                    onClick={() => {
                      if (bannerDragStateRef.current.moved) return;
                      handleBannerClick(banner);
                    }}
                    className="w-full shrink-0 snap-center p-4 pb-6 border border-[#0E373B]/10 flex items-center justify-between cursor-pointer transition-transform active:scale-[0.99]"
                    style={{ backgroundColor: bg }}
                  >
                    <div className="space-y-1 pr-2 flex-1 min-w-0">
                      {banner.badgeText && (
                        <span 
                          className="inline-block px-2 py-0.5 rounded text-[9px] font-black tracking-wider uppercase shadow-2xs"
                          style={{ backgroundColor: badgeBg, color: badgeText }}
                        >
                          {banner.badgeText}
                        </span>
                      )}
                      {banner.title && (
                        <p 
                          className="text-[11px] font-medium leading-none truncate"
                          style={{ color: subColor }}
                        >
                          {banner.title}
                        </p>
                      )}
                      {banner.subtitle && (
                        <h3 
                          className="text-base sm:text-lg font-black leading-tight line-clamp-2"
                          style={{ color: titleColor }}
                        >
                          {banner.subtitle}
                        </h3>
                      )}
                      <div className="pt-0.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (bannerDragStateRef.current.moved) return;
                            handleBannerClick(banner);
                          }}
                          className="px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer shadow-xs"
                          style={{ backgroundColor: btnBg, color: btnText }}
                        >
                          <span>{banner.buttonText || 'Explore Offers'}</span>
                          <span className="text-xs">→</span>
                        </button>
                      </div>
                    </div>
                    <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl overflow-hidden border border-white/80 bg-white shrink-0 shadow-xs ml-2 pointer-events-none">
                      <ImageWithFallback
                        src={bannerImg}
                        alt={banner.title || 'Promotional Banner'}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Carousel Indicators (Clickable) */}
            {activeBanners.length > 1 && (
              <div className="absolute bottom-2 left-0 right-0 flex justify-center items-center gap-1.5 z-10">
                {activeBanners.map((_, idx) => (
                  <button
                    key={idx}
                    type="button"
                    aria-label={`Go to banner ${idx + 1}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      scrollToBanner(idx);
                    }}
                    className={`transition-all duration-300 cursor-pointer ${
                      idx === currentBannerIndex
                        ? 'w-4.5 h-1.5 bg-[#FF7A68] rounded-full'
                        : 'w-1.5 h-1.5 bg-black/20 hover:bg-black/40 rounded-full'
                    }`}
                  />
                ))}
              </div>
            )}
          </div>
        ) : (
          /* Fallback Default Hero Banner */
          <div 
            onClick={() => setSelectedCategory('Cashback')}
            className="p-4 rounded-[22px] bg-[#EAF5EE] border border-[#0E373B]/10 flex items-center justify-between shadow-xs cursor-pointer"
          >
            <div className="space-y-1 pr-2">
              <span className="inline-block px-2 py-0.5 rounded bg-[#0E373B] text-white text-[9px] font-black tracking-wider uppercase">
                HOT DEAL
              </span>
              <p className="text-[11px] text-gray-500 font-medium leading-none">
                Eat more, Earn more!
              </p>
              <h3 className="text-base font-black text-[#0E373B] leading-tight">
                Up to 15% Cashback
              </h3>
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedCategory('Cashback');
                  }}
                  className="px-3.5 py-1.5 rounded-full bg-[#0E373B] hover:bg-[#144b50] text-white text-xs font-bold flex items-center gap-1.5 transition-transform active:scale-95 cursor-pointer shadow-xs"
                >
                  <span>Explore Offers</span>
                  <span className="text-xs">→</span>
                </button>
              </div>
            </div>
            <div className="w-20 h-20 rounded-2xl overflow-hidden border border-white/80 bg-white shrink-0 shadow-xs">
              <img
                src="https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=300&q=80"
                alt="Hot Deal Combo"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        )}
      </div>

      {/* 2. Category Selector Bar - EXACT 6 Categories matching Mobile App (fits screen evenly, no horizontal scroll) */}
      <div className="sticky top-0 z-20 bg-[#f8fafb]/95 backdrop-blur-md pt-2 pb-2.5 border-b border-gray-100/80 shadow-2xs">
        <div 
          ref={categoryScrollRef}
          className="flex items-center justify-between px-3 sm:px-4 max-w-[440px] mx-auto select-none"
        >
          {categoryItems.map(item => {
            const isSelected = item.isCuisineAction
              ? false
              : (selectedCategory.toLowerCase() === item.id.toLowerCase() || (item.id === 'All' && (!selectedCategory || selectedCategory === 'All')));
            const IconComp = item.Icon;
            return (
              <button
                key={item.id}
                data-category-id={item.id}
                onClick={() => handleCategoryClick(item)}
                className="flex flex-col items-center gap-1.5 cursor-pointer group transition-transform active:scale-95"
              >
                <div
                  style={{
                    backgroundColor: isSelected ? '#0E373B' : item.bgColor,
                  }}
                  className={`w-11 h-11 rounded-full flex items-center justify-center transition-all ${
                    isSelected ? 'shadow-md scale-105' : 'group-hover:scale-105'
                  }`}
                >
                  <IconComp
                    className="w-5 h-5 transition-colors"
                    style={{ color: isSelected ? '#FFFFFF' : item.iconTint }}
                  />
                </div>
                <span
                  className={`text-[10.5px] leading-tight text-center truncate max-w-[54px] transition-colors ${
                    isSelected ? 'font-bold text-[#0E373B]' : 'font-medium text-[#6B7280]'
                  }`}
                >
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Filter Indicator if custom category selected from Cuisine */}
      {selectedCategory !== 'All' && !['Following', 'Cashback', 'Dine In'].includes(selectedCategory) && (
        <div className="mx-4 mt-2 mb-1 flex items-center justify-between bg-teal-50 border border-teal-200/80 px-3 py-1.5 rounded-xl text-xs font-bold text-[#0E373B]">
          <span>Filter: {selectedCategory}</span>
          <button
            onClick={() => setSelectedCategory('All')}
            className="text-gray-500 hover:text-gray-800 text-xs font-normal underline cursor-pointer"
          >
            Clear
          </button>
        </div>
      )}

      {/* 3. Restaurant Feed */}
      {filteredRestaurants.length === 0 ? (
        <div className="text-center py-12 px-6 text-gray-500 flex flex-col items-center justify-center">
          {selectedCategory === 'Following' ? (
            <div className="max-w-xs mx-auto space-y-3">
              <div className="w-16 h-16 rounded-full bg-[#0E373B]/5 flex items-center justify-center mx-auto text-[#0E373B]">
                <Users className="w-8 h-8 opacity-80" />
              </div>
              <p className="font-bold text-base text-gray-800">
                {followingIds.length === 0
                  ? "You are not following any businesses yet"
                  : "No active offers from the businesses you follow"}
              </p>
              <p className="text-xs text-gray-400 leading-relaxed">
                {followingIds.length === 0
                  ? "Follow businesses to see their dine-in and cashback offers here!"
                  : "Check back later or explore other restaurants and deals."}
              </p>
              <button
                type="button"
                onClick={() => setSelectedCategory('All')}
                className="mt-2 inline-flex items-center justify-center px-5 py-2.5 rounded-full bg-[#0E373B] text-white text-xs font-bold hover:bg-[#144b50] transition-transform active:scale-95 shadow-sm cursor-pointer"
              >
                Explore Restaurants
              </button>
            </div>
          ) : (
            <>
              <p className="font-semibold text-lg text-gray-800">
                {selectedCategory === 'Dine In' ? 'No offer available' : 'No restaurants or offers found'}
              </p>
              <p className="text-sm mt-1 text-gray-400">
                {selectedCategory === 'Dine In' ? 'Check back soon for new dine-in specials' : 'Try selecting "All" or searching for a different item'}
              </p>
              {selectedCategory !== 'All' && (
                <button
                  type="button"
                  onClick={() => setSelectedCategory('All')}
                  className="mt-3 inline-flex items-center justify-center px-4 py-2 rounded-full bg-gray-100 text-gray-700 text-xs font-bold hover:bg-gray-200 transition-colors cursor-pointer"
                >
                  View All Restaurants
                </button>
              )}
            </>
          )}
        </div>
      ) : (
        filteredRestaurants.map(restaurant => {
          const displayItems = (restaurant.items || []).filter(item => !isLtoOffer(item)).sort((a, b) => (b.views || 0) - (a.views || 0));
          if (displayItems.length === 0) return null;

          return (
            <section key={restaurant.id} className="mt-2 mb-6 px-5" data-purpose="restaurant-group">
              {/* Restaurant Header matching Mobile User App */}
              <div className="flex items-center justify-between mb-2.5">
                <div 
                  onClick={() => {
                    setSelectedRestaurantId(restaurant.id);
                    setCurrentView('restaurant-profile');
                  }}
                  className="flex items-center gap-3 cursor-pointer group"
                >
                  <div className="w-11 h-11 rounded-full overflow-hidden border border-gray-100 shadow-xs shrink-0 bg-white group-hover:scale-105 transition-transform">
                    <ImageWithFallback 
                      alt={restaurant.name} 
                      className="w-full h-full object-cover" 
                      src={restaurant.logo} 
                      fallbackType="logo"
                    />
                  </div>
                  <div className="flex flex-col justify-center">
                    <h2 className="font-bold text-[16px] text-gray-900 leading-snug group-hover:text-[#0e373b] transition-colors">
                      {restaurant.name}
                    </h2>
                    <div className="flex items-center text-[12px] text-gray-500 font-medium mt-0.5 flex-wrap">
                      <span className="flex items-center text-amber-500 mr-1.5">
                        <Star className="w-3.5 h-3.5 mr-0.5 fill-amber-400 text-amber-400" />
                        <span className="font-bold text-gray-800 ml-0.5">{restaurant.rating.toFixed(1)}</span>
                        <span className="text-gray-400 font-normal ml-0.5">({restaurant.reviewCount})</span>
                      </span>
                      <span className="w-[3px] h-[3px] rounded-full bg-gray-300 mx-1.5" />
                      <span className="text-gray-500">{restaurant.distance}</span>
                      {(() => {
                        const isHalal = (restaurant.halalAvailable || '').toLowerCase() === 'yes' || (restaurant.halalAvailable || '').toLowerCase() === 'true';
                        const rawCuisine = (restaurant.cuisineType || restaurant.category || '').trim();
                        let cuisineStr = rawCuisine;
                        if (isHalal && rawCuisine) {
                          cuisineStr = rawCuisine.toLowerCase().includes('halal') ? rawCuisine : `${rawCuisine} / Halal`;
                        } else if (isHalal) {
                          cuisineStr = 'Halal';
                        }
                        if (!cuisineStr) return null;
                        return (
                          <>
                            <span className="w-[3px] h-[3px] rounded-full bg-gray-300 mx-1.5" />
                            <span className="text-gray-500">{cuisineStr}</span>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0 ml-2">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFollowRestaurant(restaurant.id);
                    }}
                    aria-label={restaurant.isFollowing ? "Unfollow business" : "Follow business"}
                    className={`w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer ${
                      restaurant.isFollowing
                        ? 'bg-rose-50 text-rose-500 hover:bg-rose-100'
                        : 'bg-gray-100/80 text-gray-400 hover:text-gray-600 hover:bg-gray-200'
                    }`}
                    title={restaurant.isFollowing ? "Following" : "Follow"}
                  >
                    <Heart className={`w-4 h-4 ${restaurant.isFollowing ? 'fill-rose-500 text-rose-500' : ''}`} />
                  </button>

                  <button 
                    onClick={() => {
                      setSelectedRestaurantId(restaurant.id);
                      setCurrentView('restaurant-profile');
                    }}
                    aria-label="View restaurant profile"
                    className="w-8 h-8 rounded-full bg-gray-100/80 hover:bg-gray-200 flex items-center justify-center text-gray-600 transition-colors cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Store Offers Banner / Multi-offer Horizontal Slider */}
              {(() => {
                const uniqueOffers = getUnifiedStoreOffers(
                  restaurant.storeOffers,
                  restaurant.storeOffer,
                  userCashbackPercent,
                  restaurant.id
                );

                const filteredOffers = uniqueOffers.filter(o => {
                  const type = (o.offerType || '').toUpperCase();
                  const isDineIn = type === 'DINE_IN' || type === 'DINE-IN' || (o.title && o.title.toLowerCase().includes('dine')) || Boolean((o as any).dineInPercent);
                  const isZoobbiOnly = (o.id && o.id.startsWith('zoobbi_cb_')) || (o._id && o._id.startsWith('zoobbi_cb_'));

                  if ((!selectedCategory || selectedCategory === 'All') && isZoobbiOnly) {
                    return false;
                  }
                  if (selectedCategory === 'Dine In') {
                    return isDineIn;
                  }
                  if (selectedCategory === 'Cashback') {
                    return !isDineIn;
                  }
                  return true;
                });

                if (filteredOffers.length === 0) return null;

                return (
                  <div className="mb-3">
                    <StoreOfferRibbonSlider
                      offers={filteredOffers}
                      restaurant={restaurant}
                      onRedeemClick={(claim) => {
                        const offer = filteredOffers.find(o => (o._id || o.id || o.offerId) === claim.offerId) || filteredOffers[0];
                        navigateToDineInQR(claim, restaurant, offer);
                      }}
                      compact
                    />
                  </div>
                );
              })()}

              {/* Products Horizontal Scroll Container aligned perfectly */}
              <div className="flex gap-3.5 overflow-x-auto no-scrollbar pb-3 pt-1 snap-x">
                {displayItems.map(item => {
                  const cartItem = cart.find(c => c.menuItem.id === item.id);
                  const itemQty = cartItem ? cartItem.quantity : 0;

                  return (
                    <div 
                      key={item.id} 
                      className="min-w-[138px] w-[138px] bg-white rounded-[18px] shadow-2xs border border-gray-100 overflow-hidden flex flex-col hover:shadow-xs transition-shadow shrink-0 snap-start cursor-pointer"
                      onClick={() => {
                        setSelectedRestaurantId(restaurant.id);
                        setCurrentView('restaurant-profile');
                      }}
                    >
                      <div className="p-1.5">
                        <ImageWithFallback 
                          alt={item.name} 
                          className="w-full h-[96px] object-cover rounded-[13px]" 
                          src={item.image} 
                          fallbackType="food"
                          itemName={item.name}
                          category={item.category}
                        />
                      </div>
                      <div className="p-2 pt-0.5 flex flex-col flex-grow">
                        <h4 className="text-xs font-bold text-gray-900 mb-0.5 line-clamp-1 hover:text-[#0e373b]">
                          {item.name}
                        </h4>
                        <p className="text-[10.5px] text-gray-400 font-medium mb-1 line-clamp-1">
                          {item.description || 'Fresh and high quality ingredients.'}
                        </p>


                        <div className="mt-auto flex justify-between items-center">
                          <span className="text-[#0e373b] font-extrabold text-[13px] whitespace-nowrap">
                            ${item.price.toFixed(2)}
                          </span>

                          {itemQty > 0 ? (
                            <div 
                              onClick={(e) => e.stopPropagation()}
                              className="flex items-center gap-1 bg-[#0e373b]/10 rounded-full px-1 py-0.5"
                            >
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateQuantity(item.id, itemQty - 1);
                                }}
                                className="w-5 h-5 rounded-full bg-[#0e373b] hover:bg-[#144b50] text-white flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
                                title="Decrease quantity"
                              >
                                <Minus className="w-2.5 h-2.5 stroke-[2.5]" />
                              </button>
                              <span className="font-extrabold text-[11px] text-[#0e373b] min-w-[10px] text-center leading-none">
                                {itemQty}
                              </span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  updateQuantity(item.id, itemQty + 1);
                                }}
                                className="w-5 h-5 rounded-full bg-[#0e373b] hover:bg-[#144b50] text-white flex items-center justify-center transition-transform active:scale-90 cursor-pointer"
                                title="Increase quantity"
                              >
                                <Plus className="w-2.5 h-2.5 stroke-[2.5]" />
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                if (hasCustomizations(item)) {
                                  setSelectedRestaurantId(restaurant.id);
                                  setSelectedMenuItemId(item.id);
                                  setItemDetailOriginView('home');
                                  setCurrentView('restaurant-detail');
                                } else {
                                  addToCart(item, restaurant.id, restaurant.name, 1);
                                }
                              }}
                              className="w-6 h-6 rounded-full bg-gray-100 hover:bg-[#0e373b] text-gray-700 hover:text-white flex items-center justify-center transition-all cursor-pointer"
                              title="Add to cart"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })
      )}

      {/* 4. All Categories Bottom Sheet / Modal matching Mobile App Screenshot */}
      {showMoreModal && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/60 backdrop-blur-xs animate-fade-in"
          onClick={() => setShowMoreModal(false)}
        >
          <div 
            className="bg-white w-full max-w-[400px] h-[85vh] sm:h-[80vh] rounded-t-[32px] sm:rounded-3xl p-5 pb-8 space-y-3 shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Sheet Handle */}
            <div className="w-10 h-1 bg-gray-300 rounded-full mx-auto -mt-1 mb-1 shrink-0" />

            {/* Header: Centered Title with Done Button */}
            <div className="flex items-center justify-between relative shrink-0">
              <div className="w-12" />
              <h3 className="font-extrabold text-[17px] text-gray-900 text-center flex-1">
                All Categories
              </h3>
              <button
                onClick={() => setShowMoreModal(false)}
                className="px-4 py-1.5 rounded-full bg-gray-100/90 hover:bg-gray-200 text-xs font-bold text-gray-800 transition-colors cursor-pointer"
              >
                Done
              </button>
            </div>

            {/* Search Input Bar */}
            <div className="flex items-center bg-[#F3F4F6] rounded-xl px-3.5 py-2.5 shrink-0">
              <Search className="w-4 h-4 text-gray-400 mr-2 shrink-0" />
              <input
                type="text"
                placeholder="Search cuisines..."
                value={cuisineSearch}
                onChange={(e) => setCuisineSearch(e.target.value)}
                className="w-full text-xs sm:text-sm bg-transparent outline-none text-gray-800 placeholder:text-gray-400"
              />
              {cuisineSearch && (
                <button 
                  onClick={() => setCuisineSearch('')} 
                  className="p-0.5 text-gray-400 hover:text-gray-600 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Scrollable Content inside modal */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-0.5 no-scrollbar">
              {/* Quick Card: All Categories */}
              <div
                onClick={() => {
                  setSelectedCategory('All');
                  setShowMoreModal(false);
                }}
                className={`w-full p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                  selectedCategory === 'All' 
                    ? 'bg-[#E8F0EE] border-[#0E373B]' 
                    : 'bg-white border-gray-200 hover:bg-gray-50'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-[#E8F0EE] text-[#0E373B] flex items-center justify-center shrink-0">
                    <Utensils className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-sm text-gray-900 leading-tight">All Categories</h4>
                    <p className="text-xs text-gray-500 mt-0.5">Show all items and offers</p>
                  </div>
                </div>
                {selectedCategory === 'All' && (
                  <div className="w-6 h-6 rounded-full bg-[#0E373B] flex items-center justify-center text-white text-xs font-bold shadow-xs">
                    ✓
                  </div>
                )}
              </div>

              {/* Section Header: Cuisine Types */}
              <div className="pt-1">
                <h4 className="text-xs font-bold text-gray-600 mb-2.5">
                  Cuisine Types
                </h4>

                {/* 3-Column Grid matching Screenshot */}
                <div className="grid grid-cols-3 gap-2.5 pb-4">
                  {filteredCuisines.map((cuisine) => {
                    const isSelected = selectedCategory.toLowerCase() === cuisine.name.toLowerCase();
                    const places = getPlaceCount(cuisine.name, cuisine.defaultPlaces);
                    return (
                      <div
                        key={cuisine.name}
                        onClick={() => {
                          setSelectedCategory(cuisine.name);
                          setShowMoreModal(false);
                        }}
                        className={`p-3 rounded-2xl border text-center transition-all cursor-pointer flex flex-col items-center justify-center gap-1 ${
                          isSelected
                            ? 'bg-[#E8F0EE] border-[#0E373B] shadow-xs'
                            : 'bg-white border-gray-100 hover:border-gray-200 shadow-2xs hover:shadow-xs'
                        }`}
                      >
                        <div
                          style={{ backgroundColor: cuisine.bg, color: cuisine.color }}
                          className="w-10 h-10 rounded-full flex items-center justify-center text-base mb-0.5"
                        >
                          {cuisine.icon}
                        </div>
                        <span className="font-bold text-xs text-gray-900 truncate w-full">
                          {cuisine.name}
                        </span>
                        <span className="text-[10px] text-gray-400 font-medium">
                          {places} {places === 1 ? 'place' : 'places'}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </main>
  );
};
