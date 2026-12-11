import React from 'react';
import type { StoreOffer, Restaurant, DineInClaim } from '../types';
import { useApp } from '../context/AppContext';

interface StoreOfferRibbonCardProps {
  offer: StoreOffer;
  restaurant: Restaurant;
  claimedInfo?: DineInClaim;
  onRedeemClick?: (claim: DineInClaim) => void;
  compact?: boolean;
}

export const StoreOfferRibbonCard: React.FC<StoreOfferRibbonCardProps> = ({
  offer,
  restaurant,
  claimedInfo,
  onRedeemClick,
  compact = false,
}) => {
  const {
    getClaimedDineInOffer,
    setSelectedRestaurantId,
    setCurrentView,
    navigateToDineInQR,
  } = useApp();

  const activeClaim = claimedInfo || getClaimedDineInOffer(restaurant.id, offer._id || offer.id || offer.offerId);

  const offerType = offer.offerType || 'DISCOUNT';
  const isDineIn = offerType === 'DINE_IN';
  const isBogo = offerType === 'BOGO';
  const isFreeItem = offerType === 'FREE_ITEM';

  const theme = (offer.bannerTheme || '').toLowerCase();
  
  // Theme Color Logic matching Mobile User App (HomeScreen.kt:2228-2248)
  let accentColor = '#0E373B';
  let bgCardColor = '#ECF6F7';

  if (theme === 'emerald') {
    accentColor = '#059669';
    bgCardColor = '#ECFDF5';
  } else if (theme === 'purple') {
    accentColor = '#7C3AED';
    bgCardColor = '#F5F3FF';
  } else if (theme === 'orange') {
    accentColor = '#EA580C';
    bgCardColor = '#FFF7ED';
  } else if (theme === 'teal') {
    accentColor = '#0E373B';
    bgCardColor = '#ECF6F7';
  } else {
    if (isBogo || isFreeItem) {
      accentColor = '#E53935';
      bgCardColor = '#FFF0F3';
    } else if (isDineIn) {
      accentColor = '#0E373B';
      bgCardColor = '#ECF6F7';
    } else {
      accentColor = '#108C50';
      bgCardColor = '#ECFCF0';
    }
  }

  const rawTitle = (offer.title || '').trim();
  const rawDiscount = (offer.discountValue || '').trim();
  const minSpendVal = (offer.minSpend || '').trim();

  // Format discount text matching Android HomeScreen.kt:2189-2193
  const discountText = isDineIn
    ? rawDiscount.replace(/\s*dine[- ]in/gi, '').replace(/\$/g, '').trim()
    : rawDiscount;

  // Format offer title matching Android HomeScreen.kt:2195-2205
  let offerTitle = rawTitle;
  const isGenericTitle = !rawTitle ||
    rawTitle.toLowerCase() === 'special store offer' ||
    rawTitle.toLowerCase() === 'store special offer' ||
    rawTitle.toLowerCase() === 'special offer' ||
    rawTitle.toLowerCase().includes('dine-in special') ||
    rawTitle.toLowerCase().includes('dine in special');

  if (isGenericTitle) {
    offerTitle = isDineIn ? 'Dine-in Offer' : 'Cashback Offer';
  }

  const minSpendText = minSpendVal && minSpendVal !== '0' && minSpendVal !== '0.00'
    ? `Min spend $${minSpendVal}`
    : 'No min spend';

  const validDaysText = (offer.validDays || '').trim();

  const maxClaims = offer.maxClaims || 50;
  const totalClaims = offer.totalClaims || 0;
  const remainingCoupons = Math.max(0, maxClaims - totalClaims);

  const rawDesc = (offer.description || '').trim();
  const cleanDesc = rawDesc.replace(/\.+$/, '').trim().toLowerCase();
  const isGenericDesc = !cleanDesc ||
    cleanDesc === 'special store offer' ||
    cleanDesc === 'special dine-in offer' ||
    cleanDesc === 'special dine in offer' ||
    cleanDesc === 'special cashback offer' ||
    cleanDesc === 'cashback offer' ||
    cleanDesc === 'dine in offer' ||
    cleanDesc === 'dine-in offer' ||
    cleanDesc === 'special offer';
  const descText = isGenericDesc ? '' : rawDesc;

  const handleAction = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDineIn) {
      if (activeClaim) {
        if (onRedeemClick) onRedeemClick(activeClaim);
        else navigateToDineInQR(activeClaim, restaurant, offer);
      } else {
        navigateToDineInQR(undefined, restaurant, offer);
      }
    } else {
      setSelectedRestaurantId(restaurant.id);
      setCurrentView('restaurant-profile');
    }
  };

  const handleCardClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDineIn) {
      if (activeClaim) {
        if (onRedeemClick) onRedeemClick(activeClaim);
        else navigateToDineInQR(activeClaim, restaurant, offer);
      } else {
        navigateToDineInQR(undefined, restaurant, offer);
      }
    } else {
      setSelectedRestaurantId(restaurant.id);
      setCurrentView('restaurant-profile');
    }
  };

  let headlineText = (() => {
    if (isDineIn) {
      const cleanVal = (discountText || '')
        .replace(/\s*dine[- ]in/gi, '')
        .replace(/\s*cashback/gi, '')
        .replace(/\s*off\s*on\s*dine\s*in/gi, '')
        .replace(/\s*off/gi, '')
        .replace(/zoobbi/gi, '')
        .replace(/business/gi, '')
        .trim();
      if (cleanVal) {
        return `${cleanVal} off on dine in`;
      }
      return 'Dine-in Offer';
    }
    const cleanDisc = (discountText || '')
      .replace(/zoobbi/gi, '')
      .replace(/business/gi, '')
      .trim();
    if (cleanDisc.toLowerCase().includes('cashback')) {
      return cleanDisc;
    } else if (cleanDisc) {
      return `${cleanDisc} Cashback`;
    }
    return offerTitle;
  })();

  const badgeLabel = isBogo ? 'BOGO' : isFreeItem ? 'FREE GIFT' : isDineIn ? 'DINE-IN' : 'CASHBACK';

  const isClaimed = Boolean(activeClaim);
  const isRedeemed = Boolean(activeClaim?.isRedeemed);

  return (
    <div
      onClick={handleCardClick}
      style={{
        backgroundColor: bgCardColor,
        borderColor: `${accentColor}33`,
      }}
      className={`rounded-[12px] border transition-all duration-150 cursor-pointer hover:shadow-xs ${
        compact ? 'px-3 py-2' : 'px-3.5 py-2.5'
      }`}
    >
      <div className="flex items-center justify-between gap-2.5">
        {/* Left Side: Badge + Title/Discount + MinSpend */}
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {/* Badge pill */}
          <div
            style={{ backgroundColor: accentColor }}
            className="px-2 py-0.5 rounded-[5px] flex items-center gap-1 shrink-0"
          >
            {isBogo || isFreeItem ? (
              <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v13m0-13V6a2 2 0 112 2h-2zm0 0V5a2 2 0 10-2 2h2zm-7 4h14M5 12a2 2 0 012-2h10a2 2 0 012 2v7a2 2 0 01-2 2H7a2 2 0 01-2-2v-7z" />
              </svg>
            ) : isDineIn ? (
              <svg className="w-2.5 h-2.5 text-white" viewBox="0 0 24 24" fill="currentColor">
                <path d="M4 18v3h2v-3h12v3h2v-3c0-1.1-.9-2-2-2H6c-1.1 0-2 .9-2 2zM3 5h2v6H3V5zm16 0h2v6h-2V5zm-4 0h-2v4h2V5zm-6 0H7v4h2V5zm-3 7h12c.55 0 1-.45 1-1V4c0-.55-.45-1-1-1H6c-.55 0-1 .45-1 1v7c0 .55.45 1 1 1z"/>
              </svg>
            ) : (
              <svg className="w-2.5 h-2.5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
            )}
            <span className="text-[9px] font-black text-white tracking-wider uppercase leading-none">
              {badgeLabel}
            </span>
          </div>

          {/* Title and details column */}
          <div className="flex flex-col min-w-0">
            <div className="text-[13px] font-black text-gray-900 leading-tight truncate">
              {headlineText}
            </div>

            <div className="flex items-center gap-1.5 text-[10.5px] text-gray-500 font-medium leading-none mt-0.5 truncate">
              <span>{minSpendText}</span>
              {descText && (
                <span className="truncate">• {descText}</span>
              )}
              {isDineIn && (
                <span className="shrink-0 text-[#0E373B] font-semibold">• {remainingCoupons} left</span>
              )}
            </div>
          </div>
        </div>

        {/* Right Side: CTA Button / Valid Days */}
        <div className="shrink-0 flex items-center">
          {isDineIn ? (
            isRedeemed ? (
              <div
                className="px-2.5 py-1 rounded-[6px] bg-[#10956E] text-white font-extrabold text-[10.5px] flex items-center gap-1 shadow-xs"
              >
                <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                </svg>
                <span>Redeemed</span>
              </div>
            ) : isClaimed ? (
              <button
                type="button"
                onClick={handleAction}
                style={{ backgroundColor: accentColor }}
                className="px-2.5 py-1 rounded-[6px] text-white font-extrabold text-[10.5px] flex items-center gap-1 shadow-xs hover:opacity-95 transition-opacity cursor-pointer active:scale-95"
              >
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                </svg>
                <span>Redeem</span>
                <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleAction}
                style={{ backgroundColor: accentColor }}
                className="px-2.5 py-1 rounded-[6px] text-white font-extrabold text-[10.5px] flex items-center gap-1 shadow-xs hover:opacity-95 transition-opacity cursor-pointer active:scale-95"
              >
                <span>Claim</span>
                <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
                </svg>
              </button>
            )
          ) : validDaysText ? (
            <div
              style={{ backgroundColor: `${accentColor}1A`, color: accentColor }}
              className="px-2 py-0.5 rounded-[5px] flex items-center gap-1 text-[9.5px] font-bold"
            >
              <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>{validDaysText}</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleAction}
              style={{ backgroundColor: accentColor }}
              className="px-2.5 py-1 rounded-[6px] text-white font-extrabold text-[10.5px] flex items-center gap-1 shadow-xs hover:opacity-95 transition-opacity cursor-pointer active:scale-95"
            >
              <span>Order Now</span>
              <svg className="w-2.5 h-2.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M9 5l7 7-7 7" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

interface StoreOfferRibbonSliderProps {
  offers: StoreOffer[];
  restaurant: Restaurant;
  onRedeemClick?: (claim: DineInClaim) => void;
  compact?: boolean;
}

export const StoreOfferRibbonSlider: React.FC<StoreOfferRibbonSliderProps> = ({
  offers,
  restaurant,
  onRedeemClick,
  compact = false,
}) => {
  const activeOffers = offers.filter(o => o.isActive !== false);

  if (activeOffers.length === 0) return null;

  if (activeOffers.length === 1) {
    return (
      <StoreOfferRibbonCard
        offer={activeOffers[0]}
        restaurant={restaurant}
        onRedeemClick={onRedeemClick}
        compact={compact}
      />
    );
  }

  return (
    <div className="w-full">
      <div className="flex gap-2 overflow-x-auto snap-x scrollbar-none py-0.5">
        {activeOffers.map((offer, idx) => (
          <div
            key={offer._id || offer.id || `offer-${idx}`}
            className="snap-start shrink-0 w-[90%] sm:w-[300px]"
          >
            <StoreOfferRibbonCard
              offer={offer}
              restaurant={restaurant}
              onRedeemClick={onRedeemClick}
              compact={compact}
            />
          </div>
        ))}
      </div>
    </div>
  );
};
