import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { ArrowLeft, Plus, Search, X, ShoppingBag, ChevronRight } from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import type { MenuItem } from '../types';
import { hasCustomizations } from '../utils/menuUtils';
import { getItemCashbackText, isLtoOffer } from '../utils/cashbackUtils';

export const RestaurantFullMenuView: React.FC = () => {
  const {
    selectedRestaurant,
    setCurrentView,
    setSelectedMenuItemId,
    setItemDetailOriginView,
    addToCart,
    cart,
    updateQuantity,
    showToast,
    userCashbackPercent,
    openCartForRestaurant,
  } = useApp();

  if (!selectedRestaurant) {
    return (
      <div className="min-h-screen bg-[#f8fafb] flex items-center justify-center text-gray-500 text-sm font-semibold">
        Loading restaurant details...
      </div>
    );
  }

  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [isSearching, setIsSearching] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const sectionRefs = useRef<{ [key: string]: HTMLDivElement | null }>({});
  const pillsRef = useRef<HTMLDivElement>(null);
  const isClickScrolling = useRef(false);

  // All items (both active and sold-out, matching mobile app, excluding LTO deals)
  const allItems = useMemo(
    () => (selectedRestaurant.items || []).filter(i => !isLtoOffer(i)),
    [selectedRestaurant.items]
  );

  const isSearchActive = isSearching && searchQuery.trim().length > 0;
  const searchFilteredItems = useMemo(() => {
    if (!isSearchActive) return [];
    const q = searchQuery.trim().toLowerCase();
    return allItems.filter(item => 
      item.name.toLowerCase().includes(q) ||
      (item.description || '').toLowerCase().includes(q) ||
      (item.category || '').toLowerCase().includes(q)
    );
  }, [allItems, isSearchActive, searchQuery]);

  // Popular items (matching iOS isDealPopular and Android popularItems)
  const popularItems = useMemo(
    () => allItems.filter(i => i.isPopular || i.isBestSeller || i.category === 'Most Popular'),
    [allItems]
  );

  // Non-popular category names in order (excluding 'Most Popular')
  const nonPopularCategories = useMemo(() => {
    const list: string[] = [];
    allItems.forEach(item => {
      const cat = item.category && item.category !== 'Most Popular' ? item.category : '';
      if (cat && !list.includes(cat)) {
        list.push(cat);
      }
    });
    return list.length > 0 ? list : ['Menu'];
  }, [allItems]);

  // Categories pill list: ['All', ...nonPopularCategories] matching iOS & Android
  const categories = useMemo(() => ['All', ...nonPopularCategories], [nonPopularCategories]);

  // Group items by non-popular category
  const categoriesMap = useMemo(() => {
    const map: { [cat: string]: MenuItem[] } = {};
    nonPopularCategories.forEach(cat => {
      map[cat] = allItems.filter(item => item.category === cat);
    });
    return map;
  }, [allItems, nonPopularCategories]);

  // Relevant cart stats for this business
  const relevantCartItems = useMemo(() => {
    return cart.filter(c => c.restaurantId === selectedRestaurant.id);
  }, [cart, selectedRestaurant.id]);

  const displayCartCount = useMemo(() => {
    return relevantCartItems.reduce((acc, c) => acc + c.quantity, 0);
  }, [relevantCartItems]);

  const displayCartCost = useMemo(() => {
    return relevantCartItems.reduce((acc, c) => acc + (c.menuItem.price * c.quantity), 0);
  }, [relevantCartItems]);

  // Scroll spy — update active category pill based on scroll position
  const handleScroll = useCallback(() => {
    if (isClickScrolling.current || isSearchActive) return;

    const scrollEl = document.getElementById('full-menu-scroll');
    if (!scrollEl) return;

    const scrollTop = scrollEl.scrollTop;
    const offset = 140;

    let current = 'All';

    for (const cat of nonPopularCategories) {
      const el = sectionRefs.current[cat];
      if (el && el.offsetTop - offset <= scrollTop) {
        current = cat;
      }
    }

    if (current !== selectedCategory) {
      setSelectedCategory(current);
      const pillBtn = document.getElementById(`pill-${current}`);
      pillBtn?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    }
  }, [selectedCategory, nonPopularCategories, isSearchActive]);

  useEffect(() => {
    const scrollEl = document.getElementById('full-menu-scroll');
    if (!scrollEl) return;
    scrollEl.addEventListener('scroll', handleScroll, { passive: true });
    return () => scrollEl.removeEventListener('scroll', handleScroll);
  }, [handleScroll]);

  const scrollToSection = (cat: string) => {
    const scrollEl = document.getElementById('full-menu-scroll');
    if (!scrollEl) return;

    isClickScrolling.current = true;
    setSelectedCategory(cat);

    if (cat === 'All') {
      scrollEl.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      const el = sectionRefs.current[cat];
      if (el) {
        const offset = 120;
        const top = el.offsetTop - offset;
        scrollEl.scrollTo({ top, behavior: 'smooth' });
      }
    }

    const pillBtn = document.getElementById(`pill-${cat}`);
    pillBtn?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });

    setTimeout(() => {
      isClickScrolling.current = false;
    }, 400);
  };

  const handlePlusClick = (e: React.MouseEvent, item: MenuItem) => {
    e.stopPropagation();
    if (item.isActive === false) {
      showToast('This item is currently sold out');
      return;
    }
    if (hasCustomizations(item)) {
      setSelectedMenuItemId(item.id);
      setItemDetailOriginView('restaurant-full-menu');
      setCurrentView('restaurant-detail');
    } else {
      addToCart(item, selectedRestaurant.id, selectedRestaurant.name, 1);
    }
  };

  return (
    <div id="full-menu-scroll" className="min-h-screen bg-[#f8fafb] pb-28 text-gray-800 overflow-y-auto h-screen">
      {/* Header Top Bar matching Android & iOS (Centered 'Menu', soft circular buttons) */}
      <div className="sticky top-0 z-30 bg-[#f8fafb]/95 backdrop-blur-md px-4 pt-3 pb-2">
        <div className="flex items-center justify-between">
          <button
            onClick={() => setCurrentView('restaurant-profile')}
            className="w-10 h-10 rounded-full bg-[#eff2f4] text-[#191c1d] hover:bg-[#e2e6e9] flex items-center justify-center transition-colors active:scale-95 cursor-pointer shrink-0 shadow-2xs"
            aria-label="Back to restaurant profile"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
          </button>

          <h1 className="text-xl font-bold text-[#191c1d] tracking-tight">
            Menu
          </h1>

          <button
            onClick={() => {
              setIsSearching(!isSearching);
              if (isSearching) setSearchQuery('');
            }}
            className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors active:scale-95 cursor-pointer shrink-0 shadow-2xs ${
              isSearching ? 'bg-[#191c1d] text-white' : 'bg-[#eff2f4] text-[#191c1d] hover:bg-[#e2e6e9]'
            }`}
            aria-label="Search menu"
          >
            {isSearching ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
          </button>
        </div>

        {/* Expandable Search Input matching Android & iOS */}
        {isSearching && (
          <div className="mt-2.5 relative animate-fade-in">
            <div className="flex items-center bg-white border border-[#e1e3e4] rounded-[14px] px-3.5 py-2.5 shadow-2xs">
              <Search className="w-4 h-4 text-[#0e373b] shrink-0 mr-2" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                placeholder="Search in menu..."
                className="w-full bg-transparent text-sm font-medium text-[#191c1d] placeholder:text-gray-400 outline-none"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-gray-400 hover:text-gray-600 p-0.5 ml-1"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Category Horizontal Filter Bar (matching Android PopularItemsScreen) */}
      {!isSearchActive && (
        <div
          ref={pillsRef}
          className="sticky top-[58px] z-20 bg-[#f8fafb]/95 backdrop-blur-md px-4 py-2"
        >
          <div className="flex gap-2 overflow-x-auto no-scrollbar py-0.5">
            {categories.map(cat => {
              const isActive = selectedCategory === cat;
              return (
                <button
                  key={cat}
                  id={`pill-${cat}`}
                  onClick={() => scrollToSection(cat)}
                  className={`px-4.5 py-2 rounded-full text-sm transition-all whitespace-nowrap cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-[#103a3c] text-white font-bold shadow-xs'
                      : 'bg-[#eff2f4] text-[#191c1d] font-semibold hover:bg-[#e2e6e9]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Menu List Content */}
      <div className="px-4 pt-2">
        {isSearchActive ? (
          searchFilteredItems.length === 0 ? (
            <div className="text-center py-16">
              <Search className="w-10 h-10 text-gray-300 mx-auto mb-3" />
              <h3 className="text-base font-bold text-[#0e373b] mb-1">No items found</h3>
              <p className="text-xs text-gray-400">No dishes match "{searchQuery}"</p>
            </div>
          ) : (
            <div>
              <div className="text-xs font-bold text-[#536163] mb-3">
                {searchFilteredItems.length} item{searchFilteredItems.length === 1 ? '' : 's'} found
              </div>
              <div className="space-y-3">
                {searchFilteredItems.map(item => {
                  const isSoldOut = item.isActive === false;
                  const cartItem = cart.find(c => c.menuItem.id === item.id);
                  const itemQty = cartItem ? cartItem.quantity : 0;

                  return (
                    <div
                      key={item.id}
                      onClick={() => {
                        setSelectedMenuItemId(item.id);
                        setItemDetailOriginView('restaurant-full-menu');
                        setCurrentView('restaurant-detail');
                      }}
                      className="bg-white rounded-[20px] p-3 shadow-2xs border border-[#f0f2f5] flex items-center gap-3 cursor-pointer hover:shadow-xs transition-shadow"
                    >
                      {/* Left Thumbnail (76px x 76px) */}
                      <div className="relative w-[76px] h-[76px] rounded-[16px] overflow-hidden shrink-0 bg-[#f0f2f5]">
                        <ImageWithFallback
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover"
                          fallbackType="food"
                          itemName={item.name}
                          category={item.category}
                        />
                        {isSoldOut && (
                          <div className="absolute inset-0 bg-black/55 flex items-center justify-center z-10 p-1">
                            <span className="text-[10px] font-black text-white leading-tight text-center tracking-wider">
                              SOLD<br />OUT
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Middle: Title, Description, Cashback */}
                      <div className="flex-1 min-w-0 pr-1">
                        <h3 className={`font-bold text-[15px] leading-tight truncate ${isSoldOut ? 'text-gray-400' : 'text-[#191c1d]'}`}>
                          {item.name}
                        </h3>
                        <p className="text-xs text-[#8e9598] font-medium line-clamp-1 mt-1 leading-tight">
                          {item.description || 'Delicious dish'}
                        </p>

                        {/* Cashback Badge on item row */}
                        {(() => {
                          const cbText = getItemCashbackText(
                            item,
                            selectedRestaurant.storeOffers,
                            selectedRestaurant.storeOffer,
                            userCashbackPercent,
                            selectedRestaurant.id
                          );
                          if (!cbText) return null;

                          return (
                            <span className="inline-block mt-1.5 text-[9px] font-black text-emerald-800 bg-emerald-100/90 px-1.5 py-0.5 rounded-[4px] border border-emerald-200">
                              {cbText}
                            </span>
                          );
                        })()}
                      </div>

                      {/* Right Column: Price at top, + Button at bottom (h-[76px], SpaceBetween) */}
                      <div className="flex flex-col justify-between items-end h-[76px] py-0.5 shrink-0">
                        <span className={`font-bold text-[15px] whitespace-nowrap ${isSoldOut ? 'text-gray-400' : 'text-[#191c1d]'}`}>
                          ${item.price.toFixed(2)}
                        </span>

                        {isSoldOut ? (
                          <span className="text-[10px] font-bold text-gray-400 bg-[#f2f4f5] px-2 py-0.5 rounded-[6px]">
                            Sold Out
                          </span>
                        ) : itemQty > 0 ? (
                          <div
                            className="flex items-center space-x-1 bg-gray-50 border border-gray-200 rounded-full px-1.5 py-0.5"
                            onClick={e => e.stopPropagation()}
                          >
                            <button
                              onClick={() => updateQuantity(item.id, itemQty - 1)}
                              className="w-5 h-5 rounded-full bg-white flex items-center justify-center text-gray-700 font-bold text-xs shadow-2xs cursor-pointer"
                            >
                              -
                            </button>
                            <span className="text-xs font-bold text-gray-900 min-w-[12px] text-center">
                              {itemQty}
                            </span>
                            <button
                              onClick={() => updateQuantity(item.id, itemQty + 1)}
                              className="w-5 h-5 rounded-full bg-[#191c1d] flex items-center justify-center text-white font-bold text-xs shadow-2xs cursor-pointer"
                            >
                              +
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={e => handlePlusClick(e, item)}
                            className="w-8 h-8 rounded-full border-[1.5px] border-[#191c1d] bg-white text-[#191c1d] hover:bg-[#191c1d] hover:text-white flex items-center justify-center transition-colors cursor-pointer active:scale-90 shadow-2xs"
                            aria-label={hasCustomizations(item) ? `Customize ${item.name}` : `Add ${item.name} to cart`}
                            title={hasCustomizations(item) ? 'Customize Item' : 'Add to cart'}
                          >
                            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )
        ) : (
          <>
            {/* 1. Most Popular Section (Horizontal Carousel matching Android PopularCardItem) */}
            {popularItems.length > 0 && (
              <div
                ref={el => { sectionRefs.current['Most Popular'] = el; }}
                className="mb-6"
              >
                <h2 className="text-xl font-extrabold text-[#191c1d] tracking-tight mb-3">
                  Most Popular
                </h2>

                <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 -mx-4 px-4 snap-x">
                  {popularItems.map(item => {
                    const isSoldOut = item.isActive === false;
                    const cartItem = cart.find(c => c.menuItem.id === item.id);
                    const itemQty = cartItem ? cartItem.quantity : 0;

                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          setSelectedMenuItemId(item.id);
                          setItemDetailOriginView('restaurant-full-menu');
                          setCurrentView('restaurant-detail');
                        }}
                        className="min-w-[125px] w-[125px] bg-white rounded-[20px] p-2 shadow-2xs border border-[#f0f2f5] flex flex-col justify-between cursor-pointer hover:shadow-xs transition-shadow shrink-0 snap-start"
                      >
                        <div>
                          <div className="relative w-full h-[84px] rounded-[14px] overflow-hidden mb-1.5 bg-[#f0f2f5]">
                            <ImageWithFallback
                              alt={item.name}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                              src={item.image}
                              fallbackType="food"
                              itemName={item.name}
                              category={item.category}
                            />
                            {isSoldOut ? (
                              <div className="absolute inset-0 bg-black/55 flex items-center justify-center z-10">
                                <span className="text-[10px] font-black text-white px-1.5 py-0.5 rounded bg-black/40 tracking-wider">
                                  SOLD OUT
                                </span>
                              </div>
                            ) : (item.isBestSeller || item.isPopular) && (
                              <span className="bg-[#0e373b] text-white font-extrabold text-[8px] tracking-wider px-1.5 py-0.5 rounded-[4px] uppercase absolute top-1.5 left-1.5 z-10 shadow-xs">
                                BEST SELLER
                              </span>
                            )}
                          </div>

                          <h3 className={`font-bold text-[13px] line-clamp-1 leading-tight mb-0.5 ${isSoldOut ? 'text-gray-400' : 'text-[#191c1d]'}`}>
                            {item.name}
                          </h3>

                          {/* Cashback Badge on item */}
                          {(() => {
                            const cbText = getItemCashbackText(
                              item,
                              selectedRestaurant.storeOffers,
                              selectedRestaurant.storeOffer,
                              userCashbackPercent,
                              selectedRestaurant.id
                            );
                            if (!cbText) return null;

                            return (
                              <div className="mb-1 flex items-center">
                                <span className="text-[9px] font-black text-emerald-800 bg-emerald-100/90 px-1 py-0.5 rounded-[4px] border border-emerald-200">
                                  {cbText}
                                </span>
                              </div>
                            );
                          })()}
                        </div>

                        <div className="flex items-center justify-between mt-auto pt-1">
                          <span className={`font-extrabold text-[13px] truncate ${isSoldOut ? 'text-gray-400' : 'text-[#191c1d]'}`}>
                            ${item.price.toFixed(2)}
                          </span>

                          {isSoldOut ? (
                            <span className="text-[9px] font-bold text-gray-400 bg-[#f2f4f5] px-1.5 py-0.5 rounded-[4px]">
                              Sold
                            </span>
                          ) : itemQty > 0 ? (
                            <div
                              className="flex items-center space-x-1 bg-gray-50 border border-gray-200 rounded-full px-1 py-0.5"
                              onClick={e => e.stopPropagation()}
                            >
                              <button
                                onClick={() => updateQuantity(item.id, itemQty - 1)}
                                className="w-4 h-4 rounded-full bg-white flex items-center justify-center text-gray-700 font-bold text-[10px] shadow-2xs cursor-pointer"
                              >
                                -
                              </button>
                              <span className="text-[11px] font-bold text-gray-900 min-w-[10px] text-center">
                                {itemQty}
                              </span>
                              <button
                                onClick={() => updateQuantity(item.id, itemQty + 1)}
                                className="w-4 h-4 rounded-full bg-[#191c1d] flex items-center justify-center text-white font-bold text-[10px] shadow-2xs cursor-pointer"
                              >
                                +
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={e => handlePlusClick(e, item)}
                              className="w-[26px] h-[26px] rounded-full border-[1.5px] border-[#191c1d] bg-white text-[#191c1d] hover:bg-[#191c1d] hover:text-white flex items-center justify-center transition-colors cursor-pointer active:scale-90"
                              aria-label={hasCustomizations(item) ? `Customize ${item.name}` : `Add ${item.name} to cart`}
                              title={hasCustomizations(item) ? 'Customize Item' : 'Add to cart'}
                            >
                              <Plus className="w-3 h-3 stroke-[2.5]" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 2. Non-Popular Categories (HorizontalMenuItemCard matching Android & iOS) */}
            {nonPopularCategories.map(categoryName => {
              const items = categoriesMap[categoryName] || [];
              if (items.length === 0) return null;

              return (
                <div
                  key={categoryName}
                  ref={el => { sectionRefs.current[categoryName] = el; }}
                  className="mb-6"
                >
                  <h2 className="text-xl font-extrabold text-[#191c1d] tracking-tight mb-3 capitalize">
                    {categoryName}
                  </h2>

                  <div className="space-y-3">
                    {items.map(item => {
                      const isSoldOut = item.isActive === false;
                      const cartItem = cart.find(c => c.menuItem.id === item.id);
                      const itemQty = cartItem ? cartItem.quantity : 0;

                      return (
                        <div
                          key={item.id}
                          onClick={() => {
                            setSelectedMenuItemId(item.id);
                            setItemDetailOriginView('restaurant-full-menu');
                            setCurrentView('restaurant-detail');
                          }}
                          className="bg-white rounded-[20px] p-3 shadow-2xs border border-[#f0f2f5] flex items-center gap-3 cursor-pointer hover:shadow-xs transition-shadow"
                        >
                          {/* Left Thumbnail (76px x 76px) */}
                          <div className="relative w-[76px] h-[76px] rounded-[16px] overflow-hidden shrink-0 bg-[#f0f2f5]">
                            <ImageWithFallback
                              alt={item.name}
                              className="w-full h-full object-cover"
                              src={item.image}
                              fallbackType="food"
                              itemName={item.name}
                              category={item.category}
                            />
                            {isSoldOut && (
                              <div className="absolute inset-0 bg-black/55 flex items-center justify-center z-10 p-1">
                                <span className="text-[10px] font-black text-white leading-tight text-center tracking-wider">
                                  SOLD<br />OUT
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Middle: Title, Description, Cashback */}
                          <div className="flex-1 min-w-0 pr-1">
                            <h3 className={`font-bold text-[15px] leading-tight truncate ${isSoldOut ? 'text-gray-400' : 'text-[#191c1d]'}`}>
                              {item.name}
                            </h3>
                            <p className="text-xs text-[#8e9598] font-medium line-clamp-1 mt-1 leading-tight">
                              {item.description || 'Delicious dish'}
                            </p>

                            {/* Cashback Badge on item row */}
                            {(() => {
                              const cbText = getItemCashbackText(
                                item,
                                selectedRestaurant.storeOffers,
                                selectedRestaurant.storeOffer,
                                userCashbackPercent,
                                selectedRestaurant.id
                              );
                              if (!cbText) return null;

                              return (
                                <span className="inline-block mt-1.5 text-[9px] font-black text-emerald-800 bg-emerald-100/90 px-1.5 py-0.5 rounded-[4px] border border-emerald-200">
                                  {cbText}
                                </span>
                              );
                            })()}
                          </div>

                          {/* Right Column: Price at top, + Button at bottom (h-[76px], SpaceBetween) */}
                          <div className="flex flex-col justify-between items-end h-[76px] py-0.5 shrink-0">
                            <span className={`font-bold text-[15px] whitespace-nowrap ${isSoldOut ? 'text-gray-400' : 'text-[#191c1d]'}`}>
                              ${item.price.toFixed(2)}
                            </span>

                            {isSoldOut ? (
                              <span className="text-[10px] font-bold text-gray-400 bg-[#f2f4f5] px-2 py-0.5 rounded-[6px]">
                                Sold Out
                              </span>
                            ) : itemQty > 0 ? (
                              <div
                                className="flex items-center space-x-1 bg-gray-50 border border-gray-200 rounded-full px-1.5 py-0.5"
                                onClick={e => e.stopPropagation()}
                              >
                                <button
                                  onClick={() => updateQuantity(item.id, itemQty - 1)}
                                  className="w-5 h-5 rounded-full bg-white flex items-center justify-center text-gray-700 font-bold text-xs shadow-2xs cursor-pointer"
                                >
                                  -
                                </button>
                                <span className="text-xs font-bold text-gray-900 min-w-[12px] text-center">
                                  {itemQty}
                                </span>
                                <button
                                  onClick={() => updateQuantity(item.id, itemQty + 1)}
                                  className="w-5 h-5 rounded-full bg-[#191c1d] flex items-center justify-center text-white font-bold text-xs shadow-2xs cursor-pointer"
                                >
                                  +
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={e => handlePlusClick(e, item)}
                                className="w-8 h-8 rounded-full border-[1.5px] border-[#191c1d] bg-white text-[#191c1d] hover:bg-[#191c1d] hover:text-white flex items-center justify-center transition-colors cursor-pointer active:scale-90 shadow-2xs"
                                aria-label={hasCustomizations(item) ? `Customize ${item.name}` : `Add ${item.name} to cart`}
                                title={hasCustomizations(item) ? 'Customize Item' : 'Add to cart'}
                              >
                                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </>
        )}
      </div>

      {/* Floating Sticky Cart Bar (Matching Android FloatingCartBar & iOS BusinessMenuView) */}
      {displayCartCount > 0 && (
        <div className="fixed bottom-20 left-0 right-0 z-40 px-4 max-w-[400px] mx-auto pointer-events-none">
          <div
            onClick={() => openCartForRestaurant(selectedRestaurant.id)}
            className="pointer-events-auto bg-[#0e373b] text-white rounded-full px-4 py-2.5 shadow-xl flex items-center justify-between cursor-pointer hover:bg-[#144b50] transition-all transform active:scale-98"
          >
            <div className="flex items-center space-x-3">
              <div className="relative">
                <div className="w-9 h-9 rounded-full bg-white/15 flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5 text-emerald-400" />
                </div>
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-black rounded-full w-4 h-4 flex items-center justify-center shadow-xs">
                  {displayCartCount}
                </span>
              </div>
              <div className="flex flex-col">
                <span className="text-xs font-bold leading-tight">View Cart</span>
                <span className="text-[10px] text-gray-300 leading-tight">
                  {displayCartCount} {displayCartCount === 1 ? 'item' : 'items'}
                </span>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <span className="font-extrabold text-sm">${displayCartCost.toFixed(2)}</span>
              <ChevronRight className="w-4 h-4 text-emerald-400" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
