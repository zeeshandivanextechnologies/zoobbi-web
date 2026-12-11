import React, { useMemo, useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { ArrowLeft, Copy, Tag, CheckCircle, Sparkles } from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';

function parseMoney(value: string): number {
  const parsed = parseFloat(String(value).replace(/[^0-9.]/g, ''));
  return isNaN(parsed) ? 0 : parsed;
}

export const LTOQRCodeView: React.FC = () => {
  const { 
    selectedLtoDeal, 
    setCurrentView, 
    showToast, 
    isLoggedIn, 
    requireAuth, 
    fetchUserPurchases, 
    userPurchases, 
    activeLtoPurchase, 
    setActiveLtoPurchase,
    getLtoPurchase,
    claimLtoDeal,
    setSelectedRestaurantId 
  } = useApp();

  const [copied, setCopied] = useState(false);
  const [showCelebration, setShowCelebration] = useState(false);
  const [hasCelebrated, setHasCelebrated] = useState(false);

  const offer: any = selectedLtoDeal || (activeLtoPurchase ? {
    id: activeLtoPurchase.deal?._id || activeLtoPurchase.deal?.id || activeLtoPurchase._id,
    title: (activeLtoPurchase.deal?.title || 'Limited Time Offer').replace(/\+/g, ' '),
    merchantName: (activeLtoPurchase.business?.businessName || activeLtoPurchase.deal?.business?.businessName || 'Restaurant').replace(/\+/g, ' '),
    category: activeLtoPurchase.deal?.category || 'Exclusive Offer',
    address: activeLtoPurchase.business?.formattedAddress || activeLtoPurchase.deal?.business?.formattedAddress || '',
    phone: activeLtoPurchase.business?.phone || activeLtoPurchase.deal?.business?.phone || '',
    businessId: activeLtoPurchase.business?._id || activeLtoPurchase.deal?.business?._id || activeLtoPurchase.business?.id,
    distance: '',
    description: activeLtoPurchase.deal?.description || '',
    originalPrice: activeLtoPurchase.deal?.originalPrice || '',
    offerPrice: activeLtoPurchase.deal?.offerPrice || `$${activeLtoPurchase.totalAmount || activeLtoPurchase.amount || 0}`,
    discountText: activeLtoPurchase.deal?.discountValue || activeLtoPurchase.deal?.value || 'Special Offer',
    daysLeftCount: 30,
    redemptionDate: 'Within 30 days of claim',
    logoUrl: activeLtoPurchase.deal?.image || activeLtoPurchase.business?.logo || null,
    imageUrl: activeLtoPurchase.deal?.image || activeLtoPurchase.business?.logo || null,
    status: activeLtoPurchase.isRedeemed ? 'Redeemed' : 'Claimed',
    rating: 5,
    numReviews: 0,
  } : null);

  // Resolve the actual purchase from backend
  const purchase = activeLtoPurchase || (offer ? getLtoPurchase(offer.id) : null);

  // If user is not logged in, prompt auth
  useEffect(() => {
    if (!isLoggedIn) {
      requireAuth();
    }
  }, [isLoggedIn]);

  // If logged in and no purchase exists yet for this deal, attempt to claim it automatically
  useEffect(() => {
    if (isLoggedIn && offer && !purchase) {
      claimLtoDeal(offer.id).then(res => {
        if (res.success && res.purchase) {
          setActiveLtoPurchase(res.purchase);
        }
      });
    }
  }, [isLoggedIn, offer?.id, purchase]);

  // Live polling for merchant scan redemption every 3 seconds
  useEffect(() => {
    if (!isLoggedIn) return;
    const interval = setInterval(() => {
      fetchUserPurchases();
    }, 3000);
    return () => clearInterval(interval);
  }, [isLoggedIn, fetchUserPurchases]);

  // Real Order ID from backend purchase
  const orderId = useMemo(() => {
    if (purchase?.orderId) return purchase.orderId;
    if (offer) {
      const rawDigits = (offer.id || '').replace(/[^0-9]/g, '');
      const suffix = rawDigits.length >= 6 ? rawDigits.slice(-6) : '829103';
      return `ORD${suffix}`;
    }
    return 'ORD------';
  }, [purchase, offer]);

  // Real QR Code base64 image from backend or fallback to zoobbi://order/<orderId>
  const qrImageSrc = useMemo(() => {
    if (purchase?.qrCode && typeof purchase.qrCode === 'string' && purchase.qrCode.startsWith('data:image')) {
      return purchase.qrCode;
    }
    const qrData = `zoobbi://order/${orderId}`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=350x350&margin=0&data=${encodeURIComponent(qrData)}&color=0E373B`;
  }, [purchase, orderId]);

  // Live redemption status from server
  const isRedeemed = useMemo(() => {
    if (purchase?.isRedeemed) return true;
    if ((purchase?.orderStatus || '').toLowerCase() === 'completed') return true;
    if (!offer) return false;
    return userPurchases.some((p: any) => 
      (p.deal?._id === offer.id || p.deal?.id === offer.id || p._id === offer.id || p.orderId === orderId) && 
      (Boolean(p.isRedeemed) || (p.orderStatus || '').toLowerCase() === 'completed')
    );
  }, [purchase, offer, userPurchases, orderId]);

  // Trigger celebration modal when redeemed
  useEffect(() => {
    if (isRedeemed && !hasCelebrated) {
      setShowCelebration(true);
      setHasCelebrated(true);
    }
  }, [isRedeemed, hasCelebrated]);

  if (!isLoggedIn) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex flex-col items-center justify-center p-8 text-center animate-fade-in">
        <p className="text-base font-extrabold text-gray-900">Login Required</p>
        <p className="text-xs text-gray-500 mt-1 max-w-xs">Please log in to view and redeem your limited time offer coupon.</p>
        <div className="flex gap-3 mt-5">
          <button
            type="button"
            onClick={() => setCurrentView('lto')}
            className="border border-gray-200 text-gray-700 font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer hover:bg-gray-50 transition-colors"
          >
            Back to Offers
          </button>
          <button
            type="button"
            onClick={() => requireAuth()}
            className="bg-[#0E373B] text-white font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer hover:bg-[#144B50] transition-colors shadow-sm"
          >
            Log In Now
          </button>
        </div>
      </div>
    );
  }

  if (!offer) {
    return (
      <div className="min-h-screen bg-[#F8F9FA] flex flex-col items-center justify-center p-8 text-center">
        <p className="text-sm font-bold text-gray-900">No offer selected</p>
        <button
          type="button"
          onClick={() => setCurrentView('lto')}
          className="mt-4 bg-[#0E373B] text-white font-bold text-xs px-5 py-2.5 rounded-xl cursor-pointer hover:bg-[#144B50] transition-colors"
        >
          Back to Offers
        </button>
      </div>
    );
  }

  const saved = Math.max(parseMoney(offer.originalPrice) - parseMoney(offer.offerPrice), 0);

  const handleCopyOrderId = () => {
    navigator.clipboard.writeText(orderId);
    setCopied(true);
    showToast('Order ID copied to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleGoBack = () => {
    if (activeLtoPurchase) {
      setCurrentView('profile');
    } else {
      setCurrentView('lto-detail');
    }
  };

  return (
    <div className="min-h-screen bg-[#F8F9FA] pb-12 animate-fade-in text-gray-800">
      {/* Top Header matching mobile DealQRCodeScreen */}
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

        {/* 1. Main QR Code & Offer Card matching Android / iOS */}
        <div className="bg-white rounded-3xl border border-gray-100 shadow-[0_2px_12px_rgba(0,0,0,0.04)] p-5 space-y-3">
          <div className="text-center pt-1">
            <h2 className="text-[20px] font-bold text-gray-900 leading-tight">
              {offer.title.replace(/\+/g, ' ')}
            </h2>
            <p className="text-[13px] text-gray-400 font-normal mt-0.5">
              {offer.category || 'Exclusive Offer'}
            </p>
          </div>

          {/* QR Code Container with Viewfinder corner brackets matching mobile */}
          <div className="flex flex-col items-center justify-center py-2">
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

              {/* QR Image */}
              <div className="w-[180px] h-[180px] rounded-xl overflow-hidden bg-white flex items-center justify-center shadow-xs">
                <img
                  src={qrImageSrc}
                  alt="Redemption QR Code"
                  className="w-full h-full object-contain p-1"
                />
              </div>
            </div>
          </div>

          <div className="border-t border-gray-100 my-1" />

          {/* Merchant Row */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2.5 min-w-0 flex-1">
              <div className="w-9 h-9 rounded-full overflow-hidden bg-gray-100 shrink-0 border border-gray-100">
                <ImageWithFallback
                  src={offer.logoUrl}
                  alt={offer.merchantName}
                  className="w-full h-full object-cover"
                  fallbackType="logo"
                />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="font-bold text-sm text-gray-900 truncate">
                  {offer.merchantName}
                </h4>
                <p className="text-[11px] text-gray-400 font-medium truncate">
                  {offer.address || offer.distance}
                </p>
              </div>
            </div>

            <span className="text-[10px] font-extrabold px-2.5 py-1 rounded-full bg-red-50 text-red-600 shrink-0">
              {offer.discountText}
            </span>
          </div>
        </div>

        {/* 2. Order ID Box matching mobile */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs px-4 py-3.5 flex items-center justify-between">
          <span className="text-[15px] font-medium text-gray-900">Order ID</span>
          <div className="flex items-center gap-2">
            <span className="text-[14px] font-semibold text-gray-600 tracking-wide">
              {orderId}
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
          </div>
        </div>

        {/* 3. Offer Details Section matching mobile */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-2xs p-4 space-y-3.5">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#F5F3FF] text-[#7C3AED] flex items-center justify-center shrink-0">
              <Tag className="w-4 h-4" />
            </div>
            <span className="text-[15px] font-bold text-[#0E373B]">Offer Details</span>
          </div>

          {/* 3 Stat Badges matching mobile app */}
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="bg-[#F8F9FA] border border-gray-100 rounded-xl py-2 px-1">
              <p className="text-[10px] text-gray-400 font-bold uppercase tracking-tight">ORIGINAL</p>
              <p className="text-xs font-bold text-gray-800 mt-0.5">{offer.originalPrice}</p>
            </div>
            <div className="bg-[#F5F3FF] border border-purple-100 rounded-xl py-2 px-1">
              <p className="text-[10px] text-[#7C3AED] font-bold uppercase tracking-tight">OFFER PRICE</p>
              <p className="text-xs font-bold text-[#7C3AED] mt-0.5">{offer.offerPrice}</p>
            </div>
            <div className="bg-[#E8F5E9] border border-emerald-100 rounded-xl py-2 px-1">
              <p className="text-[10px] text-[#049C54] font-bold uppercase tracking-tight">YOU SAVE</p>
              <p className="text-xs font-bold text-[#049C54] mt-0.5">${saved.toFixed(2)}</p>
            </div>
          </div>

          {/* Bullet info items */}
          <div className="space-y-1.5 pt-1 text-[12px] text-[#475569]">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#64748B] shrink-0" />
              <span>Redeem before: <strong className="text-gray-900">{offer.redemptionDate}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#16A34A] shrink-0" />
              <span>Validity: Valid for one-time counter redemption</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-[#7C3AED] shrink-0" />
              <span>Redemption: Present this QR code when paying your bill</span>
            </div>
          </div>

          {/* Dynamic Redemption Status */}
          <div className={`${isRedeemed ? 'bg-emerald-50 border-emerald-300 text-emerald-800' : 'bg-emerald-50 border-emerald-200/80 text-emerald-800'} border rounded-xl p-3 flex items-center gap-2.5 transition-colors`}>
            <CheckCircle className={`w-5 h-5 ${isRedeemed ? 'text-emerald-600 animate-bounce' : 'text-emerald-600'} shrink-0`} />
            <span className="text-xs font-bold">
              {isRedeemed ? 'Offer Redeemed by Merchant 🎉' : 'Offer Purchased • Ready to redeem at store'}
            </span>
          </div>
        </div>

        {/* 4. Write a Review */}
        <div className="text-center pt-2">
          <button
            type="button"
            onClick={() => {
              if (offer.businessId) {
                setSelectedRestaurantId(offer.businessId);
              }
              setCurrentView('lto-detail');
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

        {/* Done Button */}
        <button
          type="button"
          onClick={handleGoBack}
          className="w-full py-3.5 rounded-2xl bg-[#0E373B] hover:bg-[#144b50] text-white font-bold text-sm shadow-md transition-colors cursor-pointer active:scale-98"
        >
          Done
        </button>
      </div>

      {/* Celebration Modal when redeemed in real-time by merchant */}
      {showCelebration && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in">
          <div className="bg-white w-full max-w-sm rounded-[28px] p-6 text-center shadow-2xl space-y-4 animate-scale-up">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-sm">
              <Sparkles className="w-8 h-8" />
            </div>
            <div>
              <h3 className="text-xl font-black text-gray-900">Offer Redeemed!</h3>
              <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">
                Your offer has been successfully verified and redeemed at <strong>{offer.merchantName}</strong>. Thank you for using Zoobbi!
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCelebration(false)}
              className="w-full py-3 rounded-xl bg-[#0E373B] hover:bg-[#144b50] text-white font-bold text-sm shadow-md transition-colors cursor-pointer active:scale-98"
            >
              Great!
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
