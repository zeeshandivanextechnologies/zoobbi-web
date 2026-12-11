import React, { useEffect, useState, useMemo } from 'react';
import { useApp } from '../context/AppContext';
import { ShoppingBag, ArrowRight, Minus } from 'lucide-react';
import { getUnifiedStoreOffers } from '../utils/cashbackUtils';

export const FloatingCartBar: React.FC = () => {
  const {
    cart,
    cartCount,
    cartTotal,
    currentView,
    openCartForRestaurant,
    selectedRestaurant,
    userCashbackPercent,
  } = useApp();
  const [animatePulse, setAnimatePulse] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);

  const isRestaurantScoped =
    currentView === 'restaurant-profile' ||
    currentView === 'restaurant-full-menu' ||
    currentView === 'restaurant-detail';

  const { displayCount, displayTotal, targetBizId } = useMemo(() => {
    if (isRestaurantScoped && selectedRestaurant?.id) {
      const bizItems = cart.filter(c => c.restaurantId === selectedRestaurant.id);
      const count = bizItems.reduce((sum, i) => sum + i.quantity, 0);
      const total = bizItems.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);
      return { displayCount: count, displayTotal: total, targetBizId: selectedRestaurant.id };
    }
    const uniqueRestIds = Array.from(new Set(cart.map(c => c.restaurantId).filter(Boolean)));
    return {
      displayCount: cartCount,
      displayTotal: cartTotal,
      targetBizId: uniqueRestIds.length === 1 ? uniqueRestIds[0] : null,
    };
  }, [isRestaurantScoped, selectedRestaurant, cart, cartCount, cartTotal]);

  // Cashback progress banner inside bar (matches iOS FloatingCartBar.swift:12-34)
  const cashbackBanner = useMemo(() => {
    if (!isRestaurantScoped || !selectedRestaurant || displayCount === 0) return null;

    const allOffers = [
      ...(selectedRestaurant.storeOffers?.filter(o => o && o.isActive !== false) || []),
      ...(selectedRestaurant.storeOffer && selectedRestaurant.storeOffer.isActive !== false
        ? [selectedRestaurant.storeOffer]
        : []),
    ];
    const bizOffer = allOffers.find(o => {
      const t = (o.offerType || '').toUpperCase();
      const title = (o.title || '').toLowerCase();
      return (
        (t === 'CASHBACK' || t === 'DISCOUNT' || title.includes('cashback')) &&
        t !== 'DINE_IN' &&
        t !== 'DINE-IN'
      );
    });
    if (!bizOffer) return null;

    const minSpend = parseFloat(String(bizOffer.minSpend || '0').replace(/[^0-9.]/g, '')) || 0;
    if (minSpend <= 0) return null;

    const unified = getUnifiedStoreOffers(
      selectedRestaurant.storeOffers,
      selectedRestaurant.storeOffer,
      userCashbackPercent,
      selectedRestaurant.id
    );
    const unifiedCb = unified.find(o => {
      const t = (o.offerType || '').toUpperCase();
      const title = (o.title || '').toLowerCase();
      return (
        (t === 'CASHBACK' || t === 'DISCOUNT' || title.includes('cashback')) &&
        t !== 'DINE_IN' &&
        t !== 'DINE-IN'
      );
    });
    const rawDisc = (unifiedCb?.discountValue || bizOffer.discountValue || '').trim();
    if (!rawDisc) return null;
    const discountVal = rawDisc.includes('%') || rawDisc.startsWith('$') ? rawDisc : `${rawDisc}%`;

    const diff = minSpend - displayTotal;
    const isUnlocked = diff <= 0.001;
    const avgPrice = displayCount > 0 ? displayTotal / displayCount : 10;
    const effectiveAvg = avgPrice > 0 ? avgPrice : 10;
    const itemsNeeded = Math.max(1, Math.ceil(diff / effectiveAvg));

    return {
      isUnlocked,
      text: isUnlocked
        ? `🎉 ${discountVal} Cashback unlocked on this order!`
        : `⚡ Add ${itemsNeeded} more item${itemsNeeded > 1 ? 's' : ''} ($${diff.toFixed(2)} more) to get ${discountVal} cashback`,
    };
  }, [isRestaurantScoped, selectedRestaurant, displayCount, displayTotal, userCashbackPercent]);

  // Trigger pulse animation whenever displayCount changes
  useEffect(() => {
    if (displayCount > 0) {
      setAnimatePulse(true);
      const timer = setTimeout(() => setAnimatePulse(false), 600);
      return () => clearTimeout(timer);
    }
  }, [displayCount]);

  // Expand automatically when displayCount grows
  useEffect(() => {
    if (displayCount > 0) {
      setIsMinimized(false);
    }
  }, [displayCount]);

  const allowedViews = ['home', 'restaurant-profile', 'restaurant-full-menu', 'restaurant-detail'];
  if (displayCount === 0 || !allowedViews.includes(currentView)) return null;

  return (
    <div className={`fixed ${currentView === 'restaurant-detail' ? 'bottom-[140px]' : 'bottom-[76px]'} left-1/2 -translate-x-1/2 w-full max-w-[400px] px-4 pointer-events-none z-50 animate-fade-in`}>
      {isMinimized ? (
        <div className="flex justify-end pointer-events-auto">
          <button
            onClick={() => setIsMinimized(false)}
            className="relative w-12 h-12 rounded-full bg-[#0e373b] hover:bg-[#144b50] border-2 border-[#185d64] shadow-[0_8px_25px_rgba(14,55,59,0.5)] flex items-center justify-center transition-all duration-300 cursor-pointer active:scale-95 hover:scale-105"
            title="Expand Cart Details"
          >
            <ShoppingBag className="w-5 h-5 text-emerald-400 animate-pulse" />
            <span className="absolute -top-1 -right-1 bg-red-500 text-white font-extrabold text-[10px] w-5 h-5 rounded-full flex items-center justify-center border border-[#0e373b] shadow-sm">
              {displayCount}
            </span>
          </button>
        </div>
      ) : (
        <div
          className={`w-full bg-[#0e373b] text-white px-4 py-2.5 rounded-[22px] shadow-[0_8px_30px_rgba(14,55,59,0.35)] border border-[#185d64] transition-all duration-300 pointer-events-auto ${
            animatePulse ? 'scale-[1.03] ring-4 ring-[#0e373b]/30' : ''
          }`}
        >
          {/* Cashback Progress Banner (matching iOS FloatingCartBar) */}
          {cashbackBanner && (
            <div
              onClick={() => openCartForRestaurant(targetBizId)}
              className="w-full mb-2 py-1 px-2.5 rounded-lg bg-white/12 text-center cursor-pointer"
            >
              <p
                className={`text-[11px] font-bold truncate ${
                  cashbackBanner.isUnlocked ? 'text-[#a3e635]' : 'text-[#fde68a]'
                }`}
              >
                {cashbackBanner.text}
              </p>
            </div>
          )}

          <div className="flex items-center justify-between gap-2">
            {/* Left Side: Icon & Details */}
            <div
              onClick={() => openCartForRestaurant(targetBizId)}
              className="flex items-center gap-3 cursor-pointer flex-1 min-w-0"
            >
              <div className="relative w-10 h-10 rounded-full bg-white/15 flex items-center justify-center shrink-0">
                <ShoppingBag className="w-5 h-5 text-[#10b981]" />
                <span className="absolute -top-0.5 -right-0.5 bg-[#ef4444] text-white font-extrabold text-[10px] w-4.5 h-4.5 rounded-full flex items-center justify-center border border-[#0e373b]">
                  {displayCount}
                </span>
              </div>

              <div className="text-left min-w-0">
                <p className="text-[11px] uppercase tracking-wider font-extrabold text-[#a3e635] leading-tight">
                  {displayCount} {displayCount === 1 ? 'ITEM ADDED' : 'ITEMS ADDED'}
                </p>
                <p className="text-base font-extrabold text-white leading-tight truncate">
                  ${displayTotal.toFixed(2)}
                </p>
              </div>
            </div>

            {/* Right Side: Action Button & Minimize */}
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => openCartForRestaurant(targetBizId)}
                className="flex items-center gap-1.5 bg-[#1e4d52] hover:bg-[#256066] px-3.5 py-2 rounded-full font-bold text-xs text-white transition-colors cursor-pointer"
              >
                <span>View Cart</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              <button
                onClick={() => setIsMinimized(true)}
                title="Minimize Cart Bar"
                className="w-7 h-7 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer text-white/80 hover:text-white transition-colors"
              >
                <Minus className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
