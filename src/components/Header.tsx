import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { MapPin, ChevronDown, Heart, Search, X, Navigation } from 'lucide-react';

export const Header: React.FC = () => {
  const { 
    location, 
    setLocation, 
    locations, 
    detectCurrentLocation, 
    isDetectingLocation, 
    favoriteItemIds, 
    searchQuery, 
    setSearchQuery, 
    setCurrentView,
    showToast
  } = useApp();
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);

  const handleFavoriteClick = () => {
    setCurrentView('favorites');
  };

  return (
    <header className="sticky top-0 bg-[#f8fafb] z-20 px-5 py-3.5 flex justify-between items-center border-b border-gray-100/60">
      {/* Location Dropdown */}
      <div className="relative">
        <button 
          onClick={() => setIsLocationOpen(!isLocationOpen)}
          className="flex items-center gap-1.5 group cursor-pointer"
          aria-label="Select location"
        >
          <MapPin className="text-[#0e373b] w-5 h-5 fill-[#0e373b]/10" />
          <span className="font-extrabold text-[19px] tracking-tight text-gray-900 group-hover:text-[#0e373b] transition-colors">
            {isDetectingLocation ? 'Detecting...' : location}
          </span>
          <ChevronDown className="w-4 h-4 text-gray-400 group-hover:text-gray-700 transition-colors" />
        </button>

        {/* Location Dropdown Menu */}
        {isLocationOpen && (
          <div className="absolute top-full left-0 mt-2 w-52 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-30 animate-fade-in">
            <button
              onClick={() => {
                detectCurrentLocation();
                setIsLocationOpen(false);
                showToast('Detecting current location...');
              }}
              className="w-full text-left px-4 py-2.5 text-xs font-bold text-[#0e373b] flex items-center gap-2 border-b border-gray-100 hover:bg-[#0e373b]/5 transition-colors"
            >
              <Navigation className="w-3.5 h-3.5 fill-[#0e373b]/20" />
              <span>{isDetectingLocation ? 'Detecting Location...' : 'Use Current Location'}</span>
            </button>
            <div className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">Select City</div>
            {locations.map(loc => (
              <button
                key={loc}
                onClick={() => {
                  setLocation(loc);
                  setIsLocationOpen(false);
                }}
                className={`w-full text-left px-4 py-2 text-sm font-semibold flex items-center justify-between hover:bg-gray-50 transition-colors ${
                  location === loc ? 'text-[#0e373b] bg-[#0e373b]/5' : 'text-gray-700'
                }`}
              >
                <span>{loc}</span>
                {location === loc && <span className="w-2 h-2 rounded-full bg-[#0e373b]" />}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Search Input Bar (When Active) */}
      {isSearchOpen ? (
        <div className="flex-1 ml-4 flex items-center bg-white rounded-full border border-[#0e373b]/30 px-3 py-1.5 shadow-sm animate-fade-in">
          <Search className="w-4 h-4 text-[#0e373b] shrink-0 mr-2" />
          <input
            type="text"
            placeholder="Search food, restaurants..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            autoFocus
            className="w-full text-sm bg-transparent outline-none text-gray-800 placeholder:text-gray-400"
          />
          <button 
            onClick={() => {
              setIsSearchOpen(false);
              setSearchQuery('');
            }}
            className="p-1 text-gray-400 hover:text-gray-600"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : (
        /* Action Icon Buttons */
        <div className="flex items-center gap-3">
          <button 
            onClick={handleFavoriteClick}
            aria-label="Favorites" 
            className="relative w-[42px] h-[42px] rounded-full bg-white shadow-[0_4px_20px_rgba(0,0,0,0.05)] flex justify-center items-center text-red-500 hover:bg-gray-50 transition-all border border-gray-100 active:scale-95"
          >
            <Heart className={`w-5 h-5 ${favoriteItemIds.length > 0 ? 'fill-red-500 text-red-500' : 'text-gray-400'}`} />
            {favoriteItemIds.length > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white font-extrabold text-[10px] w-5 h-5 rounded-full flex items-center justify-center border-2 border-white shadow-sm">
                {favoriteItemIds.length}
              </span>
            )}
          </button>
          
          <button 
            onClick={() => setIsSearchOpen(true)}
            aria-label="Search" 
            className="w-[42px] h-[42px] rounded-full bg-white shadow-[0_4px_20px_rgba(0,0,0,0.05)] flex justify-center items-center text-[#0e373b] hover:bg-gray-50 transition-all border border-gray-100 active:scale-95"
          >
            <Search className="w-5 h-5 text-[#0e373b]" />
          </button>
        </div>
      )}
    </header>
  );
};
