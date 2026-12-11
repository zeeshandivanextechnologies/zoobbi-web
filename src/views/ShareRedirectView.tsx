import React, { useEffect, useState } from 'react';

export const ShareRedirectView: React.FC = () => {
  const [targetType, setTargetType] = useState<string>('deal');
  const [targetId, setTargetId] = useState<string>('');
  const [referralCode, setReferralCode] = useState<string>('');
  const [deviceOS, setDeviceOS] = useState<'android' | 'ios' | 'desktop'>('desktop');
  const [statusText, setStatusText] = useState<string>('Opening Zoobbi App...');

  const PLAY_STORE_URL = 'https://play.google.com/store/apps/details?id=com.zoobbi.user';
  const APP_STORE_URL = 'https://apps.apple.com/app/zoobbi/id6742516482';

  useEffect(() => {
    // 1. Parse URL Parameters
    const params = new URLSearchParams(window.location.search);
    let type = params.get('type') || 'deal';
    let id = params.get('id') || '';
    let code = params.get('code') || '';

    // Handle path-based routing e.g. /share/business/123 or /business/123
    const pathParts = window.location.pathname.split('/').filter(Boolean);
    if (pathParts.length >= 2) {
      if (pathParts[0] === 'share' && pathParts.length >= 3) {
        type = pathParts[1];
        id = pathParts[2];
      } else if (['business', 'deal', 'offer'].includes(pathParts[0])) {
        type = pathParts[0];
        id = pathParts[1];
      }
    }

    setTargetType(type);
    setTargetId(id);
    setReferralCode(code);

    // 2. Detect Device OS
    const userAgent = navigator.userAgent || navigator.vendor || (window as any).opera || '';
    const isAndroid = /android/i.test(userAgent);
    const isIOS = /iPad|iPhone|iPod/.test(userAgent) && !(window as any).MSStream;

    let os: 'android' | 'ios' | 'desktop' = 'desktop';
    if (isAndroid) os = 'android';
    else if (isIOS) os = 'ios';
    setDeviceOS(os);

    // 3. Construct Deep Link Custom Scheme
    const customScheme = `zoobbi://share?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}${code ? `&code=${encodeURIComponent(code)}` : ''}`;

    if (isAndroid || isIOS) {
      setStatusText('Attempting to open Zoobbi app...');
      const startTime = Date.now();

      // Trigger app launch
      window.location.href = customScheme;

      // Fallback Timer: If app is not installed, user stays on page -> redirect to App Store / Play Store
      const timer = setTimeout(() => {
        if (Date.now() - startTime < 2500) {
          setStatusText('Redirecting to App Store...');
          if (isAndroid) {
            window.location.href = PLAY_STORE_URL;
          } else if (isIOS) {
            window.location.href = APP_STORE_URL;
          }
        }
      }, 2000);

      return () => clearTimeout(timer);
    } else {
      setStatusText('View on your mobile device');
    }
  }, []);

  const getTargetTitle = () => {
    switch (targetType) {
      case 'business':
        return 'Store Profile on Zoobbi';
      case 'deal':
      case 'normal_deal':
        return 'Exclusive Deal on Zoobbi';
      case 'exclusive_offer':
        return 'Special Exclusive Offer';
      case 'referral':
        return 'Friend Referral Discount';
      default:
        return 'Zoobbi Experience';
    }
  };

  const getCustomSchemeUrl = () => {
    return `zoobbi://share?type=${encodeURIComponent(targetType)}&id=${encodeURIComponent(targetId)}${referralCode ? `&code=${encodeURIComponent(referralCode)}` : ''}`;
  };

  const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(window.location.href)}`;

  return (
    <div className="min-h-screen bg-gradient-to-b from-orange-50 via-white to-gray-50 flex flex-col items-center justify-center p-6 text-gray-900 font-sans">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl border border-orange-100 p-8 text-center flex flex-col items-center relative overflow-hidden">
        {/* Decorative background glow */}
        <div className="absolute -top-16 -right-16 w-32 h-32 bg-orange-200/50 rounded-full blur-2xl pointer-events-none"></div>
        <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-orange-300/30 rounded-full blur-2xl pointer-events-none"></div>

        {/* Logo */}
        <div className="w-20 h-20 bg-gradient-to-tr from-orange-500 to-amber-400 rounded-2xl flex items-center justify-center shadow-lg shadow-orange-500/20 mb-6 text-white text-3xl font-black tracking-wider">
          Z
        </div>

        {/* Title */}
        <h1 className="text-2xl font-bold text-gray-900 mb-2">{getTargetTitle()}</h1>
        <p className="text-sm text-gray-500 mb-6">{statusText}</p>

        {/* Action Button for Mobile */}
        {deviceOS !== 'desktop' && (
          <div className="w-full space-y-3 mb-6">
            <a
              href={getCustomSchemeUrl()}
              className="w-full block py-3.5 px-6 bg-gradient-to-r from-orange-500 to-amber-500 text-white font-semibold rounded-2xl shadow-md shadow-orange-500/30 hover:opacity-95 transition text-center"
            >
              Open in Zoobbi App
            </a>
            <div className="text-xs text-gray-400 font-medium">
              Don't have the app? Redirecting to store...
            </div>
          </div>
        )}

        {/* Store Redirect Buttons */}
        <div className="w-full pt-4 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-center gap-3">
          <a
            href={PLAY_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto px-4 py-2.5 bg-gray-900 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 hover:bg-black transition shadow-sm"
          >
            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
              <path d="M3,20.5V3.5C3,2.91 3.34,2.39 3.84,2.15L13.69,12L3.84,21.85C3.34,21.6 3,21.09 3,20.5M16.81,15.12L6.05,21.34L14.54,12.85L16.81,15.12M20.16,10.81C20.5,11.08 20.75,11.5 20.75,12C20.75,12.5 20.5,12.92 20.16,13.19L17.89,14.5L15.39,12L17.89,9.5L20.16,10.81M6.05,2.66L16.81,8.88L14.54,11.15L6.05,2.66Z" />
            </svg>
            Google Play
          </a>

          <a
            href={APP_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto px-4 py-2.5 bg-gray-900 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-2 hover:bg-black transition shadow-sm"
          >
            <svg className="w-5 h-5 fill-current" viewBox="0 0 24 24">
              <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.62-.76 1.05-1.81.93-2.87-.9.04-2.01.6-2.65 1.35-.58.67-1.09 1.75-.95 2.79 1.01.08 2.05-.51 2.67-1.27z" />
            </svg>
            App Store
          </a>
        </div>

        {/* Desktop QR Code */}
        {deviceOS === 'desktop' && (
          <div className="mt-6 pt-6 border-t border-gray-100 flex flex-col items-center">
            <p className="text-xs text-gray-500 mb-3">Scan QR code with your phone camera to open in app:</p>
            <div className="p-3 bg-gray-50 rounded-2xl border border-gray-200 shadow-inner">
              <img src={qrCodeUrl} alt="Scan QR Code" className="w-36 h-36 rounded-lg" />
            </div>
          </div>
        )}
      </div>

      <div className="mt-8 text-xs text-gray-400">
        &copy; {new Date().getFullYear()} Zoobbi. All rights reserved.
      </div>
    </div>
  );
};
