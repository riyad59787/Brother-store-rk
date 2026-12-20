import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, ExternalLink, Crown } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';

declare global {
  interface Window {
    adsbygoogle?: any[];
  }
}

export interface GoogleAdSenseProps {
  slotId?: string;
  format?: 'auto' | 'fluid' | 'rectangle' | 'horizontal' | 'vertical';
  responsive?: boolean;
  placement: 'marketplace_banner' | 'marketplace_feed' | 'detail_sidebar' | 'detail_bottom' | 'custom';
  className?: string;
  showDemoFallback?: boolean;
}

const PLACEHOLDER_CLIENT_IDS = new Set([
  '',
  'ca-pub-0000000000000000',
  'ca-pub-1234567890123456',
  'ca-pub-xxxxxxxxxxxxxxxx',
]);

export const GoogleAdSense: React.FC<GoogleAdSenseProps> = ({
  slotId,
  format = 'auto',
  responsive = true,
  placement,
  className = '',
  showDemoFallback = true,
}) => {
  const {
    theme,
    lang,
    adSettings,
    currentPath,
    shouldShowAds,
    setPremiumModalOpen,
    setSupportModalOpen,
  } = useApp();
  const isDark = theme === 'dark';
  const adRef = useRef<HTMLModElement | null>(null);
  const [adError, setAdError] = useState(false);

  const activePath =
    currentPath || (typeof window !== 'undefined' ? window.location.pathname : '');
  const isAdminRoute =
    activePath.startsWith('/admin') ||
    activePath.startsWith('/brother-control-portal') ||
    activePath.startsWith('/secure-admin-portal');

  const publisherId = (
    adSettings?.googleAdSenseClientId ||
    (typeof import.meta !== 'undefined' ? (import.meta as any).env?.VITE_GOOGLE_ADSENSE_CLIENT_ID : '') ||
    ''
  ).trim();

  const isRealConfigured = Boolean(
    publisherId &&
      publisherId.startsWith('ca-pub-') &&
      !PLACEHOLDER_CLIENT_IDS.has(publisherId.toLowerCase())
  );

  useEffect(() => {
    const scriptId = 'google-adsense-sdk';
    if (!shouldShowAds || isAdminRoute) {
      const existing = document.getElementById(scriptId);
      if (existing) existing.remove();
      return;
    }
    if (!isRealConfigured) return;

    try {
      if (!document.getElementById(scriptId)) {
        const s = document.createElement('script');
        s.id = scriptId;
        s.async = true;
        s.crossOrigin = 'anonymous';
        s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(
          publisherId
        )}`;
        s.onerror = () => setAdError(true);
        document.head.appendChild(s);
      }

      window.adsbygoogle = window.adsbygoogle || [];
      window.adsbygoogle.push({});
    } catch {
      setAdError(true);
    }
  }, [isRealConfigured, publisherId, slotId, isAdminRoute, shouldShowAds]);

  if (!shouldShowAds || isAdminRoute) {
    return null;
  }

  const heightStyle =
    placement === 'marketplace_banner'
      ? 'min-h-[96px] sm:min-h-[112px]'
      : placement === 'detail_sidebar'
      ? 'min-h-[220px]'
      : placement === 'detail_bottom'
      ? 'min-h-[120px] sm:min-h-[150px]'
      : 'min-h-[110px]';

  if (isRealConfigured && !adError) {
    return (
      <div
        className={`w-full overflow-hidden rounded-2xl border transition-all duration-300 ${
          isDark
            ? 'bg-[#0B0F17]/90 border-slate-800/80'
            : 'bg-white border-slate-200 shadow-xs'
        } ${heightStyle} ${className}`}
      >
        <div className="flex items-center justify-between px-3 py-1.5 border-b border-slate-800/40 text-[10px] font-mono text-slate-400">
          <span className="flex items-center gap-1 text-emerald-400">
            <Sparkles className="w-3 h-3" />
            <span>Advertisement</span>
          </span>
          <span className="opacity-70">AdSense</span>
        </div>
        <div className="p-2 flex items-center justify-center">
          <ins
            ref={adRef}
            className="adsbygoogle"
            style={{ display: 'block', width: '100%' }}
            data-ad-client={publisherId}
            data-ad-slot={slotId || '1234567890'}
            data-ad-format={format}
            data-full-width-responsive={responsive ? 'true' : 'false'}
          />
        </div>
      </div>
    );
  }

  if (!showDemoFallback) return null;

  const directOfferUrl =
    (adSettings as any)?.adsterraDirectLink?.trim() ||
    adSettings?.monetagDirectLink?.trim() ||
    'https://ardance.org/4/f50429df5b3ae359492920281521fbf8';

  return (
    <div
      className={`group relative overflow-hidden rounded-2xl border transition-all duration-300 ${
        isDark
          ? 'bg-[#101726] border-slate-800 hover:border-emerald-500/40'
          : 'bg-white border-slate-200 shadow-xs hover:border-emerald-400/60'
      } ${heightStyle} ${className}`}
    >
      {/* Header Label */}
      <div className="flex items-center justify-between px-3.5 py-1.5 border-b border-slate-800/30 text-[11px] font-mono">
        <span className="flex items-center gap-1.5 text-emerald-500 font-semibold tracking-wide">
          <Sparkles className="w-3.5 h-3.5" />
          <span>{lang === 'bn' ? 'বিজ্ঞাপন · ব্রাদার স্টোর' : 'ADVERTISEMENT'}</span>
        </span>
        <button
          type="button"
          onClick={() => setPremiumModalOpen(true)}
          className="text-[10px] text-amber-500 hover:text-amber-400 inline-flex items-center gap-1 font-bold cursor-pointer"
        >
          <Crown className="w-3 h-3" />
          <span>{lang === 'bn' ? 'অ্যাড-ফ্রি VIP' : 'Ad-Free VIP'}</span>
        </button>
      </div>

      {/* Interactive Ad Showcase */}
      <div className="p-4 sm:p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-emerald-500 to-cyan-500 text-slate-950 font-extrabold flex items-center justify-center shrink-0 shadow-md">
            Ad
          </div>
          <div className="min-w-0">
            <h4
              className={`text-sm sm:text-base font-bold truncate font-display ${
                isDark ? 'text-slate-100' : 'text-slate-900'
              }`}
            >
              {lang === 'bn' ? 'হাই-স্পিড ও নিরাপদ APK হাব' : 'Brother Store Featured Partner'}
            </h4>
            <p className={`text-xs line-clamp-2 mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {lang === 'bn'
                ? 'সকল ফ্রি APK ডাউনলোড দ্রুত রাখতে এবং ডেভেলপার চ্যানেলকে সাপোর্ট করতে আমাদের অফিসিয়াল অফার দেখুন।'
                : 'Verified Android releases kept free and high-speed for every user.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {directOfferUrl ? (
            <a
              href={directOfferUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-500 hover:bg-emerald-400 text-slate-950 inline-flex items-center gap-1.5 transition-colors"
            >
              <span>Open Offer</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          ) : (
            <button
              type="button"
              onClick={() => setSupportModalOpen(true)}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-400 border border-emerald-500/35 inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>{lang === 'bn' ? 'অফিসিয়াল চ্যানেল' : 'Official Channels'}</span>
              <ExternalLink className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
