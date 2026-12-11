import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { ArrowLeft, Copy, MapPin, Phone, Navigation, Utensils, Lock, CheckCircle } from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';

export const DineInQRView: React.FC = () => {
  const { 
    selectedDineInClaim, 
    setCurrentView, 
    showToast, 
    setSelectedRestaurantId, 
    isLoggedIn, 
    requireAuth,
    claimDineInOffer,
    getClaimedDineInOffer,
    fetchUserPurchases,
  } = useApp();
  
  const [copied, setCopied] = useState(false);
  const [isClaiming, setIsClaiming] = useState(false);

  React.useEffect(() => {
    if (!isLoggedIn) return;
    const interval = setInterval(() => {
      fetchUserPurchases();
    }, 5000);
    return () => clearInterval(interval);
  }, [isLoggedIn, fetchUserPurchases]);

  if (!selectedDineInClaim || (!selectedDineInClaim.offer && !selectedDineInClaim.claim)) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex flex-col items-center justify-center p-6 text-center">
        <p className="text-sm font-bold text-gray-800">No Dine-in Offer selected</p>
        <button
          type="button"
          onClick={() => setCurrentView('home')}
          className="mt-4 bg-[#0E373B] text-white font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer hover:bg-[#144B50] transition-colors"
        >
          Back to Home
        </button>
      </div>
    );
  }

  const { restaurant, offer } = selectedDineInClaim;
  const offerId = offer?._id || offer?.id || offer?.offerId || selectedDineInClaim.claim?.offerId;
  const restaurantId = restaurant?.id || selectedDineInClaim.claim?.restaurantId || '';

  // Check if claimed in state (only valid for logged in users)
  const currentClaim = selectedDineInClaim.claim || (isLoggedIn && restaurantId ? getClaimedDineInOffer(restaurantId, offerId) : undefined);
  const isClaimed = Boolean(currentClaim);

  const phone = restaurant?.phone || currentClaim?.restaurantPhone || '+1 (555) 019-2831';
  const address = restaurant?.address || currentClaim?.restaurantAddress || 'Main Street, Food City';
  const name = restaurant?.name || currentClaim?.restaurantName || 'Zoobbi Restaurant';
  const logo = restaurant?.logo || (currentClaim as any)?.restaurantLogo;

  const rawDiscount = currentClaim?.discountValue || offer?.discountValue || '10%';
  const cleanDiscount = rawDiscount.replace(/\$/g, '').trim();

  const displayOrderId = currentClaim?.orderId || (isClaimed ? 'ORD708505' : '');
  const qrData = currentClaim?.qrCode || (currentClaim?.orderId ? `ZOOBBI_DINEIN_${currentClaim.orderId}_${restaurantId}` : `ZOOBBI_OFFER_${offerId}_${restaurantId}`);
  const qrImageUrl = isClaimed && qrData ? `https://api.qrserver.com/v1/create-qr-code/?size=350x350&margin=0&data=${encodeURIComponent(qrData)}&color=0E373B` : '';

  const handleCopyOrderId = () => {
    if (!displayOrderId) return;
    navigator.clipboard.writeText(displayOrderId);
    setCopied(true);
    showToast('Order ID copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleCallStore = () => {
    window.location.href = `tel:${phone.replace(/[^0-9+]/g, '')}`;
  };

  const handleGetDirections = () => {
    const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
      `${name} ${address}`
    )}`;
    window.open(mapsUrl, '_blank');
  };

  const handleGoBack = () => {
    if (restaurant?.id) {
      setSelectedRestaurantId(restaurant.id);
      setCurrentView('restaurant-profile');
    } else {
      setCurrentView('home');
    }
  };

  const handleClaimOffer = async () => {
    if (!isLoggedIn) {
      requireAuth();
      showToast('Please log in to claim this dine-in offer');
      return;
    }
    if (!restaurant || !offer) return;

    setIsClaiming(true);
    try {
      const newClaim = claimDineInOffer(restaurant, offer);
      showToast('Offer claimed successfully!');
      // Update local view claim
      selectedDineInClaim.claim = newClaim;
    } catch (e) {
      console.error('Failed to claim dine-in offer:', e);
    } finally {
      setIsClaiming(false);
    }
  };

  const totalOffers = offer?.maxClaims || 250;
  const claimedCount = offer?.totalClaims || (isClaimed ? 1 : 0);
  const remainingCount = Math.max(0, totalOffers - claimedCount);
  const minSpend = offer?.minSpend || '15';

  return (
    <div className="min-h-screen bg-[#F8F9FA] pb-12 animate-fade-in text-gray-800">
      {/* Top Header matching mobile */}
      <div className="max-w-md mx-auto flex items-center justify-between px-5 pt-4 pb-2">
        <button
          type="button"
          onClick={handleGoBack}
          aria-label="Go back"
          className="w-10 h-10 rounded-full bg-[#E8F5EE] text-[#0E373B] flex items-center justify-center cursor-pointer hover:bg-[#d8efe2] active:scale-95 transition-all shadow-2xs"
        >
          <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
        </button>
        <h1 className="text-xl font-bold text-gray-900 tracking-tight text-center">
          Offer QR Code
        </h1>
        <div className="w-10" />
      </div>

      <div className="max-w-md mx-auto px-5 pt-1 space-y-3.5">
        {/* Subtitle Banner matching mobile */}
        <p className="text-[13px] text-gray-500 font-normal text-center px-4">
          Show this QR code at the store to redeem the offer
        </p>

        {/* 1. Main QR Code & Offer Card */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.04)] p-5 space-y-3">
          <div className="text-center pt-1">
            <h2 className="text-[20px] font-bold text-gray-900 leading-tight">
              {offer?.title || currentClaim?.offerTitle || 'Dine-in Offer'}
            </h2>
            <p className="text-[13px] text-gray-400 font-normal mt-0.5">
              Special Offer
            </p>
          </div>

          {/* QR Code Container with Viewfinder corner brackets matching mobile */}
          <div className="flex flex-col items-center justify-center py-2">
            {isClaimed && qrImageUrl ? (
              <div className="relative w-[216px] h-[216px] flex items-center justify-center p-3">
                {/* Scanner Bracket Corners matching Compose drawBehind */}
                <svg
                  className="absolute inset-0 w-full h-full pointer-events-none"
                  viewBox="0 0 216 216"
                  fill="none"
                >
                  {/* Top Left */}
                  <path
                    d="M 12 36 L 12 22 A 10 10 0 0 1 22 12 L 36 12"
                    stroke="#1E1E1E"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  {/* Top Right */}
                  <path
                    d="M 180 12 L 194 12 A 10 10 0 0 1 204 22 L 204 36"
                    stroke="#1E1E1E"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  {/* Bottom Left */}
                  <path
                    d="M 12 180 L 12 194 A 10 10 0 0 0 22 204 L 36 204"
                    stroke="#1E1E1E"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                  {/* Bottom Right */}
                  <path
                    d="M 180 204 L 194 204 A 10 10 0 0 0 204 194 L 204 180"
                    stroke="#1E1E1E"
                    strokeWidth="3.2"
                    strokeLinecap="round"
                  />
                </svg>

                <img
                  src={qrImageUrl}
                  alt="Dine-in Redemption QR Code"
                  className="w-[180px] h-[180px] object-contain rounded-xl"
                />
              </div>
            ) : (
              /* Locked Placeholder matching mobile DealQRCodeScreen.kt */
              <div className="w-[210px] h-[210px] bg-[#F5F3FF] rounded-2xl border border-purple-100 flex flex-col items-center justify-center text-center p-4 space-y-2.5">
                <div className="w-13 h-13 rounded-full bg-purple-100 text-purple-700 flex items-center justify-center">
                  <Lock className="w-6 h-6 text-[#7C3AED]" />
                </div>
                <p className="text-sm font-bold text-gray-900 leading-tight">
                  Redemption QR Code
                </p>
                <p className="text-[11.5px] text-[#64748B] font-normal leading-relaxed">
                  Tap 'Claim Dine-in Offer' below to unlock and generate your QR code
                </p>
              </div>
            )}

            <p className="text-[12px] text-gray-400 font-normal text-center mt-3 mb-1">
              {isClaimed ? 'Present this code to your server when paying your bill.' : 'You must claim this offer before redeeming at the store.'}
            </p>
          </div>

          {/* Restaurant & Discount Info Bar matching mobile */}
          <div className="flex items-center justify-between pt-3 pb-1 border-t border-gray-100">
            <div className="flex items-center gap-3 min-w-0 pr-2">
              <div className="w-10 h-10 rounded-full overflow-hidden bg-[#0E373B] shrink-0 border border-gray-100 flex items-center justify-center shadow-2xs">
                {logo ? (
                  <ImageWithFallback
                    src={logo}
                    alt={name}
                    className="w-full h-full object-cover"
                    fallbackType="logo"
                  />
                ) : (
                  <span className="text-white text-xs font-black tracking-tight">zoobbi</span>
                )}
              </div>
              <div className="min-w-0">
                <h3 className="text-[15px] font-bold text-gray-900 leading-tight truncate">{name}</h3>
                <span className="text-[12px] text-gray-400 font-normal block leading-tight mt-0.5">Zoobbi Partner</span>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="text-[12px] text-[#049C54] font-medium block leading-tight">You Saved</span>
              <span className="text-[16px] font-bold text-[#049C54] block leading-tight mt-0.5">{cleanDiscount} Dine-in</span>
            </div>
          </div>
        </div>

        {/* 2. Order ID Box matching mobile */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs px-4 py-3.5 flex items-center justify-between">
          <span className="text-[15px] font-medium text-gray-900">Order ID</span>
          <div className="flex items-center gap-2">
            {isClaimed && displayOrderId ? (
              <>
                <span className="text-[14px] font-semibold text-gray-600 tracking-wide">
                  {displayOrderId}
                </span>
                <button
                  type="button"
                  onClick={handleCopyOrderId}
                  className="w-7 h-7 rounded-lg bg-[#F0F0F0] hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors cursor-pointer"
                  title="Copy Order ID"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                {copied && (
                  <span className="text-[11px] font-bold text-emerald-600">Copied!</span>
                )}
              </>
            ) : (
              <span className="text-[13px] italic text-[#94A3B8] font-normal">
                Generated upon claim
              </span>
            )}
          </div>
        </div>

        {/* 3. Dine-In Offer Details Section matching mobile */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs p-4 space-y-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#F5F3FF] text-[#7C3AED] flex items-center justify-center shrink-0">
              <Utensils className="w-4 h-4" />
            </div>
            <span className="text-[15px] font-bold text-[#0E373B]">Dine-in Offer Details</span>
          </div>

          {/* 3 Stat Badges matching mobile screenshot */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-[#F8F9FA] border border-gray-100 rounded-xl py-2 px-1">
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-tight">TOTAL OFFERS</p>
              <p className="text-xs font-bold text-gray-800 mt-0.5">{totalOffers} Total</p>
            </div>
            <div className="bg-[#F5F3FF] border border-purple-100 rounded-xl py-2 px-1">
              <p className="text-[10px] text-[#7C3AED] font-bold uppercase tracking-tight">CLAIMED</p>
              <p className="text-xs font-bold text-[#7C3AED] mt-0.5">{claimedCount}</p>
            </div>
            <div className="bg-[#E8F5E9] border border-emerald-100 rounded-xl py-2 px-1">
              <p className="text-[10px] text-[#049C54] font-bold uppercase tracking-tight">REMAINING</p>
              <p className="text-xs font-bold text-[#049C54] mt-0.5">{remainingCount} Left</p>
            </div>
          </div>

          {/* Bullet info items */}
          <div className="space-y-1.5 pt-1 text-[12px] text-[#475569]">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#64748B] shrink-0" />
              <span>Minimum Spend: Min ${minSpend}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] shrink-0" />
              <span>Validity: Valid for 30 Days from claim date</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED] shrink-0" />
              <span>Redemption: Present this QR code when paying your bill</span>
            </div>
          </div>

          {/* Claimed Banner vs Claim Action Button */}
          {isClaimed ? (
            <div className="bg-emerald-50 border border-emerald-200/80 rounded-xl p-3 flex items-center gap-2.5 text-emerald-800">
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
              <span className="text-xs font-bold">Coupon Claimed • Ready to redeem at store</span>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleClaimOffer}
              disabled={isClaiming}
              className="w-full py-3.5 rounded-xl bg-[#0E373B] hover:bg-[#144b50] text-white font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer shadow-md active:scale-98 disabled:opacity-75"
            >
              {isClaiming ? (
                <span className="inline-block animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent" />
              ) : (
                <span>Claim Dine-in Offer</span>
              )}
            </button>
          )}

          {/* Store Address & Contact */}
          <div className="pt-2 border-t border-gray-100 space-y-2">
            <div className="flex items-start gap-2 text-xs text-gray-700">
              <MapPin className="w-4 h-4 text-[#0E373B] shrink-0 mt-0.5" />
              <div>
                <span className="font-bold block text-gray-900">{name}</span>
                <span className="text-gray-500 block leading-relaxed">{address}</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={handleCallStore}
                className="w-full py-2.5 px-3 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-[#0E373B] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs active:scale-95"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Call Store</span>
              </button>
              <button
                type="button"
                onClick={handleGetDirections}
                className="w-full py-2.5 px-3 rounded-xl border border-gray-200 bg-white hover:bg-gray-50 text-[#0E373B] font-bold text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer shadow-2xs active:scale-95"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Directions</span>
              </button>
            </div>
          </div>
        </div>

        {/* 4. Write a Review */}
        <div className="text-center pt-2">
          <button
            type="button"
            onClick={() => {
              if (restaurant?.id) {
                setSelectedRestaurantId(restaurant.id);
                setCurrentView('restaurant-profile');
              }
            }}
            className="text-sm font-bold text-emerald-600 hover:text-emerald-700 cursor-pointer"
          >
            Write a review
          </button>
        </div>

        {/* Note */}
        <p className="text-[11px] text-gray-400 text-center font-medium pt-0.5">
          Note: This QR can be used only once
        </p>

        {/* Done Button (Shown when claimed) */}
        {isClaimed && (
          <button
            type="button"
            onClick={handleGoBack}
            className="w-full py-3.5 rounded-2xl bg-[#0E373B] hover:bg-[#144b50] text-white font-bold text-sm shadow-md transition-colors cursor-pointer active:scale-98"
          >
            Done
          </button>
        )}
      </div>
    </div>
  );
};
