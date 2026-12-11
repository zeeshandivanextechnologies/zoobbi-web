import React from 'react';
import { useApp } from '../context/AppContext';
import { CheckCircle2 } from 'lucide-react';

export const Toast: React.FC = () => {
  const { toastMessage } = useApp();

  if (!toastMessage) return null;

  return (
    <div className="fixed top-16 left-1/2 -translate-x-1/2 z-50 animate-fade-in pointer-events-none max-w-[340px] w-full px-4">
      <div className="bg-gray-900/95 text-white px-4 py-2.5 rounded-full shadow-xl backdrop-blur-md flex items-center justify-center gap-2 text-xs font-semibold border border-gray-700/60 text-center">
        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
        <span className="truncate">{toastMessage}</span>
      </div>
    </div>
  );
};
