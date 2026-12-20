import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.tsx';

export const InitialLaunchSplash: React.FC = () => {
  const { perfPreset, theme } = useApp();
  const [visible, setVisible] = useState<boolean>(() => {
    try {
      if (sessionStorage.getItem('brother_store_splash_done') === '1') {
        return false;
      }
      if (
        typeof window !== 'undefined' &&
        window.matchMedia &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        return false;
      }
      return true;
    } catch {
      return false;
    }
  });
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    if (!visible) return;
    if (perfPreset === 'lite') {
      try {
        sessionStorage.setItem('brother_store_splash_done', '1');
      } catch {}
      setVisible(false);
      return;
    }
    const fadeTimer = window.setTimeout(() => setFadingOut(true), 420);
    const hideTimer = window.setTimeout(() => {
      setVisible(false);
      try {
        sessionStorage.setItem('brother_store_splash_done', '1');
      } catch {}
    }, 640);
    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(hideTimer);
    };
  }, [visible, perfPreset]);

  if (!visible) return null;

  const isDark = theme === 'dark';

  return (
    <div
      aria-hidden="true"
      onClick={() => setVisible(false)}
      className={`fixed inset-0 z-[200] flex flex-col items-center justify-center transition-opacity duration-200 pointer-events-auto cursor-pointer ${
        fadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      } ${isDark ? 'bg-[#05070D]' : 'bg-[#eef3f9]'}`}
    >
      <div className="relative flex flex-col items-center gap-4 px-6 text-center">
        {/* Neon Animated Emblem */}
        <div className="relative w-20 h-20 flex items-center justify-center">
          <div className="absolute inset-0 rounded-3xl bg-gradient-to-tr from-violet-600 via-blue-500 to-cyan-400 opacity-35 blur-lg animate-pulse" />
          <div className="relative w-18 h-18 rounded-2xl p-[2px] bg-gradient-to-tr from-violet-500 via-blue-500 to-cyan-400 shadow-2xl">
            <div className="w-full h-full rounded-[14px] overflow-hidden bg-black">
              <img
                src="/assets/aistudio/Brother_Store_RK_1MB_d40c9314.jpg"
                alt="Brother Store RK"
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>

        <div className="space-y-1">
          <div
            className={`text-xl font-black font-brand-casual tracking-tight ${
              isDark ? 'text-white' : 'text-slate-900'
            }`}
          >
            Brother Store RK
          </div>
          <div className="text-xs font-mono text-violet-400">
            Digital App Universe
          </div>
        </div>

        {/* Fast Neon Progress Bar */}
        <div
          className={`w-48 h-1.5 rounded-full overflow-hidden ${
            isDark ? 'bg-slate-800/80' : 'bg-slate-200'
          }`}
        >
          <div className="w-full h-full rounded-full bg-gradient-to-r from-violet-500 via-blue-500 to-cyan-400 animate-splash-progress" />
        </div>
      </div>
    </div>
  );
};
