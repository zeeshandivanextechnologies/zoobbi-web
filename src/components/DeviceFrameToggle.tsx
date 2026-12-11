import React from 'react';
import { useApp } from '../context/AppContext';
import { Smartphone, Monitor, Sparkles } from 'lucide-react';

export const DeviceFrameToggle: React.FC = () => {
  const { isMobileFrame, setIsMobileFrame } = useApp();

  return (
    <div className="bg-slate-900 text-white px-4 py-2.5 flex items-center justify-between border-b border-slate-800 text-xs shadow-inner">
      <div className="flex items-center gap-2 font-semibold">
        <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
        <span className="bg-gradient-to-r from-emerald-400 to-teal-300 bg-clip-text text-transparent font-bold">
          Food Discovery & Restaurant Portal
        </span>
      </div>

      <div className="flex items-center gap-2">
        <span className="text-gray-400 hidden sm:inline text-[11px]">Display Mode:</span>
        <div className="bg-slate-800 p-0.5 rounded-lg flex items-center border border-slate-700">
          <button
            onClick={() => setIsMobileFrame(true)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
              isMobileFrame ? 'bg-primary text-white shadow-sm' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            <span>Mobile App Frame</span>
          </button>
          <button
            onClick={() => setIsMobileFrame(false)}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium transition-all ${
              !isMobileFrame ? 'bg-primary text-white shadow-sm' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Full Web</span>
          </button>
        </div>
      </div>
    </div>
  );
};
