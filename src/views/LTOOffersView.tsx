import React, { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApp } from '../context/AppContext';
import { Heart, Star, Search, SearchX, MapPin, Utensils, Coffee, X, Grid } from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';

// Vector icons matching Mobile App (Android Material Icons)
const BurgerVectorIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor">
    <path d="M19 13H5c-1.1 0-2 .9-2 2v1c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2v-1c0-1.1-.9-2-2-2zm-7-8c-4.42 0-8 2.69-8 6h16c0-3.31-3.58-6-8-6zm-7 14h14v1c0 .55-.45 1-1 1H6c-.55 0-1-.45-1-1v-1z"/>
  </svg>
);

const DinnerVectorIcon: React.FC<{ className?: string; style?: React.CSSProperties }> = ({ className, style }) => (
  <svg className={className} style={style} viewBox="0 0 24 24" fill="currentColor">
    <path d="M2 19h20v2H2zM3 17h18c-.55-3.34-3.4-6-7.01-6.85V9.4C15.82 8.65 17 6.96 17 5c0-2.21-1.79-4-4-4S9 2.79 9 5c0 1.96 1.18 3.65 3.01 4.4v.75C8.4 11 5.55 13.66 3 17zm8-12c0-1.1.9-2 2-2s2 .9 2 2-.9 2-2 2-2-.9-2-2z"/>
  </svg>
);

interface LTOCategoryCircle {
  id: string;
  label: string;
  bgColor: string;
  iconColor: string;
  Icon: React.ComponentType<{ className?: string; style?: React.CSSProperties }>;
}

const BASE_LTO_CATEGORIES: LTOCategoryCircle[] = [
  { id: 'All', label: 'All', bgColor: '#E8F0EE', iconColor: '#0E373B', Icon: Utensils },
  { id: 'Following', label: 'Following', bgColor: '#EEF2FF', iconColor: '#4F46E5', Icon: Heart },
  { id: 'Breakfast', label: 'Breakfast', bgColor: '#FFF3E0', iconColor: '#FB8C00', Icon: Coffee },
  { id: 'Lunch', label: 'Lunch', bgColor: '#FFF3E0', iconColor: '#FB8C00', Icon: BurgerVectorIcon },
  { id: 'Dinner', label: 'Dinner', bgColor: '#FEF3D6', iconColor: '#E65100', Icon: DinnerVectorIcon },
  { id: 'Cuisine', label: 'Cuisine', bgColor: '#E0F2F1', iconColor: '#00796B', Icon: Grid },
];

interface CuisineTypeOption {
  name: string;
  icon: string;
  bg: string;
  color: string;
}

const DEFAULT_CUISINES: CuisineTypeOption[] = [
  { name: 'Indian', icon: '🍛', bg: '#FEF3D6', color: '#E65100' },
  { name: 'Pizza', icon: '🍕', bg: '#FFE8D6', color: '#FF6D00' },
  { name: 'Chinese', icon: '🥡', bg: '#FFEBEF', color: '#E53935' },
  { name: 'Burger', icon: '🍔', bg: '#FFF3E0', color: '#FB8C00' },
  { name: 'Mexican', icon: '🌮', bg: '#E8F5E9', color: '#43A047' },
  { name: 'Cafe', icon: '☕', bg: '#EDE7F6', color: '#7E57C2' },
  { name: 'Bakery', icon: '🍰', bg: '#FCE4EC', color: '#D81B60' },
  { name: 'Greek', icon: '🥗', bg: '#E1F5FE', color: '#0288D1' },
  { name: 'Japanese', icon: '🍱', bg: '#E0F7FA', color: '#0097A7' },
  { name: 'Beverages', icon: '🍹', bg: '#FFF8E1', color: '#FFA000' },
];

