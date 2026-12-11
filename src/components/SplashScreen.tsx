import React, { useEffect, useState } from 'react';
import zoobbiLogo from '../assets/logo.jpg';

interface SplashScreenProps {
  onComplete: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onComplete }) => {
  const [phase, setPhase] = useState<'enter' | 'hold' | 'exit'>('enter');

  useEffect(() => {
    const holdTimer = setTimeout(() => setPhase('hold'), 800);
    const exitTimer = setTimeout(() => setPhase('exit'), 1800);
    const doneTimer = setTimeout(() => onComplete(), 2400);

    return () => {
      clearTimeout(holdTimer);
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div
      className={`fixed inset-y-0 left-1/2 -translate-x-1/2 w-full max-w-[400px] z-[9999] flex flex-col items-center justify-center bg-[#0e373b] transition-opacity duration-500 overflow-hidden ${
        phase === 'exit' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Ambient glow rings */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-[#73d92e]/5 transition-all duration-1000 ${
            phase === 'enter' ? 'scale-0 opacity-0' : 'scale-100 opacity-100'
          }`}
        />
        <div
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[400px] h-[400px] rounded-full bg-[#73d92e]/8 transition-all duration-700 delay-100 ${
            phase === 'enter' ? 'scale-0 opacity-0' : 'scale-100 opacity-100'
          }`}
        />
        <div
          className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[200px] h-[200px] rounded-full bg-[#73d92e]/10 transition-all duration-500 delay-200 ${
            phase === 'enter' ? 'scale-0 opacity-0' : 'scale-100 opacity-100'
          }`}
        />
      </div>

      {/* Logo */}
      <div
        className={`relative z-10 transition-all duration-700 ease-out ${
          phase === 'enter'
            ? 'opacity-0 scale-50 translate-y-8'
            : 'opacity-100 scale-100 translate-y-0'
        }`}
      >
        {/* Outer glow ring */}
        <div className="absolute -inset-3 rounded-[2.8rem] bg-[#73d92e]/20 blur-md animate-pulse" />

        {/* Logo container */}
        <div className="relative w-28 h-28 rounded-[2.2rem] overflow-hidden shadow-2xl border-2 border-white/10">
          <img
            src={zoobbiLogo}
            alt="Zoobbi"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Brand text */}
      <div
        className={`mt-6 text-center z-10 transition-all duration-700 delay-200 ease-out ${
          phase === 'enter'
            ? 'opacity-0 translate-y-6'
            : 'opacity-100 translate-y-0'
        }`}
      >
        <h1 className="text-4xl font-black text-white tracking-tight">
          Zoobbi
        </h1>
        <p className="text-[#73d92e] text-sm font-semibold mt-1.5 tracking-widest uppercase">
          Discover · Dine · Enjoy
        </p>
      </div>

      {/* Animated loading dots */}
      <div
        className={`absolute bottom-16 flex items-center gap-2 z-10 transition-all duration-500 delay-500 ${
          phase === 'enter' ? 'opacity-0' : 'opacity-100'
        }`}
      >
        {[0, 1, 2].map(i => (
          <div
            key={i}
            className="w-1.5 h-1.5 rounded-full bg-white/50"
            style={{
              animation: 'splashDot 1.2s ease-in-out infinite',
              animationDelay: `${i * 0.2}s`,
            }}
          />
        ))}
      </div>

      <style>{`
        @keyframes splashDot {
          0%, 80%, 100% { transform: scale(1); opacity: 0.4; }
          40% { transform: scale(1.6); opacity: 1; }
        }
      `}</style>
    </div>
  );
};
