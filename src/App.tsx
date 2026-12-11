import React from 'react';
import { AppProvider, useApp } from './context/AppContext';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { FloatingCartBar } from './components/FloatingCartBar';
import { Toast } from './components/Toast';
import { AuthModal } from './components/AuthModal';
import { SplashScreen } from './components/SplashScreen';
import { AppDownloadBanner } from './components/AppDownloadBanner';

import { HomeView } from './views/HomeView';
import { RestaurantDetailView } from './views/RestaurantDetailView';
import { RestaurantProfileMenuView } from './views/RestaurantProfileMenuView';
import { RestaurantFullMenuView } from './views/RestaurantFullMenuView';
import { FavoritesView } from './views/FavoritesView';
import { CartCheckoutView } from './views/CartCheckoutView';
import { ProfileView } from './views/ProfileView';
import { LoginView } from './views/LoginView';
import { LTOOffersView } from './views/LTOOffersView';
import { LTOOfferDetailView } from './views/LTOOfferDetailView';
import { LTOCheckoutView } from './views/LTOCheckoutView';
import { LTOQRCodeView } from './views/LTOQRCodeView';
import { DineInQRView } from './views/DineInQRView';
import { MyDineInCouponsView } from './views/MyDineInCouponsView';
import { MyLTOOffersView } from './views/MyLTOOffersView';
import { CashbackWalletView } from './views/CashbackWalletView';
import { NotificationsView } from './views/NotificationsView';
const MainAppContent: React.FC = () => {
  const { currentView, showAuthModal, setShowAuthModal } = useApp();
  const scrollRef = React.useRef<HTMLDivElement>(null);
  const [showSplash, setShowSplash] = React.useState(() => {
    // If opening directly via share URL or business profile, skip splash for instant loading
    if (typeof window !== 'undefined') {
      const p = window.location.pathname;
      const s = window.location.search;
      if (p.includes('/share') || p.includes('/business') || s.includes('id=') || s.includes('type=')) {
        return false;
      }
    }
    return true;
  });

  // If user hits /share on web, cleanly normalize the browser URL to /web/?... without page reload
  React.useEffect(() => {
    if (typeof window !== 'undefined' && window.location.pathname.startsWith('/share')) {
      const search = window.location.search;
      try {
        window.history.replaceState(null, '', `/web/${search}`);
      } catch (_) {}
    }
  }, []);

  // Global drag & scroll protection: prevents accidental clicks on cards/items while scrolling or braking momentum scroll
  React.useEffect(() => {
    if (typeof window === 'undefined') return;

    let startX = 0;
    let startY = 0;
    let isDragging = false;
    let lastDragEndTime = 0;
    let lastScrollTime = 0;
    let isPointerDown = false;

    // Record scroll events across window and all nested scroll containers (capture phase)
    const onScroll = () => {
      lastScrollTime = Date.now();
    };

    // Touch events for mobile screens
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches && e.touches.length > 0) {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
        isDragging = false;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches && e.touches.length > 0) {
        const dx = Math.abs(e.touches[0].clientX - startX);
        const dy = Math.abs(e.touches[0].clientY - startY);
        // If movement exceeds 7px, this is a drag/scroll gesture, not a stationary tap
        if (dx > 7 || dy > 7) {
          isDragging = true;
        }
      }
    };

    const onTouchEnd = () => {
      if (isDragging) {
        lastDragEndTime = Date.now();
        setTimeout(() => {
          isDragging = false;
        }, 250);
      }
    };

    // Pointer/Mouse events for desktop and trackpad drag
    const onMouseDown = (e: MouseEvent) => {
      startX = e.clientX;
      startY = e.clientY;
      isPointerDown = true;
      isDragging = false;
    };

    const onMouseMove = (e: MouseEvent) => {
      if (isPointerDown) {
        const dx = Math.abs(e.clientX - startX);
        const dy = Math.abs(e.clientY - startY);
        if (dx > 7 || dy > 7) {
          isDragging = true;
        }
      }
    };

    const onMouseUp = () => {
      isPointerDown = false;
      if (isDragging) {
        lastDragEndTime = Date.now();
        setTimeout(() => {
          isDragging = false;
        }, 250);
      }
    };

    // Global capture-phase click handler: swallow any click that was triggered by dragging or braking a scroll
    const onClickCapture = (e: MouseEvent) => {
      const now = Date.now();
      const wasScrolling = (now - lastScrollTime) < 140; // Container was scrolling within the last 140ms
      const wasDragging = isDragging || ((now - lastDragEndTime) < 250); // Finger/pointer dragged more than threshold

      if (wasScrolling || wasDragging) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    };

    window.addEventListener('scroll', onScroll, { capture: true, passive: true });
    window.addEventListener('touchstart', onTouchStart, { capture: true, passive: true });
    window.addEventListener('touchmove', onTouchMove, { capture: true, passive: true });
    window.addEventListener('touchend', onTouchEnd, { capture: true, passive: true });
    window.addEventListener('mousedown', onMouseDown, { capture: true, passive: true });
    window.addEventListener('mousemove', onMouseMove, { capture: true, passive: true });
    window.addEventListener('mouseup', onMouseUp, { capture: true, passive: true });
    window.addEventListener('click', onClickCapture, { capture: true });

    return () => {
      window.removeEventListener('scroll', onScroll, { capture: true });
      window.removeEventListener('touchstart', onTouchStart, { capture: true });
      window.removeEventListener('touchmove', onTouchMove, { capture: true });
      window.removeEventListener('touchend', onTouchEnd, { capture: true });
      window.removeEventListener('mousedown', onMouseDown, { capture: true });
      window.removeEventListener('mousemove', onMouseMove, { capture: true });
      window.removeEventListener('mouseup', onMouseUp, { capture: true });
      window.removeEventListener('click', onClickCapture, { capture: true });
    };
  }, []);

  React.useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
    window.scrollTo(0, 0);
    if (typeof document !== 'undefined') {
      document.documentElement.scrollTop = 0;
      if (document.body) {
        document.body.scrollTop = 0;
      }
    }
  }, [currentView]);

  const renderCurrentView = () => {
    switch (currentView) {
      case 'home':
        return <HomeView />;
      case 'restaurant-detail':
        return <RestaurantDetailView />;
      case 'restaurant-profile':
        return <RestaurantProfileMenuView />;
      case 'restaurant-full-menu':
        return <RestaurantFullMenuView />;
      case 'favorites':
        return <FavoritesView isExclusive={false} />;
      case 'lto-favorites':
        return <FavoritesView isExclusive={true} />;
      case 'cart':
        return <CartCheckoutView />;
      case 'profile':
        return <ProfileView />;
      case 'notifications':
        return <NotificationsView />;
      case 'login':
        return <LoginView />;
      case 'lto':
        return <LTOOffersView />;
      case 'lto-detail':
        return <LTOOfferDetailView />;
      case 'lto-checkout':
        return <LTOCheckoutView />;
      case 'lto-qr':
        return <LTOQRCodeView />;
      case 'dine-in-qr':
        return <DineInQRView />;
      case 'dine-in-coupons':
        return <MyDineInCouponsView />;
      case 'my-lto-offers':
        return <MyLTOOffersView />;
      case 'cashback-wallet':
        return <CashbackWalletView />;
      default:
        return <HomeView />;
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafb] text-gray-900 flex justify-center items-start font-sans relative">
      <Toast />


      {/* Standard Mobile Phone Width Container (400px max width) */}
      <div className="w-full max-w-[400px] mx-auto h-[100dvh] max-h-[100dvh] bg-[#f8fafb] text-gray-900 flex flex-col relative shadow-md border-x border-gray-200/50 overflow-hidden">
        {/* Splash Screen — constrained to app width */}
        {showSplash && <SplashScreen onComplete={() => setShowSplash(false)} />}

        {/* Top App Download Banner (Play Store & App Store) */}
        {currentView !== 'login' && currentView !== 'dine-in-qr' && currentView !== 'lto-qr' && <AppDownloadBanner />}

        {/* Sticky Header only on Home */}
        {currentView === 'home' && <Header />}

        {/* Scrollable View Area */}
        <div ref={scrollRef} className="flex-1 overflow-y-auto relative no-scrollbar bg-[#f8fafb] overscroll-contain">
          {renderCurrentView()}
        </div>

        {/* Floating Cart Bar (Only appears on restaurant/menu pages when items added) */}
        <FloatingCartBar />

        {/* Fixed Bottom Navigation */}
        {currentView !== 'login' && currentView !== 'dine-in-qr' && currentView !== 'lto-qr' && <BottomNav />}
      </div>

      <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} />
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <MainAppContent />
    </AppProvider>
  );
}
