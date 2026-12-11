import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { QrCode, Flashlight, Upload, Sparkles, CheckCircle2 } from 'lucide-react';

export const QRScanView: React.FC = () => {
  const { setCurrentView, setSelectedRestaurantId, showToast } = useApp();
  const [flashOn, setFlashOn] = useState(false);
  const [scanning, setScanning] = useState(true);

  const handleSimulateScan = (restaurantId: string) => {
    setScanning(false);
    showToast('QR Code Scanned Successfully!');
    setTimeout(() => {
      setSelectedRestaurantId(restaurantId);
      setCurrentView('restaurant-profile');
    }, 1200);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-5 flex flex-col justify-between pb-28 animate-fade-in">
      {/* Top Header */}
      <div className="text-center pt-4">
        <h1 className="text-xl font-extrabold tracking-tight">Scan Table QR</h1>
        <p className="text-xs text-gray-400 mt-1">Point your camera at the restaurant table QR code</p>
      </div>

      {/* Simulated Viewfinder */}
      <div className="relative w-64 h-64 mx-auto my-8 flex items-center justify-center">
        {/* Frame Corners */}
        <div className="absolute top-0 left-0 w-10 h-10 border-t-4 border-l-4 border-primary rounded-tl-2xl" />
        <div className="absolute top-0 right-0 w-10 h-10 border-t-4 border-r-4 border-primary rounded-tr-2xl" />
        <div className="absolute bottom-0 left-0 w-10 h-10 border-b-4 border-l-4 border-primary rounded-bl-2xl" />
        <div className="absolute bottom-0 right-0 w-10 h-10 border-b-4 border-r-4 border-primary rounded-br-2xl" />

        {/* Laser Scanner animation line */}
        {scanning ? (
          <div className="w-full h-1 bg-gradient-to-r from-transparent via-emerald-400 to-transparent absolute top-0 animate-[pulse_2s_ease-in-out_infinite]" />
        ) : (
          <div className="flex flex-col items-center gap-2 text-emerald-400 animate-fade-in">
            <CheckCircle2 className="w-12 h-12" />
            <span className="font-bold text-sm">Table #5 Recognized!</span>
          </div>
        )}

        <div className="text-center text-gray-500 text-xs flex flex-col items-center">
          <QrCode className="w-16 h-16 opacity-30 mb-2" />
          <span>Align QR inside frame</span>
        </div>
      </div>

      {/* Flashlight & Upload controls */}
      <div className="flex justify-center gap-6 mb-6">
        <button 
          onClick={() => {
            setFlashOn(!flashOn);
            showToast(flashOn ? 'Flashlight OFF' : 'Flashlight ON');
          }}
          className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
            flashOn ? 'bg-amber-400 text-slate-900 shadow-lg' : 'bg-slate-800 text-white hover:bg-slate-700'
          }`}
        >
          <Flashlight className="w-5 h-5" />
        </button>

        <button 
          onClick={() => showToast('Select QR image from gallery')}
          className="w-12 h-12 rounded-full bg-slate-800 text-white flex items-center justify-center hover:bg-slate-700 transition-colors"
        >
          <Upload className="w-5 h-5" />
        </button>
      </div>

      {/* Quick Demo Options */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-center">
        <p className="text-xs font-semibold text-gray-400 mb-3 flex items-center justify-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          <span>Try Quick Demo QR Scan</span>
        </p>

        <div className="grid grid-cols-2 gap-2">
          <button 
            onClick={() => handleSimulateScan('bhog-indian-food')}
            className="bg-primary hover:bg-primary-light text-white font-bold text-xs py-2.5 px-3 rounded-xl transition-all"
          >
            Scan Bhog Indian Food
          </button>
          <button 
            onClick={() => handleSimulateScan('yes-restaurant')}
            className="bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs py-2.5 px-3 rounded-xl transition-all"
          >
            Scan Yes Cafe
          </button>
        </div>
      </div>
    </div>
  );
};
