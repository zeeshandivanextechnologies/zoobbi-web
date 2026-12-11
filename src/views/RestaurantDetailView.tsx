import React, { useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { ArrowLeft, Heart, Share2, Star } from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { StoreOfferRibbonSlider } from '../components/StoreOfferRibbon';
import { ReviewsSection } from '../components/ReviewsSection';
import { getUnifiedStoreOffers, getItemCashbackText } from '../utils/cashbackUtils';

export const RestaurantDetailView: React.FC = () => {
  const {
    selectedRestaurant,
    selectedMenuItem,
    setCurrentView,
    itemDetailOriginView,
    showToast,
    favoriteItemIds,
    toggleFavoriteItem,
    addToCart,
    navigateToDineInQR,
    userCashbackPercent,
  } = useApp();

  if (!selectedRestaurant) {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center text-gray-500 text-sm font-semibold">
        Loading restaurant details...
      </div>
    );
  }

  const activeItem = selectedMenuItem || selectedRestaurant.items[0];

  const [quantity, setQuantity] = useState<number>(1);
  const [specialInstructions, setSpecialInstructions] = useState<string>('');

  const [selectedToppingNames, setSelectedToppingNames] = useState<Set<string>>(new Set());
  const [optionCounts, setOptionCounts] = useState<Record<string, number>>({});

  const toppings = useMemo(() => activeItem.toppings || [], [activeItem]);
  const variants = useMemo(() => activeItem.variants || [], [activeItem]);
  const customizations = useMemo(() => activeItem.customizations || [], [activeItem]);

  const extrasSum = useMemo(() => {
    let sum = 0;
    toppings.forEach(t => {
      if (selectedToppingNames.has(t.name)) sum += t.price;
    });
    customizations.forEach(group => {
      group.options?.forEach(opt => {
        if (selectedToppingNames.has(opt.name || '')) {
          const qty = optionCounts[opt.name || ''] || 1;
          sum += parseFloat(String(opt.price || 0)) * qty;
        }
      });
    });
    variants.forEach(v => {
      if (selectedToppingNames.has(v.name || '')) {
        sum += parseFloat(String(v.price || 0));
      }
    });
    return sum;
  }, [selectedToppingNames, optionCounts, toppings, customizations, variants]);

  const totalPrice = (activeItem.price + extrasSum) * quantity;

  const getComboItemImage = (itemName: string) => {
    const found = selectedRestaurant?.items.find(i => i.name.toLowerCase() === itemName.toLowerCase());
    return found?.image || null;
  };

  const toggleTopping = (name: string) => {
    setSelectedToppingNames(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: selectedRestaurant.name,
        text: `Check out ${selectedRestaurant.name} on Food Discovery App!`,
        url: window.location.href,
      }).catch(() => {});
    } else {
      showToast('Link copied to clipboard!');
    }
  };

  const handleAddToCart = () => {
    if (customizations && customizations.length > 0) {
      for (const group of customizations) {
        const groupOptionNames = group.options?.map(o => o.name || '').filter(Boolean) || [];
        const selectedCount = groupOptionNames.reduce((acc, name) => {
          return acc + (optionCounts[name] ?? (selectedToppingNames.has(name) ? 1 : 0));
        }, 0);
        const minSel = Math.max(group.required ? 1 : 0, group.minSelection ?? 0);
        const rawMax = group.maxSelection;
        const maxSel = (rawMax != null && rawMax > 0) ? rawMax : null;

        if (selectedCount < minSel) {
          const msg = minSel === 1
            ? `Please make a selection for ${group.groupName || group.name || 'this section'}.`
            : `Please select at least ${minSel} option(s) for ${group.groupName || group.name || 'this section'}.`;
          showToast(msg);
          return;
        }
        if (maxSel != null && selectedCount > maxSel) {
          showToast(`Please select at most ${maxSel} option(s) for ${group.groupName || group.name || 'this section'}.`);
          return;
        }
      }
    }

    if (variants && variants.length > 0) {
      const allVariantNames = variants.map(v => v.name || '').filter(Boolean);
      const selectedVariantCount = allVariantNames.filter(n => selectedToppingNames.has(n)).length;
      if (selectedVariantCount === 0) {
        showToast('Please select a size / variant.');
        return;
      }
    }

    const formattedOpts: string[] = [];
    if (customizations && customizations.length > 0) {
      customizations.forEach(grp => {
        const gName = (grp.groupName || grp.name || '').trim();
        grp.options?.forEach(opt => {
          const optName = opt.name || '';
          if (optName && selectedToppingNames.has(optName)) {
            const qty = optionCounts[optName] || 1;
            const qtyStr = qty > 1 ? ` (x${qty})` : '';
            if (gName) {
              formattedOpts.push(`${gName}: ${optName}${qtyStr}`);
            } else {
              formattedOpts.push(`${optName}${qtyStr}`);
            }
          }
        });
      });
    }

    variants.forEach(v => {
      if (v.name && selectedToppingNames.has(v.name)) {
        formattedOpts.push(`Size: ${v.name}`);
      }
    });

    toppings.forEach(t => {
      if (t.name && selectedToppingNames.has(t.name)) {
        formattedOpts.push(t.name);
      }
    });

    const selectedOptionsStr = formattedOpts.join(' | ');

    addToCart(
      activeItem,
      selectedRestaurant.id,
      selectedRestaurant.name,
      quantity,
      selectedOptionsStr,
      specialInstructions || undefined,
      activeItem.price + extrasSum
    );
    const returnView = itemDetailOriginView || (selectedRestaurant ? 'restaurant-profile' : 'home');
    setCurrentView(returnView);
    if (typeof window !== 'undefined' && window.history.state?.zoobbiView === 'restaurant-detail') {
      window.history.back();
    }
  };

  // Push history state so browser/device back navigation also returns to previous view
  React.useEffect(() => {
    if (typeof window === 'undefined') return;

    window.history.pushState({ zoobbiView: 'restaurant-detail' }, '');

    const handlePopState = () => {
      const returnView = itemDetailOriginView || (selectedRestaurant ? 'restaurant-profile' : 'home');
      setCurrentView(returnView);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [itemDetailOriginView, selectedRestaurant, setCurrentView]);

  const handleBack = () => {
    const returnView = itemDetailOriginView || (selectedRestaurant ? 'restaurant-profile' : 'home');
    setCurrentView(returnView);
    if (typeof window !== 'undefined' && window.history.state?.zoobbiView === 'restaurant-detail') {
      window.history.back();
    }
  };

  const isFavorite = favoriteItemIds.includes(activeItem.id);

  return (
    <div className="min-h-screen bg-[#f8fafb] pb-28 text-gray-800">
      {/* Top Banner Image with Action Icons */}
      <div className="relative h-64 bg-gray-100">
        <ImageWithFallback
          src={activeItem.image || selectedRestaurant.heroImage}
          alt={activeItem.name}
          className="w-full h-full object-cover"
          fallbackType="food"
          itemName={activeItem.name}
        />
        {activeItem.isActive === false && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center z-5">
            <span className="bg-black/50 text-white text-base font-black tracking-widest px-5 py-2 rounded-xl backdrop-blur-xs border border-white/20">
              SOLD OUT
            </span>
          </div>
        )}

        {/* Back and Favorite Floating Buttons */}
        <div className="absolute top-4 left-4 right-4 flex justify-between items-center z-10">
          <button
            onClick={handleBack}
            className="w-10 h-10 rounded-full bg-white/90 backdrop-blur-md shadow-md flex items-center justify-center text-gray-700 hover:bg-white active:scale-95 transition-all cursor-pointer"
            aria-label="Go back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex gap-2">
            <button
              onClick={handleShare}
              className="w-10 h-10 rounded-full bg-white/90 backdrop-blur-md shadow-md flex items-center justify-center text-gray-700 hover:bg-white active:scale-95 transition-all cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => toggleFavoriteItem(activeItem.id)}
              className="w-10 h-10 rounded-full bg-white/90 backdrop-blur-md shadow-md flex items-center justify-center active:scale-95 transition-all cursor-pointer"
            >
              <Heart
                className={`w-5 h-5 ${
                  isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-700'
                }`}
              />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="relative -mt-6 bg-[#f8fafb] rounded-t-3xl px-5 pt-6 space-y-6">
        {/* Title, Rating & Base Price */}
        <div>
          <div className="flex justify-between items-start">
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className={`text-2xl font-extrabold leading-tight ${activeItem.isActive === false ? 'text-gray-400' : 'text-[#002124]'}`}>
                  {activeItem.name}
                </h1>
                {activeItem.isActive === false && (
                  <span className="bg-red-50 text-red-600 border border-red-200 text-[10px] font-black px-2 py-0.5 rounded-md uppercase">
                    Sold Out
                  </span>
                )}
              </div>
            </div>
            <span className={`text-2xl font-black ${activeItem.isActive === false ? 'text-gray-400' : 'text-[#002124]'}`}>
              ${activeItem.price.toFixed(2)}
            </span>
          </div>

          {/* Rating & Cashback Badges */}
          <div className="flex items-center gap-2 flex-wrap mt-2">
            {selectedRestaurant.reviewCount !== undefined && selectedRestaurant.reviewCount > 0 ? (
              <div className="flex items-center gap-1.5">
                <Star className="w-4 h-4 fill-[#049C54] text-[#049C54]" />
                <span className="text-sm font-bold text-gray-900">
                  {selectedRestaurant.rating ? selectedRestaurant.rating.toFixed(1) : '5.0'}
                </span>
                <span className="text-xs text-gray-400 font-medium">
                  ({selectedRestaurant.reviewCount} reviews)
                </span>
              </div>
            ) : null}

            {(() => {
              const cbText = getItemCashbackText(
                activeItem,
                selectedRestaurant.storeOffers,
                selectedRestaurant.storeOffer,
                userCashbackPercent,
                selectedRestaurant.id
              );
              if (!cbText) return null;

              return (
                <span className="text-xs font-black text-emerald-800 bg-emerald-100/90 px-2.5 py-1 rounded-lg border border-emerald-200">
                  💰 {cbText}
                </span>
              );
            })()}
          </div>

          {/* Item Description */}
          {activeItem.description && (
            <p className="text-xs text-gray-500 mt-3 leading-relaxed">
              {activeItem.description}
            </p>
          )}
        </div>

        {/* Store Offers Banner / Multi-offer Horizontal Slider */}
        {(() => {
          const uniqueOffers = getUnifiedStoreOffers(
            selectedRestaurant.storeOffers,
            selectedRestaurant.storeOffer,
            userCashbackPercent,
            selectedRestaurant.id
          );

          if (uniqueOffers.length === 0) return null;

          return (
            <div className="my-3">
              <StoreOfferRibbonSlider
                offers={uniqueOffers}
                restaurant={selectedRestaurant}
                onRedeemClick={(claim) => {
                  const offer = uniqueOffers.find(o => (o._id || o.id || o.offerId) === claim.offerId) || uniqueOffers[0];
                  navigateToDineInQR(claim, selectedRestaurant, offer);
                }}
              />
            </div>
          );
        })()}

        {/* Dietary / Feature Tags */}
        <div className="flex flex-wrap gap-2">
          <span className="px-3.5 py-1.5 rounded-full bg-[#f2f4f5] text-gray-700 text-xs font-semibold">
            Take Out
          </span>
          <span className="px-3.5 py-1.5 rounded-full bg-[#f2f4f5] text-gray-700 text-xs font-semibold">
            Dine-in
          </span>
        </div>

        {/* Included Items in Combo */}
        {activeItem.itemType === 'combo' && activeItem.comboContents && activeItem.comboContents.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-extrabold text-gray-900">Included Items in Combo</h3>
              <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-full uppercase tracking-wider">
                {activeItem.comboContents.length} Items
              </span>
            </div>
            
            <div className="space-y-3">
              {activeItem.comboContents.map((slot, idx) => (
                <div key={idx} className="bg-white rounded-2xl p-4 border border-gray-100 shadow-2xs flex items-center justify-between">
                  <div className="flex items-center space-x-3.5 min-w-0 pr-2">
                    {getComboItemImage(slot.itemName) ? (
                      <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 border border-gray-100">
                        <ImageWithFallback
                          src={getComboItemImage(slot.itemName)}
                          alt={slot.itemName}
                          className="w-full h-full object-cover"
                          fallbackType="food"
                          itemName={slot.itemName}
                        />
                      </div>
                    ) : (
                      <div className="w-12 h-12 rounded-xl overflow-hidden shrink-0 bg-[#f3e5f5] text-[#9c27b0] font-black text-sm flex items-center justify-center">
                        {slot.quantity || 1}x
                      </div>
                    )}
                    <div className="min-w-0">
                      <h4 className="font-extrabold text-sm text-gray-900 truncate">
                        {slot.itemName || slot.slotLabel}
                      </h4>
                      <p className="text-[11px] text-gray-400 font-bold mt-0.5">
                        {slot.slotLabel || 'Combo item'}
                      </p>
                    </div>
                  </div>
                  
                  <span className="px-2.5 py-1 rounded-full bg-[#f3e5f5] text-[#9c27b0] text-[10px] font-black uppercase shrink-0">
                    {slot.quantity || 1}x included
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Variants / Sizes Section */}
        {variants.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <div>
                <h3 className="text-sm font-extrabold text-gray-900">Sizes / Variants</h3>
                <p className="text-[11px] text-gray-500 font-medium mt-0.5">Choose 1</p>
              </div>
              <span className="text-[11px] font-bold text-gray-600 bg-[#e6e8e9] px-2.5 py-0.5 rounded-full">
                REQUIRED
              </span>
            </div>
            <div className="space-y-2">
              {variants.map((variant, idx) => {
                const isSelected = selectedToppingNames.has(variant.name || '');
                const priceText = variant.price ? `+$${parseFloat(String(variant.price)).toFixed(2)}` : '';
                return (
                  <button
                    key={idx}
                    onClick={() => {
                      if (!isSelected) {
                        variants.forEach(v => {
                          if (selectedToppingNames.has(v.name || '')) toggleTopping(v.name || '');
                        });
                        toggleTopping(variant.name || '');
                      }
                    }}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#c2eaee] border-[#0e373b]'
                        : 'bg-white border-[#c0c8c9] hover:border-gray-400'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                        isSelected ? 'border-[#0e373b]' : 'border-gray-400'
                      }`}>
                        {isSelected && <div className="w-2 h-2 rounded-full bg-[#0e373b]" />}
                      </div>
                      <span className={`text-sm font-semibold ${isSelected ? 'text-[#002124]' : 'text-gray-700'}`}>
                        {variant.name}
                      </span>
                    </div>
                    {priceText && (
                      <span className={`text-sm font-bold ${isSelected ? 'text-[#0e373b]' : 'text-gray-500'}`}>
                        {priceText}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Customizations Section */}
        {customizations.length > 0 && (
          <div className="mb-6 space-y-5">
            {customizations.map((group, gIdx) => {
              const groupOptionNames = group.options?.map(o => o.name || '').filter(Boolean) || [];
              const selectedCountInGroup = groupOptionNames.reduce((acc, name) => {
                return acc + (optionCounts[name] ?? (selectedToppingNames.has(name) ? 1 : 0));
              }, 0);
              const minSel = Math.max(group.required ? 1 : 0, group.minSelection ?? 0);
              const rawMaxSel = group.maxSelection;
              const maxSel = (rawMaxSel != null && rawMaxSel > 0) ? rawMaxSel : null;

              const rawSelType = (group.selectionType || '').toLowerCase();
              const rawDisplayStyle = ((group as any).displayStyle || '').toLowerCase();

              const isExplicitlySingle = rawSelType.includes('pick_one') || rawSelType === 'single' || rawSelType.includes('pick one');
              const isExplicitlyMultiple = rawSelType.includes('multiple') || rawSelType.includes('quantity');

              const style = (() => {
                if (rawDisplayStyle.includes('radio')) return 'radio';
                if (rawDisplayStyle.includes('checkbox')) return 'checkbox';
                if (rawDisplayStyle.includes('dropdown')) return 'dropdown';
                if (rawDisplayStyle.includes('pills')) return 'pills';
                if (rawDisplayStyle.includes('stepper') || rawSelType === 'quantity') return 'stepper';
                if (isExplicitlySingle) return 'radio';
                return 'checkbox';
              })();

              const isSingleChoice = (() => {
                if (style === 'radio') return true;
                if (style === 'checkbox' || style === 'stepper') return false;
                if (isExplicitlySingle) return true;
                if (isExplicitlyMultiple) return false;
                if (maxSel === 1) return true;
                return false;
              })();

              const limitText = (() => {
                if (isSingleChoice) {
                  return minSel > 0 ? 'Choose 1' : 'Choose up to 1 (optional)';
                } else {
                  if (minSel > 0 && maxSel != null) {
                    return minSel === maxSel ? `Choose exactly ${minSel}` : `Choose ${minSel} to ${maxSel}`;
                  } else if (minSel > 0) {
                    return `Choose at least ${minSel}`;
                  } else if (maxSel != null) {
                    return `Choose up to ${maxSel}`;
                  }
                  return '';
                }
              })();

              return (
                <div key={gIdx}>
                  <div className="flex items-center justify-between mb-3">
                    <div>
                      <h3 className="text-sm font-extrabold text-gray-900">{group.groupName || group.name || 'Customization'}</h3>
                      {limitText && (
                        <p className="text-[11px] text-gray-500 font-medium mt-0.5">
                          {limitText}
                        </p>
                      )}
                    </div>
                    <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                      (group.required === true || minSel > 0)
                        ? 'text-gray-600 bg-[#e6e8e9]'
                        : 'text-gray-400 bg-[#f2f4f5]'
                    }`}>
                      {(group.required === true || minSel > 0) ? 'REQUIRED' : 'OPTIONAL'}
                    </span>
                  </div>

                  <div className={style === 'pills' ? "flex flex-wrap gap-2" : "space-y-2"}>
                    {group.options?.map((opt, oIdx) => {
                      const optName = opt.name || '';
                      const isSelected = selectedToppingNames.has(optName);
                      const currentCount = optionCounts[optName] || (isSelected ? 1 : 0);
                      const priceVal = parseFloat(String(opt.price || 0));
                      const priceText = priceVal > 0 ? `+$${priceVal.toFixed(2)}` : '';

                      const toggleOpt = () => {
                        if (isSelected) {
                          if (isSingleChoice) {
                            if (minSel === 0) {
                              setSelectedToppingNames(prev => {
                                const next = new Set(prev);
                                next.delete(optName);
                                return next;
                              });
                            }
                          } else {
                            setSelectedToppingNames(prev => {
                              const next = new Set(prev);
                              next.delete(optName);
                              return next;
                            });
                            setOptionCounts(prev => {
                              const next = { ...prev };
                              delete next[optName];
                              return next;
                            });
                          }
                        } else {
                          if (isSingleChoice || maxSel === 1 || style === 'dropdown') {
                            setSelectedToppingNames(prev => {
                              const next = new Set(prev);
                              groupOptionNames.forEach(n => next.delete(n));
                              next.add(optName);
                              return next;
                            });
                          } else if (maxSel != null && selectedCountInGroup >= maxSel) {
                            showToast(`Please select at most ${maxSel} option(s) for ${group.groupName || group.name || 'this section'}`);
                          } else {
                            setSelectedToppingNames(prev => {
                              const next = new Set(prev);
                              next.add(optName);
                              return next;
                            });
                          }
                        }
                      };

                      const updateStepper = (delta: number) => {
                        const newCount = Math.max(0, currentCount + delta);
                        const newTotal = selectedCountInGroup + delta;
                        if (delta > 0 && maxSel != null && newTotal > maxSel) {
                          showToast(`Please select at most ${maxSel} option(s) for ${group.groupName || group.name || 'this section'}`);
                          return;
                        }
                        if (newCount === 0) {
                          setSelectedToppingNames(prev => {
                            const next = new Set(prev);
                            next.delete(optName);
                            return next;
                          });
                          setOptionCounts(prev => {
                            const next = { ...prev };
                            delete next[optName];
                            return next;
                          });
                        } else {
                          setSelectedToppingNames(prev => {
                            const next = new Set(prev);
                            next.add(optName);
                            return next;
                          });
                          setOptionCounts(prev => ({
                            ...prev,
                            [optName]: newCount
                          }));
                        }
                      };

                      if (style === 'pills') {
                        return (
                          <button
                            key={oIdx}
                            onClick={toggleOpt}
                            className={`px-4 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                              isSelected
                                ? 'bg-[#0e373b] text-white'
                                : 'bg-[#f2f4f5] text-[#0e373b] hover:bg-[#e2e8e6]'
                            }`}
                          >
                            {optName}{priceText && <span className="ml-1 opacity-80">{priceText}</span>}
                          </button>
                        );
                      }

                      if (style === 'stepper') {
                        return (
                          <div
                            key={oIdx}
                            className={`flex items-center justify-between px-4 py-3 rounded-2xl border transition-all ${
                              isSelected ? 'border-[#0e373b] bg-[#c2eaee]/30' : 'border-[#c0c8c9] bg-white'
                            }`}
                          >
                            <div>
                              <p className={`text-sm font-semibold ${isSelected ? 'text-[#002124]' : 'text-gray-700'}`}>{optName}</p>
                              {priceText && <p className="text-xs font-bold text-[#0e373b]">{priceText}</p>}
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => updateStepper(-1)}
                                className="w-7 h-7 flex items-center justify-center rounded-full bg-[#f2f4f5] text-gray-600 hover:text-red-500 cursor-pointer font-bold"
                              >
                                -
                              </button>
                              <span className="text-sm font-bold w-4 text-center">{currentCount}</span>
                              <button
                                type="button"
                                onClick={() => updateStepper(1)}
                                className="w-7 h-7 flex items-center justify-center rounded-full bg-[#0e373b] text-white cursor-pointer font-bold"
                              >
                                +
                              </button>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <button
                          key={oIdx}
                          onClick={toggleOpt}
                          className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl border transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-[#c2eaee] border-[#0e373b]'
                              : 'bg-white border-[#c0c8c9] hover:border-gray-400'
                          }`}
                        >
                          <div className="flex items-center gap-2.5">
                            {isSingleChoice ? (
                              <div className={`w-4 h-4 rounded-full border-2 flex items-center justify-center ${
                                isSelected ? 'border-[#0e373b]' : 'border-gray-400'
                              }`}>
                                {isSelected && <div className="w-2 h-2 rounded-full bg-[#0e373b]" />}
                              </div>
                            ) : (
                              <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                                isSelected ? 'border-[#0e373b] bg-[#0e373b]' : 'border-gray-400'
                              }`}>
                                {isSelected && (
                                  <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                                  </svg>
                                )}
                              </div>
                            )}
                            <span className={`text-sm font-semibold ${isSelected ? 'text-[#002124]' : 'text-gray-700'}`}>
                              {optName}
                            </span>
                          </div>
                          {priceText && (
                            <span className={`text-sm font-bold ${isSelected ? 'text-[#0e373b]' : 'text-gray-500'}`}>
                              {priceText}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Extra Toppings Section */}
        {toppings.length > 0 && (
          <div className="mb-6">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-extrabold text-gray-900">Extra Toppings</h3>
              <span className="text-[11px] font-bold text-gray-500 bg-[#e6e8e9] px-2 py-0.5 rounded-md">OPTIONAL</span>
            </div>
            <div className="space-y-2">
              {toppings.map((topping, idx) => {
                const isSelected = selectedToppingNames.has(topping.name || '');
                const priceText = topping.price > 0 ? `+$${topping.price.toFixed(2)}` : '';
                return (
                  <button
                    key={idx}
                    onClick={() => toggleTopping(topping.name || '')}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-2xl border transition-all ${
                      isSelected
                        ? 'bg-[#c2eaee] border-[#0e373b]'
                        : 'bg-white border-[#c0c8c9]'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className={`w-4 h-4 rounded border-2 flex items-center justify-center ${
                        isSelected ? 'border-[#0e373b] bg-[#0e373b]' : 'border-gray-400'
                      }`}>
                        {isSelected && <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>}
                      </div>
                      <span className={`text-sm font-semibold ${isSelected ? 'text-[#002124]' : 'text-gray-700'}`}>
                        {topping.name}
                      </span>
                    </div>
                    {priceText && (
                      <span className={`text-sm font-bold ${isSelected ? 'text-[#0e373b]' : 'text-gray-500'}`}>
                        {priceText}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Special Instructions Section */}
        <div className="mb-6">
          <h3 className="text-sm font-extrabold text-gray-900 mb-2.5">
            Special Instructions
          </h3>
          <textarea
            value={specialInstructions}
            onChange={(e) => setSpecialInstructions(e.target.value)}
            placeholder="e.g. Please make it extra creamy or allergic to walnuts..."
            className="w-full bg-[#f4f6f8] text-xs p-4 rounded-2xl border-none outline-none text-gray-800 placeholder:text-gray-400 focus:ring-2 focus:ring-[#0e373b]/20 min-h-[96px] resize-none"
          />
        </div>

        {/* Customer Reviews Section */}
        <ReviewsSection
          businessId={selectedRestaurant.id}
          businessName={selectedRestaurant.name}
          title="Customer Reviews"
        />
      </div>

      {/* Pinned bottom action bar */}
      <div className="fixed bottom-[74px] left-1/2 -translate-x-1/2 w-full max-w-[400px] bg-white border-t border-gray-100 px-5 py-3.5 z-20 shadow-[0_-4px_25px_rgba(0,0,0,0.06)]">
        <div className="flex items-center gap-3">
          {activeItem.isActive === false ? (
            <button
              type="button"
              disabled
              className="w-full bg-gray-400 text-white font-extrabold text-sm py-3.5 rounded-2xl cursor-not-allowed flex items-center justify-between px-5 shadow-xs"
            >
              <span>Item Sold Out</span>
              <span className="font-black">${totalPrice.toFixed(2)}</span>
            </button>
          ) : (
            <>
              <div className="flex items-center gap-2 bg-[#f2f4f5] rounded-full px-2 py-1 shrink-0">
                <button
                  type="button"
                  onClick={() => setQuantity(q => Math.max(1, q - 1))}
                  className="w-8 h-8 flex items-center justify-center text-gray-600 font-extrabold hover:text-gray-900 cursor-pointer rounded-full"
                >
                  −
                </button>
                <span className="font-extrabold text-sm text-gray-900 min-w-[20px] text-center">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity(q => q + 1)}
                  className="w-8 h-8 flex items-center justify-center text-gray-600 font-extrabold hover:text-gray-900 cursor-pointer rounded-full"
                >
                  +
                </button>
              </div>

              <button
                type="button"
                onClick={handleAddToCart}
                className="flex-1 bg-[#0e373b] hover:bg-[#155e63] text-white font-extrabold text-sm py-3.5 rounded-2xl transition-all active:scale-98 shadow-md cursor-pointer flex items-center justify-between px-5"
              >
                <span>Add to Cart</span>
                <span className="font-black">${totalPrice.toFixed(2)}</span>
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
