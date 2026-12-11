import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ArrowLeft, Heart, Star, MapPin, Tag } from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';
import { isLtoOffer } from '../utils/cashbackUtils';
import type { MenuItem } from '../types';

interface FavoritesViewProps {
  isExclusive?: boolean;
}

export const FavoritesView: React.FC<FavoritesViewProps> = ({ isExclusive = false }) => {
  const { 
    favoriteItemIds, 
    toggleFavoriteItem, 
    favoriteBusinessIds,
    toggleFavoriteBusiness,
    recentBusinessIds,
    clearRecentBusinesses,
    restaurants, 
    ltoDeals,
    navigateToLtoDetail,
    setCurrentView, 
    setSelectedMenuItemId, 
    setSelectedRestaurantId,
    showToast
  } = useApp();

  const [activeTab, setActiveTab] = useState<'recent' | 'liked' | 'businesses'>('liked');

  // 1. Liked LTO (Exclusive) Offers only
  const likedLtoOffers = ltoDeals.filter(deal => favoriteItemIds.includes(deal.id));

  // 2. Regular non-LTO menu items only (Strictly separate from LTO offers matching mobile user apps)
  const regularLikedItems: { item: MenuItem; restaurant: any }[] = [];
  restaurants.forEach(rest => {
    (rest.items || []).forEach(item => {
      if (!isLtoOffer(item) && favoriteItemIds.includes(item.id)) {
        if (!regularLikedItems.some(entry => entry.item.id === item.id)) {
          regularLikedItems.push({ item, restaurant: rest });
        }
      }
    });
  });

  // 3. Liked / Followed Businesses
  const likedBusinessesList = restaurants.filter(r => 
    favoriteBusinessIds.includes(r.id) || r.isFavorite || r.isFollowing
  );

  // 4. Recent Businesses ordered by recent visits
  const recentBusinessesList = recentBusinessIds
    .map(id => restaurants.find(r => r.id === id))
    .filter(Boolean) as typeof restaurants;
  const displayRecentBusinesses = recentBusinessesList.length > 0 ? recentBusinessesList : restaurants.slice(0, 5);

  const handleBack = () => {
    if (isExclusive) {
      setCurrentView('lto');
    } else {
      setCurrentView('home');
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafb] pb-28 animate-fade-in text-gray-800">
      {/* Sticky Top Header */}
      <div className="sticky top-0 z-20 bg-[#f8fafb]/95 backdrop-blur-md px-4 pt-4 pb-3 border-b border-gray-100/80 shadow-2xs">
        {/* Top Header Row matching mobile user app design */}
        <div className="flex items-center justify-between mb-3">
          <button 
            onClick={handleBack}
            className="w-10 h-10 rounded-full bg-[#ffebee] text-gray-800 hover:bg-[#ffcdd2] flex items-center justify-center transition-colors active:scale-95 cursor-pointer shrink-0"
            aria-label={isExclusive ? "Back to Limited Time Offers" : "Back to Home"}
          >
            <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
          </button>

          <h1 className="text-xl font-extrabold text-[#002124] tracking-tight">
            {isExclusive ? 'Favourite Offers' : 'History'}
          </h1>

          <div className="w-10" />
        </div>

        {/* Tab Switcher Pills: Only shown in standard History mode (!isExclusive) */}
        {!isExclusive && (
          <div className="flex space-x-2 overflow-x-auto no-scrollbar pb-0.5">
            <button
              onClick={() => setActiveTab('recent')}
              className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === 'recent'
                  ? 'bg-[#0e373b] text-white shadow-xs'
                  : 'bg-[#e8f0fe] text-gray-700 hover:bg-gray-200'
              }`}
            >
              Recent Business
            </button>

            <button
              onClick={() => setActiveTab('liked')}
              className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'liked'
                  ? 'bg-[#0e373b] text-white shadow-xs'
                  : 'bg-[#e8f0fe] text-gray-700 hover:bg-gray-200'
              }`}
            >
              <span>Liked Item</span>
              {regularLikedItems.length > 0 && (
                <span className={`text-[10px] font-black px-1.5 py-0.2 rounded-full ${
                  activeTab === 'liked' ? 'bg-white text-[#0e373b]' : 'bg-red-500 text-white'
                }`}>
                  {regularLikedItems.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('businesses')}
              className={`px-4 py-2 rounded-full text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                activeTab === 'businesses'
                  ? 'bg-[#0e373b] text-white shadow-xs'
                  : 'bg-[#e8f0fe] text-gray-700 hover:bg-gray-200'
              }`}
            >
              <span>Liked Business</span>
              {likedBusinessesList.length > 0 && (
                <span className={`text-[10px] font-black px-1.5 py-0.2 rounded-full ${
                  activeTab === 'businesses' ? 'bg-white text-[#0e373b]' : 'bg-red-500 text-white'
                }`}>
                  {likedBusinessesList.length}
                </span>
              )}
            </button>
          </div>
        )}
      </div>

      <div className="px-4 pt-4">
        {/* ========================================================================= */}
        {/* MODE 1: EXCLUSIVE / LTO FAVOURITES ONLY (Dedicated Favourite Offers View) */}
        {/* ========================================================================= */}
        {isExclusive ? (
          likedLtoOffers.length === 0 ? (
            <div className="bg-white rounded-3xl p-8 text-center border border-gray-100 shadow-soft max-w-sm mx-auto mt-6">
              <div className="w-16 h-16 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-3">
                <Heart className="w-8 h-8 fill-red-100 text-red-500" />
              </div>
              <h3 className="font-extrabold text-base text-gray-900 mb-1">
                No favourite offers yet
              </h3>
              <p className="text-xs text-gray-400 font-medium mb-4">
                Offers you mark as favourite from Limited Time Offers will appear here.
              </p>
              <button 
                onClick={() => setCurrentView('lto')}
                className="px-6 py-3 bg-[#0e373b] text-white text-xs font-bold rounded-full hover:bg-[#144b50] transition-colors cursor-pointer"
              >
                Explore Limited Time Offers
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {likedLtoOffers.map((offer) => {
                const isFavorite = favoriteItemIds.includes(offer.id);
                const isRedeemed = offer.status === 'Redeemed';

                return (
                  <button
                    key={offer.id}
                    type="button"
                    onClick={() => navigateToLtoDetail(offer)}
                    className="w-full text-left bg-white rounded-3xl overflow-hidden shadow-soft border border-gray-100 p-4 hover:border-[#0e373b]/30 transition-all active:scale-[0.99] cursor-pointer"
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
                          showToast(isFavorite ? `Removed "${offer.title}" from Favourite Offers` : `Added "${offer.title}" to Favourite Offers`);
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
                          {offer.noExpiry && (
                            <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                              No Expiry
                            </span>
                          )}
                        </div>
                        <div className="flex items-baseline gap-2 mt-2">
                          <span className="text-base font-black text-[#0e373b]">{offer.offerPrice}</span>
                          {offer.originalPrice && (
                            <span className="text-xs text-gray-400 line-through font-semibold">
                              {offer.originalPrice}
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="w-24 h-24 rounded-2xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100">
                        <ImageWithFallback
                          src={offer.imageUrl}
                          alt={offer.title}
                          className="w-full h-full object-cover"
                          fallbackType="food"
                        />
                      </div>
                    </div>

                    {/* Action footer */}
                    <div className="mt-3 pt-3 border-t border-gray-100 flex items-center justify-between">
                      <div className="text-[11px] text-gray-400 font-medium">
                        {offer.daysLeftCount > 0 ? (
                          <span className="text-amber-600 font-semibold">{offer.daysLeftCount} days left</span>
                        ) : offer.noExpiry ? (
                          <span className="text-emerald-600 font-semibold">Ongoing deal</span>
                        ) : (
                          <span>Tap to view details</span>
                        )}
                      </div>
                      <span className="text-xs font-bold text-[#0e373b] flex items-center gap-1">
                        View Offer →
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )
        ) : (
          /* ========================================================================= */
          /* MODE 2: HISTORY (Recent Business, Liked Item - regular only, Liked Business) */
          /* ========================================================================= */
          <>
            {activeTab === 'recent' ? (
              displayRecentBusinesses.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center border border-gray-100 shadow-soft max-w-sm mx-auto mt-6">
                  <h3 className="font-extrabold text-base text-gray-900 mb-1">
                    No Recent Businesses
                  </h3>
                  <p className="text-xs text-gray-400 font-medium mb-4">
                    Your recently viewed business partners will show up here.
                  </p>
                  <button 
                    onClick={() => setCurrentView('home')}
                    className="px-6 py-3 bg-[#0e373b] text-white text-xs font-bold rounded-full hover:bg-[#144b50] transition-colors cursor-pointer"
                  >
                    Explore Partners
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {recentBusinessIds.length > 0 && (
                    <div className="flex justify-end mb-1">
                      <button
                        onClick={clearRecentBusinesses}
                        className="text-xs font-bold text-red-500 hover:text-red-700 cursor-pointer"
                      >
                        Clear History
                      </button>
                    </div>
                  )}
                  {displayRecentBusinesses.map((rest) => (
                    <div
                      key={rest.id}
                      onClick={() => {
                        setSelectedRestaurantId(rest.id);
                        setCurrentView('restaurant-profile');
                      }}
                      className="bg-white rounded-2xl p-3 border border-gray-100 shadow-soft flex items-center justify-between cursor-pointer hover:shadow-md transition-all group"
                    >
                      <div className="flex items-center space-x-3 min-w-0 flex-1">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100 p-0.5">
                          <ImageWithFallback
                            alt={rest.name}
                            src={rest.logo}
                            fallbackType="logo"
                            className="w-full h-full object-cover rounded-lg"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="font-extrabold text-sm text-gray-900 group-hover:text-[#0e373b] transition-colors truncate">
                            {rest.name}
                          </h4>
                          <p className="text-[11px] text-gray-400 font-bold mt-0.5 leading-none">
                            {rest.cuisineType || 'Restaurant'} • {rest.distance}
                          </p>
                        </div>
                      </div>

                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavoriteBusiness(rest.id);
                        }}
                        className={`w-9 h-9 rounded-full flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer shrink-0 ${favoriteBusinessIds.includes(rest.id) || rest.isFavorite ? 'bg-[#ffebee] text-red-500' : 'bg-gray-50 text-gray-400'}`}
                        aria-label="Toggle Liked Business"
                      >
                        <Heart className={`w-4 h-4 ${favoriteBusinessIds.includes(rest.id) || rest.isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} />
                      </button>
                    </div>
                  ))}
                </div>
              )
            ) : activeTab === 'businesses' ? (
              likedBusinessesList.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center border border-gray-100 shadow-soft max-w-sm mx-auto mt-6">
                  <div className="w-16 h-16 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-3">
                    <Heart className="w-8 h-8 fill-red-100 text-red-500" />
                  </div>
                  <h3 className="font-extrabold text-base text-gray-900 mb-1">
                    No Liked Businesses
                  </h3>
                  <p className="text-xs text-gray-400 font-medium mb-4">
                    Follow or like businesses to easily discover their daily updates and deals.
                  </p>
                  <button 
                    onClick={() => setCurrentView('home')}
                    className="px-6 py-3 bg-[#0e373b] text-white text-xs font-bold rounded-full hover:bg-[#144b50] transition-colors cursor-pointer"
                  >
                    Browse Businesses
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {likedBusinessesList.map((rest) => (
                    <div
                      key={rest.id}
                      onClick={() => {
                        setSelectedRestaurantId(rest.id);
                        setCurrentView('restaurant-profile');
                      }}
                      className="bg-white rounded-2xl p-3 border border-gray-100 shadow-soft flex items-center justify-between cursor-pointer hover:shadow-md transition-all group"
                    >
                      <div className="flex items-center space-x-3 min-w-0 flex-1">
                        <div className="w-12 h-12 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100 p-0.5">
                          <ImageWithFallback
                            alt={rest.name}
                            src={rest.logo}
                            fallbackType="logo"
                            className="w-full h-full object-cover rounded-lg"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h4 className="font-extrabold text-sm text-gray-900 group-hover:text-[#0e373b] transition-colors truncate">
                            {rest.name}
                          </h4>
                          <p className="text-[11px] text-gray-400 font-bold mt-0.5 leading-none">
                            {rest.cuisineType || 'Restaurant'} • {rest.distance}
                          </p>
                        </div>
                      </div>

                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleFavoriteBusiness(rest.id);
                        }}
                        className={`w-9 h-9 rounded-full flex items-center justify-center transition-all hover:scale-105 active:scale-95 cursor-pointer shrink-0 ${favoriteBusinessIds.includes(rest.id) || rest.isFavorite ? 'bg-[#ffebee] text-red-500' : 'bg-gray-50 text-gray-400'}`}
                        aria-label="Toggle Liked Business"
                      >
                        <Heart className={`w-4 h-4 ${favoriteBusinessIds.includes(rest.id) || rest.isFavorite ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} />
                      </button>
                    </div>
                  ))}
                </div>
              )
            ) : (
              /* Liked Item (Regular non-LTO menu items only) */
              regularLikedItems.length === 0 ? (
                <div className="bg-white rounded-3xl p-8 text-center border border-gray-100 shadow-soft max-w-sm mx-auto mt-6">
                  <div className="w-16 h-16 rounded-full bg-red-50 text-red-500 flex items-center justify-center mx-auto mb-3">
                    <Heart className="w-8 h-8 fill-red-100 text-red-500" />
                  </div>
                  <h3 className="font-extrabold text-base text-gray-900 mb-1">
                    No liked items yet
                  </h3>
                  <p className="text-xs text-gray-400 font-medium mb-4">
                    Items you add to your favorites from restaurant menus will appear here.
                  </p>
                  <button 
                    onClick={() => setCurrentView('home')}
                    className="px-6 py-3 bg-[#0e373b] text-white text-xs font-bold rounded-full hover:bg-[#144b50] transition-colors cursor-pointer"
                  >
                    Explore Restaurants
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {regularLikedItems.map(({ item, restaurant }) => {
                    const isFav = favoriteItemIds.includes(item.id);
                    const merchantName = restaurant.name || 'Business Partner';
                    const logoUrl = restaurant.logo || item.image;
                    const distance = restaurant.distance || 'Nearby';
                    const rating = restaurant.rating || 4.8;
                    const numReviews = restaurant.reviewCount || restaurant.numReviews || 0;
                    const title = item.name;
                    const imageUrl = item.image;
                    const cashbackBadge = item.zoobbiCashbackPercent ? `${item.zoobbiCashbackPercent}% Cashback` : null;

                    return (
                      <div
                        key={item.id}
                        onClick={() => {
                          setSelectedRestaurantId(restaurant.id);
                          setSelectedMenuItemId(item.id);
                          setCurrentView('restaurant-detail');
                        }}
                        className="bg-white rounded-3xl border border-gray-100/90 shadow-[0_2px_12px_rgba(0,0,0,0.04)] p-4 cursor-pointer hover:shadow-md transition-all active:scale-[0.99] group"
                      >
                        {/* Top Business Row */}
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-11 h-11 rounded-full overflow-hidden bg-gray-100 shrink-0 border border-gray-100">
                              <ImageWithFallback
                                alt={merchantName}
                                src={logoUrl}
                                fallbackType="logo"
                                className="w-full h-full object-cover"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <h4 className="font-extrabold text-[15px] text-gray-900 group-hover:text-[#0e373b] transition-colors truncate">
                                {merchantName}
                              </h4>
                              <div className="flex items-center gap-1.5 text-xs text-gray-400 font-medium mt-0.5">
                                <span className="truncate">{distance}</span>
                                <span>|</span>
                                <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400 shrink-0" />
                                <span>{rating.toFixed(1)} ({numReviews})</span>
                              </div>
                            </div>
                          </div>

                          {/* Heart Icon Button */}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleFavoriteItem(item.id);
                              showToast(isFav ? `Removed "${title}" from Liked Items` : `Added "${title}" to Liked Items`);
                            }}
                            className="w-8 h-8 rounded-full flex items-center justify-center text-red-500 hover:scale-110 active:scale-90 transition-transform cursor-pointer shrink-0"
                            aria-label="Toggle Favorite"
                          >
                            <Heart className={`w-5 h-5 ${isFav ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} />
                          </button>
                        </div>

                        {/* Horizontal Divider */}
                        <div className="border-t border-gray-100 my-3.5" />

                        {/* Bottom Item Details */}
                        <div className="flex items-center justify-between gap-4">
                          <div className="min-w-0 flex-1">
                            <h3 className="font-extrabold text-base text-gray-900 leading-tight group-hover:text-[#0e373b] transition-colors line-clamp-1">
                              {title}
                            </h3>
                            <div className="flex items-center gap-1.5 text-xs font-semibold mt-1.5 text-gray-500">
                              {cashbackBadge && (
                                <>
                                  <span className="flex items-center gap-1 text-[#0e373b] font-bold bg-[#e8f5ee] px-2 py-0.5 rounded-md text-[11px]">
                                    <Tag className="w-3 h-3 text-[#10956E]" />
                                    {cashbackBadge}
                                  </span>
                                  <span className="text-gray-300">•</span>
                                </>
                              )}
                              <span className="text-[#0e373b] font-extrabold text-sm">
                                ${item.price.toFixed(2)}
                              </span>
                            </div>
                          </div>

                          {/* Item Image */}
                          <div className="w-20 h-14 sm:w-24 sm:h-16 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100">
                            <ImageWithFallback
                              alt={title}
                              src={imageUrl}
                              fallbackType="food"
                              itemName={title}
                              category={item.category}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                            />
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )
            )}
          </>
        )}
      </div>
    </div>
  );
};
