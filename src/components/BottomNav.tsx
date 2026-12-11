import React from 'react';
import { useApp } from '../context/AppContext';
import { Home, ShoppingCart, User, Gift } from 'lucide-react';
import type { ViewMode } from '../types';

export const BottomNav: React.FC = () => {
  const { currentView, setCurrentView, cartCount, setTargetCartRestaurantId } = useApp();

  const navItems: { id: ViewMode; label: string; icon: React.FC<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'lto', label: 'LTO', icon: Gift },
    { id: 'cart', label: 'Cart', icon: ShoppingCart },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  return (
    <nav className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-[400px] bg-white border-t border-gray-100 flex justify-around items-center h-[72px] pb-2 pt-1 px-4 z-30 shadow-[0_-4px_25px_rgba(0,0,0,0.04)]">
      {navItems.map((item) => {
        const Icon = item.icon;
        const isActive =
          currentView === item.id ||
          (item.id === 'home' && (currentView === 'restaurant-detail' || currentView === 'restaurant-profile' || currentView === 'restaurant-full-menu' || currentView === 'dine-in-qr' || currentView === 'favorites')) ||
          (item.id === 'lto' && (currentView === 'lto-detail' || currentView === 'lto-checkout' || currentView === 'lto-qr' || currentView === 'lto-favorites')) ||
          (item.id === 'profile' && (currentView === 'my-lto-offers' || currentView === 'dine-in-coupons' || currentView === 'cashback-wallet' || currentView === 'notifications'));

        return (
          <button
            key={item.id}
            onClick={() => {
              if (item.id === 'cart') {
                setTargetCartRestaurantId(null);
              }
              setCurrentView(item.id);
            }}
            className={`flex flex-col items-center justify-center min-w-[56px] transition-all ${
              isActive ? 'text-[#0e373b]' : 'text-gray-400 hover:text-[#0e373b]/70'
            }`}
          >
            <div className={`px-4 py-1.5 rounded-full transition-all mb-0.5 relative ${
              isActive ? 'bg-[#0e373b]/10 text-[#0e373b] scale-105' : 'bg-transparent'
            }`}>
              <Icon className="w-5 h-5" />
              {item.id === 'cart' && cartCount > 0 && (
                <span className="absolute -top-1 -right-1 bg-red-500 text-white font-extrabold text-[10px] w-4 h-4 rounded-full flex items-center justify-center shadow-xs">
                  {cartCount}
                </span>
              )}
            </div>
            <span className={`text-[11px] ${isActive ? 'font-bold text-[#0e373b]' : 'font-medium text-gray-400'}`}>
              {item.label}
            </span>
          </button>
        );
      })}
    </nav>
  );
};
