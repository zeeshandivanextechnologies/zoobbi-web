import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { 
  ArrowLeft, Wallet, CheckCircle2, Plus, Minus, Tag, 
  Sparkles, Zap, ShoppingCart, RefreshCw, ChevronDown, ChevronUp
} from 'lucide-react';

export const CashbackWalletView: React.FC = () => {
  const { 
    cashbackBalance, 
    cashbackHistory, 
    fetchCashbackWallet, 
    setCurrentView,
    token,
    isLoggedIn,
    user
  } = useApp();

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [expandedItems, setExpandedItems] = useState<{ [key: string]: boolean }>({});

  const displayedCashback = Math.max(cashbackBalance, typeof user?.cashbackBalance === 'number' ? user.cashbackBalance : 0);

  useEffect(() => {
    if (isLoggedIn && token) {
      setIsLoading(true);
      fetchCashbackWallet().finally(() => setIsLoading(false));
    }
  }, [isLoggedIn, token]);

  const toggleExpand = (id: string) => {
    setExpandedItems(prev => ({
      ...prev,
      [id]: !prev[id]
    }));
  };

  const handleDone = () => {
    setCurrentView('profile');
  };

  return (
    <div className="min-h-screen bg-[#f8fafb] pb-28 animate-fade-in text-gray-800">
      {/* Top Header */}
      <div className="sticky top-0 z-20 bg-[#f8fafb]/95 backdrop-blur-md px-5 pt-5 pb-3 border-b border-gray-100 shadow-2xs flex items-center justify-between">
        <button
          onClick={handleDone}
          className="w-10 h-10 rounded-full bg-[#e8f1ec] text-[#1b3b36] hover:bg-[#d8e6de] flex items-center justify-center transition-colors active:scale-95 cursor-pointer shadow-2xs"
          aria-label="Back to profile"
        >
          <ArrowLeft className="w-5 h-5 stroke-[2.5]" />
        </button>

        <h1 className="text-lg font-extrabold text-gray-900 tracking-tight">
          My Cashback
        </h1>

        <button
          onClick={handleDone}
          className="text-sm font-bold text-[#0e373b] hover:text-[#144b50] px-2.5 py-1.5 rounded-lg transition-colors cursor-pointer"
        >
          Done
        </button>
      </div>

      <div className="px-5 pt-4 space-y-6">
        {/* 1. Available Cashback Balance Card (Matching iOS screenshot) */}
        <div className="rounded-[24px] p-5 bg-gradient-to-br from-[#0e373b] via-[#114348] to-[#144b50] text-white shadow-lg relative overflow-hidden space-y-4">
          <div className="flex items-start justify-between">
            <div className="space-y-1">
              <span className="text-xs font-semibold text-white/80 tracking-wide uppercase">
                Available Cashback Balance
              </span>
              <h2 className="text-4xl font-black text-white tracking-tight">
                ${displayedCashback.toFixed(2)}
              </h2>
            </div>

            <div className="w-13 h-13 rounded-full bg-white/15 backdrop-blur-md flex items-center justify-center shadow-inner border border-white/20">
              <Wallet className="w-7 h-7 text-[#a3e635]" />
            </div>
          </div>

          <div className="border-t border-white/20 pt-3 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#a3e635] shrink-0" />
            <p className="text-xs font-medium text-white/90">
              Automatic discount ready for your next checkout
            </p>
          </div>
        </div>

        {/* 2. Cashback Activity Section */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-extrabold text-[#002124] tracking-tight">
              Cashback Activity
            </h2>
            {isLoading && (
              <RefreshCw className="w-4 h-4 animate-spin text-[#0e373b]" />
            )}
          </div>

          {!isLoggedIn ? (
            <div className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-soft text-center space-y-3">
              <div className="w-12 h-12 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <Wallet className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-sm font-extrabold text-gray-900">Sign in to view your Cashback</h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  Access your live cashback balance, earned savings, and transaction history.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCurrentView('login')}
                className="bg-[#0e373b] hover:bg-[#144b50] text-white font-extrabold text-xs px-6 py-2.5 rounded-xl shadow-xs transition-all active:scale-95 cursor-pointer"
              >
                Sign In / Register
              </button>
            </div>
          ) : cashbackHistory && cashbackHistory.length > 0 ? (
            <div className="bg-white rounded-[24px] p-4 border border-gray-100 shadow-soft divide-y divide-gray-100">
              {cashbackHistory.map((item, idx) => {
                const isEarned = (item.type || 'EARNED').toUpperCase() === 'EARNED' || (item.type || '').toUpperCase() === 'CREDIT';
                const itemId = item.id || `hist_${idx}`;
                const hasBreakdown = item.itemsBreakdown && item.itemsBreakdown.length > 0;
                const isExpanded = expandedItems[itemId] !== false; // Default expanded for rich visibility

                return (
                  <div key={itemId} className={`py-3.5 ${idx === 0 ? 'pt-1' : ''} ${idx === cashbackHistory.length - 1 ? 'pb-1' : ''} space-y-3`}>
                    {/* Header line */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                          isEarned ? 'bg-[#ecfdf5] text-[#059669]' : 'bg-[#fef2f2] text-[#dc2626]'
                        }`}>
                          {isEarned ? <Plus className="w-4 h-4 stroke-[3]" /> : <Minus className="w-4 h-4 stroke-[3]" />}
                        </div>

                        <div className="min-w-0 flex-1">
                          <h4 className="font-extrabold text-xs text-gray-900 truncate">
                            {item.description || (isEarned ? 'Earned Cashback' : 'Cashback Used')}
                          </h4>
                          <p className="text-[11px] text-gray-500 font-medium truncate">
                            {item.businessName || 'Zoobbi Merchant Partner'}
                          </p>
                          {item.date && (
                            <p className="text-[10px] text-gray-400 font-medium">
                              {item.date}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span className={`font-black text-sm ${isEarned ? 'text-[#059669]' : 'text-[#dc2626]'}`}>
                          {isEarned ? `+$${item.amount.toFixed(2)}` : `-$${item.amount.toFixed(2)}`}
                        </span>
                      </div>
                    </div>

                    {/* Itemized Cashback Breakdown matching Mobile App */}
                    {hasBreakdown && (
                      <div className="pl-12">
                        <div className="bg-[#f8fafc] rounded-2xl p-3 border border-gray-100 space-y-2">
                          <button
                            type="button"
                            onClick={() => toggleExpand(itemId)}
                            className="w-full flex items-center justify-between text-[10px] font-black uppercase tracking-wider text-gray-500 cursor-pointer hover:text-gray-700 transition-colors"
                          >
                            <span className="flex items-center gap-1">
                              <Tag className="w-3 h-3 text-[#0e373b]" />
                              Item Cashback Breakdown
                            </span>
                            {isExpanded ? (
                              <ChevronUp className="w-3.5 h-3.5 text-gray-400" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5 text-gray-400" />
                            )}
                          </button>

                          {isExpanded && (
                            <div className="divide-y divide-gray-100/80 pt-1 space-y-1.5">
                              {item.itemsBreakdown?.map((bItem) => (
                                <div key={bItem.id} className="pt-1.5 flex items-center justify-between text-[11px]">
                                  <div className="min-w-0 pr-2">
                                    <p className="font-bold text-gray-800 truncate">
                                      {bItem.quantity}x {bItem.title}
                                    </p>
                                    <p className="text-[10px] text-gray-400">
                                      Price: ${bItem.price.toFixed(2)}
                                    </p>
                                  </div>

                                  <span className={`font-black shrink-0 px-2 py-0.5 rounded-full text-[10px] ${
                                    isEarned ? 'bg-[#ecfdf5] text-[#059669]' : 'bg-[#fef2f2] text-[#dc2626]'
                                  }`}>
                                    {isEarned ? `+$${bItem.cashbackEarned.toFixed(2)} earned` : `-$${bItem.cashbackEarned.toFixed(2)} applied`}
                                  </span>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="bg-white rounded-[24px] p-6 border border-gray-100 shadow-soft text-center space-y-2">
              <div className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
                <Wallet className="w-5 h-5" />
              </div>
              <p className="text-xs font-bold text-gray-800">No cashback transactions yet</p>
              <p className="text-[11px] text-gray-400 max-w-xs mx-auto">
                Earn instant cashback when ordering qualifying deals and restaurant offers!
              </p>
            </div>
          )}
        </div>

        {/* 3. How Cashback Wallet Works */}
        <div className="bg-white rounded-[24px] p-5 border border-gray-100 shadow-soft space-y-4">
          <h2 className="text-sm font-black text-gray-900 tracking-tight">
            How Cashback Wallet Works
          </h2>

          <div className="space-y-3 text-xs">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#ecfdf5] text-[#059669] flex items-center justify-center shrink-0 font-bold">
                <Zap className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-extrabold text-gray-900">Earn On Every Eligible Deal</h4>
                <p className="text-gray-500 text-[11px] leading-relaxed mt-0.5">
                  Claim cashback deals and restaurant store offers to earn instant wallet credit.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#f5f3ff] text-[#7c3aed] flex items-center justify-center shrink-0 font-bold">
                <ShoppingCart className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-extrabold text-gray-900">Apply Directly At Checkout</h4>
                <p className="text-gray-500 text-[11px] leading-relaxed mt-0.5">
                  Use your accumulated balance to cheap out and deduct cash right off your orders.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-[#fff7ed] text-[#ea580c] flex items-center justify-center shrink-0 font-bold">
                <Sparkles className="w-4 h-4" />
              </div>
              <div>
                <h4 className="font-extrabold text-gray-900">100% Real Money Savings</h4>
                <p className="text-gray-500 text-[11px] leading-relaxed mt-0.5">
                  No minimum points lock. Every dollar earned is real purchasing power in the app.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 4. Explore Cashback Deals Button */}
        <button
          onClick={() => setCurrentView('home')}
          className="w-full bg-[#0e373b] hover:bg-[#144b50] text-white rounded-2xl py-4 px-6 flex items-center justify-center gap-2 font-extrabold text-sm shadow-md transition-all active:scale-[0.98] cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#a3e635]" />
          <span>Explore Cashback Deals</span>
        </button>
      </div>
    </div>
  );
};
