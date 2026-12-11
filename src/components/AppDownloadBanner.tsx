import React from 'react';
import zoobbiLogo from '../assets/logo.jpg';

export const AppDownloadBanner: React.FC = () => {
  return (
    <div className="sticky top-0 left-0 right-0 bg-white/95 backdrop-blur-md border-b border-gray-100 px-4 py-2.5 z-40 flex items-center justify-between shadow-xs">
      <div className="flex items-center space-x-2.5 min-w-0">
        <div className="w-8 h-8 rounded-lg overflow-hidden shrink-0 border border-gray-100 shadow-2xs">
          <img src={zoobbiLogo} alt="Zoobbi" className="w-full h-full object-cover" />
        </div>
        <div className="flex flex-col min-w-0">
          <span className="text-[9px] font-extrabold text-gray-400 uppercase tracking-widest leading-none mb-0.5">
            Get the App
          </span>
          <span className="text-sm font-black text-[#0e373b] leading-tight truncate">
            Zoobbi
          </span>
        </div>
      </div>

      <div className="flex items-center space-x-2 shrink-0">
        {/* Apple App Store */}
        <a
          href="https://apps.apple.com/in/app/zoobbi/id6760215289"
          target="_blank"
          rel="noopener noreferrer"
          className="bg-black hover:bg-gray-800 text-white p-2 rounded-xl transition-transform active:scale-95 shadow-sm flex items-center justify-center cursor-pointer"
          aria-label="Download on Apple App Store"
          title="Download on Apple App Store"
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 384 512">
            <path d="M318.7 268.7c-.2-36.7 16.4-64.4 50-84.8-18.8-26.9-47.2-41.7-84.7-44.6-35.5-2.8-74.3 21.8-88.5 21.8-11.4 0-51.1-20.8-83.6-20.8-42.3 0-112.9 33.6-112.9 125.7 0 54.3 12.6 113.8 32 169.5 13.9 40.5 40.5 83.1 82.5 83.1 36.5 0 46.5-23.3 88.5-23.3 42 0 51.1 23.3 88.5 23.3 42.5 0 69.4-42.6 82.5-83.1 11.4-23.4 15.6-34.9 15.6-35.2-.2-.2-53-20.8-53-81.6zM276.4 88.4c20.3-24.3 33.8-57.9 30.1-91.5-29.2 1.2-64.5 19.3-85.5 43.6-18.7 21.4-35.1 55.4-31.3 88 32.7 2.6 66.4-15.8 86.7-40.1z" />
          </svg>
        </a>

        {/* Google Play Store */}
        <a
          href="https://play.google.com/store/apps/details?id=com.zoobbi.user"
          target="_blank"
          rel="noopener noreferrer"
          className="bg-black hover:bg-gray-800 text-white p-2 rounded-xl transition-transform active:scale-95 shadow-sm flex items-center justify-center cursor-pointer"
          aria-label="Get it on Google Play"
          title="Get it on Google Play"
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 512 512">
            <path d="M325.3 234.3L104.6 13l280.8 161.2-60.1 60.1zM47 0C34 6.8 25.3 19.2 25.3 35.3v441.3c0 16.1 8.7 28.5 21.7 35.3l256.6-256L47 0zm425.2 225.6l-58.9-34.1-65.7 64.5 65.7 64.5 60.1-34.1c18-14.3 18-46.5-1.2-60.8zM104.6 499l280.8-161.2-60.1-60.1L104.6 499z" />
          </svg>
        </a>
      </div>
    </div>
  );
};