export const LTOOffersView: React.FC = () => {
  const {
    ltoDeals,
    navigateToLtoDetail,
    favoriteItemIds,
    toggleFavoriteItem,
    setCurrentView,
    isFollowing,
  } = useApp();

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [search, setSearch] = useState<string>('');
  const [showCuisineModal, setShowCuisineModal] = useState<boolean>(false);
  const [cuisineSearch, setCuisineSearch] = useState<string>('');

  // Collect all unique cuisines present in LTO deals + default cuisines
  const allCuisines = useMemo(() => {
    const list = [...DEFAULT_CUISINES];
    const seen = new Set(list.map(c => c.name.toLowerCase()));

    ltoDeals.forEach(deal => {
      const candidates = [deal.cuisineType, deal.category].filter(Boolean) as string[];
      candidates.forEach(cand => {
        const clean = cand.trim();
        if (clean && !seen.has(clean.toLowerCase()) && clean.length <= 25) {
          seen.add(clean.toLowerCase());
          list.push({
            name: clean,
            icon: '🍽️',
            bg: '#FEF3D6',
            color: '#E65100',
          });
        }
      });
    });

    return list;
  }, [ltoDeals]);

  // Count LTO offers per cuisine
  const getCuisineDealCount = (cuisineName: string) => {
    const lower = cuisineName.toLowerCase().trim();
    return ltoDeals.filter(o => {
      const cType = (o.cuisineType || '').toLowerCase();
      const cat = o.category.toLowerCase();
      const title = o.title.toLowerCase();
      const desc = o.description.toLowerCase();
      const merch = o.merchantName.toLowerCase();
      return cType.includes(lower) || cat.includes(lower) || title.includes(lower) || desc.includes(lower) || merch.includes(lower);
    }).length;
  };

  // Filter cuisines by search query inside modal
  const filteredCuisineModalList = useMemo(() => {
    if (!cuisineSearch.trim()) return allCuisines;
    const q = cuisineSearch.trim().toLowerCase();
    return allCuisines.filter(c => c.name.toLowerCase().includes(q));
  }, [allCuisines, cuisineSearch]);

  // Main filtered LTO deals matching Mobile Apps (Android ExclusiveOffersScreen.kt & iOS ExclusiveOffersView.swift)
  const filteredOffers = useMemo(() => {
    const cat = selectedCategory.trim().toLowerCase();
    let offers = ltoDeals;

    if (cat === 'all' || !cat) {
      offers = ltoDeals;
    } else if (cat === 'following') {
      offers = ltoDeals.filter(o => o.businessId && isFollowing(o.businessId));
    } else if (cat === 'breakfast') {
      offers = ltoDeals.filter(o => {
        const t = `${o.category} ${o.title} ${o.description}`.toLowerCase();
        return t.includes('breakfast') || t.includes('brunch') || t.includes('morning') ||
          t.includes('pancake') || t.includes('waffle') || t.includes('egg') ||
          t.includes('bakery') || t.includes('pastry') || t.includes('cafe') ||
          t.includes('coffee') || t.includes('tea');
      });
    } else if (cat === 'lunch') {
      offers = ltoDeals.filter(o => {
        const t = `${o.category} ${o.title} ${o.description}`.toLowerCase();
        return t.includes('lunch') || t.includes('combo') || t.includes('burger') ||
          t.includes('sandwich') || t.includes('wrap') || t.includes('pizza') ||
          t.includes('roll') || t.includes('meal') || t.includes('taco');
      });
    } else if (cat === 'dinner') {
      offers = ltoDeals.filter(o => {
        const t = `${o.category} ${o.title} ${o.description}`.toLowerCase();
        return t.includes('dinner') || t.includes('platter') || t.includes('bbq') ||
          t.includes('steak') || t.includes('buffet') || t.includes('curry') ||
          t.includes('biryani') || t.includes('pasta') || t.includes('meal');
      });
    } else {
      // Specific cuisine filter
      offers = ltoDeals.filter(o => {
        const cType = (o.cuisineType || '').toLowerCase();
        const category = o.category.toLowerCase();
        const title = o.title.toLowerCase();
        const merchant = o.merchantName.toLowerCase();
        const desc = o.description.toLowerCase();
        return cType.includes(cat) || category.includes(cat) || title.includes(cat) || merchant.includes(cat) || desc.includes(cat);
      });
    }

    const tokens = search.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return offers;

    return offers.filter(offer =>
      tokens.some(token =>
        offer.merchantName.toLowerCase().includes(token) ||
        offer.category.toLowerCase().includes(token) ||
        offer.address.toLowerCase().includes(token) ||
        offer.title.toLowerCase().includes(token) ||
        offer.description.toLowerCase().includes(token) ||
        (offer.cuisineType && offer.cuisineType.toLowerCase().includes(token))
      )
    );
  }, [ltoDeals, selectedCategory, search, isFollowing]);

  const isCustomCuisineSelected = selectedCategory !== 'All' && !['Following', 'Breakfast', 'Lunch', 'Dinner'].includes(selectedCategory);

  return (
    <div className="min-h-screen bg-surface pb-28 animate-fade-in">
      {/* Sticky Top Header Section (Header + Search + Category Circles) */}
      <div className="sticky top-0 z-20 bg-[#f8fafb]/95 backdrop-blur-md border-b border-gray-100/80 shadow-2xs">
        {/* Header */}
        <div className="flex items-center justify-between px-5 pt-4 pb-2">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900 tracking-tight">Limited Time Offers</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {filteredOffers.length} exclusive {filteredOffers.length === 1 ? 'deal' : 'deals'} available
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCurrentView('lto-favorites')}
            aria-label="View favorite offers"
            className="w-10 h-10 rounded-full bg-primary/10 text-primary flex items-center justify-center hover:bg-primary/20 transition-colors cursor-pointer shrink-0"
          >
            <Heart className="w-5 h-5" />
          </button>
        </div>

        {/* Search */}
        <div className="px-5 pb-2">
          <div className="relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search offers, merchants, places..."
              className="w-full bg-white border border-gray-200 rounded-2xl pl-10 pr-4 py-2 text-xs font-medium text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary transition-all shadow-2xs"
            />
          </div>
        </div>

        {/* Category Circles Row matching Mobile Apps */}
        <div className="flex items-center justify-between px-4 sm:px-6 pb-2.5 overflow-x-auto no-scrollbar gap-2 touch-pan-x">
          {BASE_LTO_CATEGORIES.map(item => {
            const isSelected = item.id === 'All'
              ? (selectedCategory === 'All' || !selectedCategory)
              : item.id === 'Cuisine'
                ? isCustomCuisineSelected
                : selectedCategory.toLowerCase() === item.id.toLowerCase();

            const IconComp = item.Icon;
            const labelText = item.id === 'Cuisine' && isCustomCuisineSelected ? selectedCategory : item.label;

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (item.id === 'Cuisine') {
                    setShowCuisineModal(true);
                  } else {
                    setSelectedCategory(item.id);
                  }
                }}
                className="flex flex-col items-center gap-1 shrink-0 cursor-pointer group min-w-[50px] transition-transform active:scale-95"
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
                    style={{ color: isSelected ? '#FFFFFF' : item.iconColor }}
                  />
                </div>
                <span
                  className={`text-[10.5px] whitespace-nowrap transition-colors max-w-[58px] truncate ${
                    isSelected ? 'font-extrabold text-[#0E373B]' : 'font-medium text-gray-500'
                  }`}
                >
                  {labelText}
                </span>
              </button>
            );
          })}
        </div>

        {/* Active Filter Bar if a custom cuisine was chosen from the modal */}
        {isCustomCuisineSelected && (
          <div className="mx-5 mb-2.5 flex items-center justify-between bg-teal-50 border border-teal-200/80 px-3.5 py-1.5 rounded-xl text-xs font-bold text-[#0E373B]">
            <span>Filter: {selectedCategory}</span>
            <button
              onClick={() => setSelectedCategory('All')}
              className="text-gray-500 hover:text-gray-800 text-xs font-semibold underline cursor-pointer"
            >
              Clear
            </button>
          </div>
        )}
      </div>

      <div className="pt-3">
        {/* Offer list */}
        <div className="px-5 space-y-4">
          {filteredOffers.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                <SearchX className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="font-extrabold text-gray-900 text-base">No offers found</h3>
              <p className="text-xs text-gray-500 mt-1 max-w-[240px]">
                {ltoDeals.length === 0
                  ? 'There are no limited time offers available right now. Please check back soon.'
                  : 'Try a different category or search term to find more deals.'}
              </p>
            </div>
          ) : (
            filteredOffers.map((offer) => {
              const isFavorite = favoriteItemIds.includes(offer.id);
              const isRedeemed = offer.status === 'Redeemed';

              return (
                <button
                  key={offer.id}
                  type="button"
                  onClick={() => navigateToLtoDetail(offer)}
                  className="w-full text-left bg-white rounded-3xl overflow-hidden shadow-soft border border-gray-100 p-4 hover:border-primary/30 transition-all active:scale-[0.99] cursor-pointer"
                >
                  {/* Merchant row */}
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-11 h-11 rounded-full overflow-hidden bg-gray-100 shrink-0 border border-gray-100">
                      <ImageWithFallback
                        src={offer.logoUrl}
                        alt={offer.merchantName}
                        className="w-full h-full object-cover"
                        fallbackType="logo"
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="font-extrabold text-sm text-gray-900 truncate">{offer.merchantName}</h3>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="flex items-center gap-1 text-[11px] text-gray-500 font-medium">
                          <MapPin className="w-3 h-3" />
                          {offer.distance}
                        </span>
                        {offer.rating > 0 && (
                          <span className="flex items-center gap-0.5 text-[11px] text-gray-500 font-medium">
                            <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                            {offer.rating.toFixed(1)}
                          </span>
                        )}
                      </div>
                    </div>

                    <span
                      role="button"
                      tabIndex={0}
                      aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleFavoriteItem(offer.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          e.stopPropagation();
                          toggleFavoriteItem(offer.id);
                        }
                      }}
                      className="w-8 h-8 rounded-full bg-gray-50 hover:bg-gray-100 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                    >
                      <Heart className={`w-4 h-4 ${isFavorite ? 'text-red-500 fill-red-500' : 'text-gray-400'}`} />
                    </span>

                    {(offer.isBirthdayOffer || offer.targetAudience === 'birthday') && (
                      <span className="text-[10px] font-black px-2 py-0.5 rounded-full bg-[#FFF3E0] text-[#E65100] border border-[#FFE0B2] shrink-0">
                        🎂 Birthday Special
                      </span>
                    )}

                    <span
                      className={`text-[10px] font-extrabold px-2.5 py-1 rounded-full shrink-0 ${
                        isRedeemed ? 'bg-gray-100 text-gray-500' : 'bg-emerald-50 text-emerald-600'
                      }`}
                    >
                      {offer.status}
                    </span>
                  </div>

                  {/* Offer body */}
                  <div className="flex gap-3">
                    <div className="flex-1 min-w-0">
                      <h4 className="font-extrabold text-sm text-gray-900 leading-snug line-clamp-2">{offer.title}</h4>
                      <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                        <span className="bg-red-50 text-red-600 text-[10px] font-extrabold px-2.5 py-1 rounded-full">
                          {offer.discountText}
                        </span>
                        {(offer.isBirthdayOffer || offer.targetAudience === 'birthday') ? (
                          <span className="text-[10px] font-bold text-[#E65100] bg-[#FFF3E0] border border-[#FFE0B2] px-2 py-0.5 rounded-full">
                            Redeem in 60 Days
                          </span>
                        ) : offer.noExpiry && (
                          <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                            No Expiry
                          </span>
                        )}
                      </div>
                      <div className="flex items-baseline gap-2 mt-2">
                        <span className="font-extrabold text-base text-[#0e373b]">{offer.offerPrice}</span>
                        <span className="text-[11px] text-gray-400 line-through font-medium">{offer.originalPrice}</span>
                      </div>
                    </div>

                    <div className="w-24 h-24 rounded-2xl overflow-hidden bg-gray-100 shrink-0">
                      <ImageWithFallback
                        src={offer.imageUrl}
                        alt={offer.title}
                        className="w-full h-full object-cover"
                        fallbackType="food"
                        itemName={offer.title}
                      />
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      </div>

      {/* Cuisine Picker Modal matching Mobile App (Android & iOS) */}
      {showCuisineModal && typeof document !== 'undefined' && createPortal(
        <div 
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
          onClick={() => setShowCuisineModal(false)}
        >
          <div 
            className="bg-white w-full max-w-md rounded-[28px] overflow-hidden shadow-2xl border border-gray-100 flex flex-col max-h-[85vh] animate-scale-up"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="p-5 pb-3 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-black text-gray-900 tracking-tight">All Cuisines</h3>
                <p className="text-xs text-gray-400 font-medium">Select a cuisine to filter exclusive offers</p>
              </div>
              <button
                type="button"
                onClick={() => setShowCuisineModal(false)}
                className="w-9 h-9 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Search Input */}
            <div className="p-4 pb-2 border-b border-gray-50 bg-gray-50/50">
              <div className="relative">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  value={cuisineSearch}
                  onChange={(e) => setCuisineSearch(e.target.value)}
                  placeholder="Search cuisines..."
                  className="w-full bg-white border border-gray-200 rounded-xl pl-10 pr-4 py-2 text-xs font-semibold text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#0E373B] shadow-2xs"
                />
              </div>
            </div>

            {/* Cuisines Grid */}
            <div className="p-4 overflow-y-auto no-scrollbar max-h-[60vh] space-y-2">
              <div className="grid grid-cols-2 gap-2.5">
                {/* All / Reset Option */}
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('All');
                    setShowCuisineModal(false);
                  }}
                  className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                    selectedCategory === 'All'
                      ? 'bg-[#0E373B]/5 border-[#0E373B] shadow-xs'
                      : 'bg-white border-gray-100 hover:border-gray-200'
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-[#E8F0EE] flex items-center justify-center text-lg shrink-0">
                    🍽️
                  </div>
                  <div className="min-w-0">
                    <p className={`text-xs font-black truncate ${selectedCategory === 'All' ? 'text-[#0E373B]' : 'text-gray-900'}`}>
                      All Cuisines
                    </p>
                    <p className="text-[10px] text-gray-400 font-medium">
                      {ltoDeals.length} {ltoDeals.length === 1 ? 'deal' : 'deals'}
                    </p>
                  </div>
                </button>

                {filteredCuisineModalList.map((cuisine) => {
                  const count = getCuisineDealCount(cuisine.name);
                  const isCur = selectedCategory.toLowerCase() === cuisine.name.toLowerCase();

                  return (
                    <button
                      key={cuisine.name}
                      type="button"
                      onClick={() => {
                        setSelectedCategory(cuisine.name);
                        setShowCuisineModal(false);
                      }}
                      className={`p-3 rounded-2xl border text-left flex items-center gap-3 transition-all cursor-pointer ${
                        isCur
                          ? 'bg-[#0E373B]/5 border-[#0E373B] shadow-xs'
                          : 'bg-white border-gray-100 hover:border-gray-200'
                      }`}
                    >
                      <div 
                        style={{ backgroundColor: cuisine.bg }}
                        className="w-10 h-10 rounded-full flex items-center justify-center text-lg shrink-0"
                      >
                        {cuisine.icon}
                      </div>
                      <div className="min-w-0">
                        <p className={`text-xs font-black truncate ${isCur ? 'text-[#0E373B]' : 'text-gray-900'}`}>
                          {cuisine.name}
                        </p>
                        <p className="text-[10px] text-gray-400 font-medium">
                          {count} {count === 1 ? 'deal' : 'deals'}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
