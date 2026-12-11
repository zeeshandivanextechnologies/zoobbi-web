import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import {
  ArrowLeft, Heart, Share2, Star, MapPin, Phone, Navigation,
  Copy, ShoppingCart, Utensils, Accessibility, ChevronRight, Plus
} from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { hasCustomizations } from '../utils/menuUtils';
import { StoreOfferRibbonSlider } from '../components/StoreOfferRibbon';
import { ReviewsSection } from '../components/ReviewsSection';
import { getUnifiedStoreOffers, getItemCashbackText, isLtoOffer } from '../utils/cashbackUtils';

export const RestaurantProfileMenuView: React.FC = () => {
  const {
    selectedRestaurant,
    setCurrentView,
    setSelectedMenuItemId,
    setItemDetailOriginView,
    toggleFollowRestaurant,
    favoriteBusinessIds,
    toggleFavoriteBusiness,
    showToast,
    addToCart,
    cart,
    updateQuantity,
    navigateToDineInQR,
    userCashbackPercent,
  } = useApp();

  if (!selectedRestaurant) {
    return (
      <div className="min-h-screen bg-[#f8fafb] flex items-center justify-center text-gray-500 text-sm font-semibold">
        Loading restaurant details...
      </div>
    );
  }

  const [selectedAmbianceImage, setSelectedAmbianceImage] = useState<string | null>(null);

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(selectedRestaurant.address);
    showToast('Address copied to clipboard!');
  };

  const handleShare = () => {
    const shareUrl = `https://zoobbi.com/share?type=business&id=${selectedRestaurant.id}`;
    if (navigator.share) {
      navigator.share({
        title: selectedRestaurant.name,
        text: `Check out ${selectedRestaurant.name} on Zoobbi!`,
        url: shareUrl,
      }).catch(() => {});
    } else {
      if (navigator.clipboard) {
        navigator.clipboard.writeText(shareUrl);
      }
      showToast('Link copied to clipboard!');
    }
  };

  const items = (selectedRestaurant.items || []).filter(i => !isLtoOffer(i));
  const popular = items.filter(i => i.isPopular || i.isBestSeller);
  const popularCategory = popular.length > 0 ? 'Most Popular' : null;

  const categoryOrder: string[] = [];
  if (popularCategory) categoryOrder.push(popularCategory);
  items.forEach(item => {
    const cat = item.category || 'Other';
    if (!categoryOrder.includes(cat)) categoryOrder.push(cat);
  });

  return (
    <div className="min-h-screen bg-[#f8fafb] pb-32 animate-fade-in text-gray-800">
      {/* Hero Header Image Area */}
      <div className="relative w-full h-[160px] overflow-hidden">
        <ImageWithFallback
          alt={selectedRestaurant.name}
          className="w-full h-[160px] object-cover"
          src={selectedRestaurant.heroImage}
          fallbackType="hero"
        />

        {/* Top Action Buttons */}
        <div className="absolute top-4 left-4 z-10">
          <button
            onClick={() => setCurrentView('home')}
            aria-label="Go Back"
            className="w-10 h-10 bg-white/95 backdrop-blur-md rounded-full flex items-center justify-center text-gray-800 hover:text-[#0e373b] shadow-md transition-colors active:scale-95 cursor-pointer"
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
          </button>
        </div>

        <div className="absolute top-4 right-4 z-10 flex space-x-2">
          <button
            onClick={() => {
              toggleFavoriteBusiness(selectedRestaurant.id);
            }}
            aria-label="Favorite Business"
            className="w-10 h-10 bg-white/95 backdrop-blur-md rounded-full flex items-center justify-center text-gray-800 hover:text-[#0e373b] shadow-md transition-colors active:scale-95 cursor-pointer"
          >
            <Heart className={`w-5 h-5 ${(favoriteBusinessIds.includes(selectedRestaurant.id) || selectedRestaurant.isFavorite) ? 'fill-red-500 text-red-500' : 'text-gray-800'}`} />
          </button>
          <button
            onClick={handleShare}
            aria-label="Share"
            className="w-10 h-10 bg-white/95 backdrop-blur-md rounded-full flex items-center justify-center text-gray-800 hover:text-[#0e373b] shadow-md transition-colors active:scale-95 cursor-pointer"
          >
            <Share2 className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Restaurant Details Section: Overlapping Glass Card */}
      <div className="px-5 pb-6 -mt-8 relative z-10">
        {/* Header Glass Card */}
        <div className="glass-card rounded-[24px] p-4 shadow-soft mb-6 border border-white/80 bg-white/98 backdrop-blur-md">
          <div className="flex items-start justify-between mb-3">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 rounded-full overflow-hidden border border-gray-100 shrink-0 bg-white flex items-center justify-center shadow-xs">
                <ImageWithFallback
                  alt={selectedRestaurant.name}
                  className="w-full h-full object-cover p-1"
                  src={selectedRestaurant.logo}
                  fallbackType="logo"
                />
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-gray-900 leading-tight mb-0.5 inline-block">
                  {selectedRestaurant.name}
                </h1>
                <button
                  onClick={() => toggleFollowRestaurant(selectedRestaurant.id)}
                  className="bg-[#0e373b]/10 text-[#0e373b] font-bold text-[10px] px-2.5 py-1 rounded-full ml-2 w-24 -mt-1 transition-colors hover:bg-[#0e373b]/20 shrink-0"
                >
                  {selectedRestaurant.isFollowing ? 'Following' : '+ Follow'}
                </button>
              </div>
            </div>
          </div>

          {/* Ratings & Metadata Bar */}
          <div className="flex items-center justify-between text-xs text-gray-700 bg-gray-50 rounded-xl p-2.5 mb-4 border border-gray-100">
            <div className="flex items-center space-x-2">
              <div className="flex items-center">
                <Star className="w-3.5 h-3.5 text-[#0e373b] fill-[#0e373b] mr-1" />
                <span className="font-bold">{selectedRestaurant.rating.toFixed(1)}</span>
                <span className="text-gray-400 ml-1">({selectedRestaurant.reviewCount || 23})</span>
              </div>
              <span className="text-gray-300">|</span>
              <span className="font-medium">{selectedRestaurant.distance}</span>
            </div>
            <div className="flex items-center">
              <span className={`font-bold mr-1 ${selectedRestaurant.status === 'Open' ? 'text-emerald-600' : 'text-[#e74c3c]'}`}>
                {selectedRestaurant.status || 'Open'}
              </span>
              <span className="text-gray-500 font-medium">{selectedRestaurant.closeTime || 'Until 10:00 PM'}</span>
            </div>
          </div>

          {/* Address */}
          <div className="flex items-start justify-between text-xs text-gray-600 mb-4">
            <div className="flex items-start space-x-2">
              <MapPin className="w-3.5 h-3.5 mt-0.5 text-[#0e373b]/60 shrink-0" />
              <p className="pr-4 font-medium leading-relaxed">
                {selectedRestaurant.address}
              </p>
            </div>
            <button
              onClick={handleCopyAddress}
              aria-label="Copy Address"
              className="text-gray-400 hover:text-[#0e373b] shrink-0 mt-0.5 transition-colors cursor-pointer"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>

          {/* Call & Direction Action Buttons */}
          <div className="flex space-x-2">
            <a
              href={`tel:${selectedRestaurant.phone}`}
              className="flex-1 flex items-center justify-center space-x-2 border border-gray-200 rounded-lg py-2 text-xs font-bold text-[#0e373b] hover:bg-gray-50 transition-colors"
            >
              <Phone className="w-3.5 h-3.5" />
              <span>Call</span>
            </a>
            <button
              onClick={() => showToast(`Navigating to ${selectedRestaurant.name}...`)}
              className="flex-1 flex items-center justify-center space-x-2 border border-gray-200 rounded-lg py-2 text-xs font-bold text-[#0e373b] hover:bg-gray-50 transition-colors cursor-pointer"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>Direction</span>
            </button>
          </div>
        </div>

        {/* Store Offers Banner Ribbon / Slider */}
        {(() => {
          const unifiedOffers = getUnifiedStoreOffers(
            selectedRestaurant.storeOffers,
            selectedRestaurant.storeOffer,
            userCashbackPercent,
            selectedRestaurant.id
          );
          if (unifiedOffers.length === 0) return null;

          return (
            <div className="mb-6">
              <StoreOfferRibbonSlider
                offers={unifiedOffers}
                restaurant={selectedRestaurant}
                onRedeemClick={(claim) => {
                  const offer = unifiedOffers.find(o => (o._id || o.id || o.offerId) === claim.offerId) || unifiedOffers[0];
                  navigateToDineInQR(claim, selectedRestaurant, offer);
                }}
              />
            </div>
          );
        })()}

        {/* Tags Pills Row (Take Out, Dine-In, Wheelchair Accessible) */}
        <div className="mb-5 px-1">
          <div className="flex flex-nowrap gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-[8px] border border-[#0e373b]/15 bg-[#0e373b]/5 text-[#0e373b] shrink-0">
              <ShoppingCart className="w-3 h-3" />
              <span className="text-[10.5px] font-bold tracking-tight">Take Out</span>
            </div>
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-[8px] border border-[#0e373b]/15 bg-[#0e373b]/5 text-[#0e373b] shrink-0">
              <Utensils className="w-3 h-3" />
              <span className="text-[10.5px] font-bold tracking-tight">Dine-In</span>
            </div>
            <div className="flex items-center space-x-1.5 px-2.5 py-1 rounded-[8px] border border-[#0e373b]/15 bg-[#0e373b]/5 text-[#0e373b] shrink-0">
              <Accessibility className="w-3 h-3" />
              <span className="text-[10.5px] font-bold tracking-tight">Wheelchair Accessible</span>
            </div>
          </div>
        </div>

        {/* Popular Items Section */}
        <div className="mb-10">
          <div className="flex justify-between items-end mb-4 px-1">
            <h3 className="text-xl font-extrabold text-gray-900 tracking-tight pr-4">
              Popular Items
            </h3>
            <button
              onClick={() => setCurrentView('restaurant-full-menu')}
              className="text-[#0e373b] text-xs font-bold flex items-center shrink-0 hover:underline cursor-pointer"
            >
              <span>View full menu</span>
              <ChevronRight className="w-3.5 h-3.5 ml-1" />
            </button>
          </div>

          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-3 pt-1 snap-x -mx-5 px-5">
            {items.map((item) => {
              const isSoldOut = item.isActive === false;
              const cartItem = cart.find((c) => c.menuItem.id === item.id);
              const itemQty = cartItem ? cartItem.quantity : 0;

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    setSelectedMenuItemId(item.id);
                    setItemDetailOriginView('restaurant-profile');
                    setCurrentView('restaurant-detail');
                  }}
                  className="min-w-[138px] w-[138px] bg-white rounded-[18px] shadow-2xs border border-gray-100 overflow-hidden flex flex-col hover:shadow-xs transition-shadow shrink-0 snap-start cursor-pointer"
                >
                  <div className="p-1.5 relative">
                    <ImageWithFallback
                      alt={item.name}
                      className="w-full h-[96px] object-cover rounded-[13px]"
                      src={item.image}
                      fallbackType="food"
                      itemName={item.name}
                      category={item.category}
                    />
                    {isSoldOut && (
                      <div className="absolute inset-1.5 bg-black/60 rounded-[13px] flex items-center justify-center z-10">
                        <span className="text-[9px] font-black text-white px-1.5 py-0.5 rounded bg-black/40 tracking-wider">
                          SOLD OUT
                        </span>
                      </div>
                    )}
                  </div>
                  <div className="p-2 pt-0.5 flex flex-col flex-grow">
                    <h4 className={`text-xs font-bold mb-0.5 line-clamp-1 hover:text-[#0e373b] ${isSoldOut ? 'text-gray-400' : 'text-gray-900'}`}>
                      {item.name}
                    </h4>
                    <p className="text-[10.5px] text-gray-400 font-medium mb-1 line-clamp-1">
                      {item.description || 'Fresh ingredients'}
                    </p>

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

                    <div className="mt-auto flex justify-between items-center">
                      <span className={`text-[#0e373b] font-extrabold text-[13px] whitespace-nowrap ${isSoldOut ? 'text-gray-400' : ''}`}>
                        ${item.price.toFixed(2)}
                      </span>

                      {isSoldOut ? (
                        <span className="text-[9px] font-bold text-gray-400 bg-gray-100 px-1.5 py-0.5 rounded-full">
                          Sold Out
                        </span>
                      ) : itemQty > 0 ? (
                        <div
                          className="flex items-center space-x-1.5 bg-gray-50 border border-gray-200 rounded-full px-1.5 py-0.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            onClick={() => updateQuantity(item.id, itemQty - 1)}
                            className="w-4 h-4 rounded-full bg-white flex items-center justify-center text-gray-600 hover:text-black font-bold text-xs shadow-2xs cursor-pointer"
                          >
                            -
                          </button>
                          <span className="text-xs font-bold text-gray-900 min-w-[12px] text-center">
                            {itemQty}
                          </span>
                          <button
                            onClick={() => updateQuantity(item.id, itemQty + 1)}
                            className="w-4 h-4 rounded-full bg-[#0e373b] flex items-center justify-center text-white font-bold text-xs shadow-2xs cursor-pointer"
                          >
                            +
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            if (hasCustomizations(item)) {
                              setSelectedMenuItemId(item.id);
                              setItemDetailOriginView('restaurant-profile');
                              setCurrentView('restaurant-detail');
                            } else {
                              addToCart(item, selectedRestaurant.id, selectedRestaurant.name, 1);
                            }
                          }}
                          className="w-7 h-7 rounded-full bg-gray-100 flex items-center justify-center text-gray-700 hover:bg-[#0e373b] hover:text-white transition-colors cursor-pointer"
                          title={hasCustomizations(item) ? 'Customize Item' : 'Add to cart'}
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
        </div>

        {/* Ambiance Section */}
        <div className="mb-10 px-2">
          <div className="flex justify-between items-end mb-6">
            <h3 className="text-2xl font-extrabold text-gray-900 tracking-tight">Ambiance</h3>
            <span className="text-[#0e373b] text-sm font-bold flex items-center shrink-0">
              Gallery <ChevronRight className="w-3.5 h-3.5 ml-1" />
            </span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2 cursor-pointer group" onClick={() => setSelectedAmbianceImage(selectedRestaurant.ambianceImages[0])}>
              <ImageWithFallback
                alt="Ambiance Hero"
                className="w-full h-48 rounded-3xl object-cover shadow-xs group-hover:opacity-95 transition-opacity"
                src={selectedRestaurant.ambianceImages[0]}
                fallbackType="hero"
              />
            </div>
            <div className="cursor-pointer group" onClick={() => setSelectedAmbianceImage(selectedRestaurant.ambianceImages[1])}>
              <ImageWithFallback
                alt="Ambiance 2"
                className="w-full h-28 rounded-2xl object-cover shadow-xs group-hover:scale-105 transition-transform"
                src={selectedRestaurant.ambianceImages[1]}
                fallbackType="hero"
              />
            </div>
            <div
              className="relative w-full h-28 rounded-2xl overflow-hidden shadow-xs cursor-pointer group"
              onClick={() => setSelectedAmbianceImage(selectedRestaurant.ambianceImages[2] || selectedRestaurant.ambianceImages[0])}
            >
              <ImageWithFallback
                alt="Ambiance 3"
                className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                src={selectedRestaurant.ambianceImages[2] || selectedRestaurant.ambianceImages[0]}
                fallbackType="hero"
              />
              <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                <span className="text-white font-bold text-sm">+{selectedRestaurant.ambianceImages.length > 2 ? selectedRestaurant.ambianceImages.length - 2 : 12} photos</span>
              </div>
            </div>
          </div>
        </div>

        {/* Reviews Section */}
        <ReviewsSection
          businessId={selectedRestaurant.id}
          businessName={selectedRestaurant.name}
          className="mb-6 px-2"
        />
      </div>

      {/* Ambiance Lightbox Modal */}
      {selectedAmbianceImage && (
        <div
          className="fixed inset-0 z-50 bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setSelectedAmbianceImage(null)}
        >
          <div className="relative max-w-lg w-full">
            <ImageWithFallback
              alt="Ambiance Full View"
              className="w-full h-auto max-h-[80vh] object-contain rounded-2xl"
              src={selectedAmbianceImage}
              fallbackType="hero"
            />
            <button
              onClick={() => setSelectedAmbianceImage(null)}
              className="absolute top-3 right-3 w-9 h-9 bg-black/60 text-white rounded-full flex items-center justify-center text-sm font-bold hover:bg-black/80 transition-colors"
            >
              ✕
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
