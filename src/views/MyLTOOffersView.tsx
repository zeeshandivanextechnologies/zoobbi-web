import React, { useState, useEffect, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { ArrowLeft, Gift, QrCode } from 'lucide-react';
import { ImageWithFallback } from '../components/ImageWithFallback';

export const MyLTOOffersView: React.FC = () => {
  const { 
    userPurchases, 
    setCurrentView, 
    setActiveLtoPurchase,
    setSelectedLtoDeal,
    fetchUserPurchases,
    token,
    isLoggedIn
  } = useApp();

  const [selectedTab, setSelectedTab] = useState<'All' | 'Active' | 'Redeemed' | 'Expired'>('All');

  useEffect(() => {
    if (isLoggedIn && token) {
      fetchUserPurchases();
    }
  }, [isLoggedIn, token]);

  // Determine if an LTO claim / purchase is expired (60 days for birthday offers, 30 days for standard)
  const isPurchaseExpired = (purchase: any): boolean => {
    if (purchase.createdAt) {
      const isBday = purchase.isBirthdayOffer === true || purchase.deal?.isBirthdayOffer === true || purchase.deal?.targetUserOffer === 'Birthday-wise Users';
      const validityDays = isBday ? 60 : (purchase.redemptionExpiryDays || 30);
      const createdDate = new Date(purchase.createdAt).getTime();
      const expiryDate = createdDate + (validityDays * 24 * 60 * 60 * 1000);
      if (Date.now() > expiryDate) return true;
    }
    if (purchase.deal?.endDate) {
      const end = new Date(purchase.deal.endDate).getTime();
      if (!isNaN(end) && Date.now() > end) return true;
    }
    return false;
  };

  // Filter exclusive LTO deals from all user purchases matching iOS MyOfferView
  const allLtoPurchases = useMemo(() => {
    return userPurchases.filter((p: any) => {
      const d = p.deal;
      const isDineIn = p.couponType === 'DINE_IN' || (p.dineInOffer && p.dineInOffer.title) || d?.offerType === 'dine_in' || d?.type === 'dine_in';
      const isLto = (p.couponType === 'LTO' || d?.offerType === 'exclusive' || d?.type === 'exclusive' || (p.orderId && !isDineIn && (!p.items || p.items.length === 0)));
      return isLto && !isDineIn && p.status !== 'refunded';
    });
  }, [userPurchases]);

  const filteredPurchases = useMemo(() => {
    return allLtoPurchases.filter((purchase: any) => {
      const expired = isPurchaseExpired(purchase);
      const redeemed = purchase.isRedeemed === true;

      if (selectedTab === 'All') return true;
      if (selectedTab === 'Active') return !redeemed && !expired;
      if (selectedTab === 'Redeemed') return redeemed;
      if (selectedTab === 'Expired') return !redeemed && expired;
      return true;
    });
  }, [allLtoPurchases, selectedTab]);

  const getStatusBadge = (purchase: any) => {
    const expired = isPurchaseExpired(purchase);
    const redeemed = purchase.isRedeemed === true;

    if (redeemed) {
      return (
        <span className="px-3 py-1 rounded-full text-xs font-bold text-gray-600 bg-gray-100">
          Redeemed
        </span>
      );
    }
    if (expired) {
      return (
        <span className="px-3 py-1 rounded-full text-xs font-bold text-[#E53935] bg-[#FDE8E8]">
          Expired
        </span>
      );
    }
    return (
      <span className="px-3 py-1 rounded-full text-xs font-bold text-[#2E8B57] bg-[#E8F8F0]">
        Active
      </span>
    );
  };

  const handleCouponClick = (purchase: any) => {
    setActiveLtoPurchase(purchase);
    if (purchase.deal) {
      setSelectedLtoDeal(purchase.deal);
    }
    setCurrentView('lto-qr');
  };

  const tabs: ('All' | 'Active' | 'Redeemed' | 'Expired')[] = ['All', 'Active', 'Redeemed', 'Expired'];

  return (
    <div className="min-h-screen bg-[#f8fafb] pb-28 animate-fade-in text-gray-800">
      {/* Sticky Header with Back Button matching My Dine-in Coupons */}
      <div className="sticky top-0 z-20 bg-[#f8fafb]/95 backdrop-blur-md px-5 pt-5 pb-3 border-b border-gray-100 shadow-2xs flex items-center justify-between">
        <button
          onClick={() => setCurrentView('profile')}
          className="w-10 h-10 rounded-full bg-[#e8f1ec] text-[#1b3b36] hover:bg-[#d8e6de] flex items-center justify-center transition-colors active:scale-95 cursor-pointer shadow-2xs"
          aria-label="Back to profile"
        >
          <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
        </button>

        <h1 className="text-lg font-extrabold text-gray-900 tracking-tight">
          My LTO Offers
        </h1>

        <div className="w-10 h-10" />
      </div>

      <div className="px-5 pt-4 space-y-4">
        {/* Segmented Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1">
          {tabs.map(tab => {
            const isSelected = selectedTab === tab;
            return (
              <button
                key={tab}
                onClick={() => setSelectedTab(tab)}
                className={`px-5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer whitespace-nowrap shadow-2xs ${
                  isSelected
                    ? 'bg-[#0f3b35] text-white'
                    : 'bg-[#e2e8e6] text-[#3c6057] hover:bg-[#d5dedb]'
                }`}
              >
                {tab}
              </button>
            );
          })}
        </div>

        {/* LTO Coupons List matching My Dine-in Coupons */}
        {filteredPurchases.length > 0 ? (
          <div className="space-y-3.5 pt-1">
            {filteredPurchases.map((purchase: any) => {
              const orderId = purchase.orderId || purchase._id;
              const bizName = (purchase.business?.businessName || purchase.deal?.business?.businessName || 'Restaurant').replace(/\+/g, ' ');
              const dealTitle = (purchase.deal?.title || purchase.title || 'Limited Time Offer').replace(/\+/g, ' ');
              const logo = purchase.deal?.image || purchase.business?.logo || '';

              return (
                <div
                  key={purchase._id || orderId}
                  onClick={() => handleCouponClick(purchase)}
                  className="bg-white rounded-3xl p-4 border border-gray-100 shadow-soft flex items-center justify-between gap-3.5 cursor-pointer hover:shadow-md transition-all active:scale-[0.99]"
                >
                  <div className="flex items-center gap-3.5 min-w-0 flex-1">
                    {/* Merchant Image / Logo */}
                    <div className="w-14 h-14 rounded-2xl overflow-hidden bg-gray-100 shrink-0 border border-gray-100 shadow-2xs flex items-center justify-center">
                      <ImageWithFallback
                        src={logo}
                        alt={bizName}
                        className="w-full h-full object-cover"
                        fallbackType="logo"
                      />
                    </div>

                    {/* Merchant & Deal Details */}
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-gray-500 truncate">
                        {bizName}
                      </p>
                      <h3 className="font-extrabold text-sm text-gray-900 truncate mt-0.5">
                        {dealTitle}
                      </h3>
                      {orderId && (
                        <p className="text-[10px] font-mono text-gray-400 mt-0.5">
                          ID: {orderId}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: Status Badge & QR Icon */}
                  <div className="flex flex-col items-end gap-1.5 shrink-0">
                    {getStatusBadge(purchase)}
                    <span className="text-[10px] font-bold text-[#0e373b] flex items-center gap-1 opacity-75">
                      <QrCode className="w-3 h-3" /> View QR
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="bg-white rounded-3xl p-8 border border-gray-100 shadow-soft text-center space-y-3 mt-4">
            <div className="w-14 h-14 rounded-full bg-[#e2f4e9] text-[#049c54] flex items-center justify-center mx-auto shadow-2xs">
              <Gift className="w-7 h-7" />
            </div>
            <h3 className="font-extrabold text-base text-gray-900">
              No {selectedTab !== 'All' ? selectedTab.toLowerCase() : ''} LTO offers
            </h3>
            <p className="text-xs text-gray-500 max-w-xs mx-auto">
              Claim exclusive limited-time offers and flash deals at partner restaurants to save big on your bill.
            </p>
            <button
              onClick={() => setCurrentView('lto')}
              className="mt-2 bg-[#0e373b] hover:bg-[#144b50] text-white font-extrabold text-xs px-6 py-3 rounded-2xl shadow-md transition-all active:scale-95 cursor-pointer"
            >
              Explore LTO Deals
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

