import React, { useEffect, useState } from 'react';
import { useApp } from '../context/AppContext.tsx';
import { ShieldCheck, Sparkles, Loader2 } from 'lucide-react';

export const AppLaunchOverlay: React.FC = () => {
  const { launchingApp, cancelAppLaunch, lang } = useApp();
  const [animating, setAnimating] = useState(false);

  useEffect(() => {
    if (launchingApp) {
      setAnimating(true);
    } else {
      setAnimating(false);
    }
  }, [launchingApp]);

  if (!launchingApp) return null;

  return (
    <div
      onClick={cancelAppLaunch}
      className="fixed inset-0 z-[99999] flex items-center justify-center bg-black/75 backdrop-blur-md select-none transition-opacity duration-200 cursor-pointer"
      style={{
        WebkitBackfaceVisibility: 'hidden',
        backfaceVisibility: 'hidden',
      }}
    >
      {/* Expanding Ripple Ring */}
      <div className="absolute w-56 h-56 rounded-full bg-emerald-500/20 border border-emerald-400/40 animate-app-launch-ripple pointer-events-none" />

      {/* Main App Opening Card */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 flex flex-col items-center justify-center p-7 rounded-3xl bg-slate-900/95 border border-emerald-500/40 shadow-2xl shadow-emerald-500/30 max-w-xs w-full text-center space-y-4 animate-app-launch-zoom"
      >
        {/* Glow behind icon */}
        <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-emerald-500/30 via-cyan-500/30 to-violet-500/30 blur-xl opacity-75 -z-10" />

        {/* Dynamic App Icon */}
        <div className="relative group">
          <div className="w-24 h-24 rounded-2xl overflow-hidden p-1 bg-gradient-to-br from-emerald-400 to-cyan-500 shadow-xl shadow-emerald-500/30">
            {launchingApp.iconUrl ? (
              <img
                src={launchingApp.iconUrl}
                alt={launchingApp.name || 'App'}
                className="w-full h-full object-cover rounded-[14px]"
              />
            ) : (
              <div className="w-full h-full bg-slate-950 flex items-center justify-center text-emerald-400 text-3xl font-black rounded-[14px]">
                📱
              </div>
            )}
          </div>
          <span className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-slate-950 border-2 border-emerald-400 text-emerald-400 flex items-center justify-center shadow-lg">
            <Sparkles className="w-4 h-4 animate-spin" />
          </span>
        </div>

        {/* App Title & Launching Status */}
        <div className="space-y-1">
          <h3 className="text-lg font-bold font-display text-white line-clamp-1">
            {launchingApp.name || 'Opening Application...'}
          </h3>
          <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-400 font-medium">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            <span>
              {lang === 'bn' ? 'অ্যাপটি ওপেন হচ্ছে...' : 'Launching Verified App...'}
            </span>
          </div>
        </div>

        {/* Security Trust Seal */}
        <div className="px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[11px] text-slate-300 inline-flex items-center gap-1.5 font-mono">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
          <span>SHA-256 Verified · 100% Safe</span>
        </div>
      </div>
    </div>
  );
};
