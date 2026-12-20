import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Megaphone } from 'lucide-react';
import { useApp, RotationAdItem } from '../context/AppContext.tsx';

export function sanitizeAdTargetUrl(raw?: string): string | null {
  if (!raw || typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('/')) return trimmed;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

export const TopAdRotator: React.FC = () => {
  const { adSettings, shouldShowAds, theme, navigate } = useApp();
  const isDark = theme === 'dark';

  const topAds = useMemo<RotationAdItem[]>(() => {
    if (!shouldShowAds || adSettings.topAdsEnabled === false) return [];
    const raw = Array.isArray(adSettings.rotationAds)
      ? adSettings.rotationAds
      : [];
    const maxCount = Math.min(3, Math.max(1, Number(adSettings.topAdsLimit ?? 3)));
    const seen = new Set<string>();
    const filtered: RotationAdItem[] = [];
    for (const item of [...raw].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))) {
      if (!item || !item.enabled) continue;
      if (item.placement !== 'top' && item.placement !== 'both') continue;
      if (!item.id || seen.has(item.id)) continue;
      if (!sanitizeAdTargetUrl(item.targetUrl)) continue;
      seen.add(item.id);
      filtered.push(item);
      if (filtered.length >= maxCount) break;
    }
    return filtered;
  }, [shouldShowAds, adSettings.topAdsEnabled, adSettings.rotationAds, adSettings.topAdsLimit]);

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!shouldShowAds || topAds.length <= 1) {
      setActiveIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % topAds.length);
    }, 7000);
    return () => window.clearInterval(timer);
  }, [shouldShowAds, topAds.length]);

  useEffect(() => {
    if (activeIndex >= topAds.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, topAds.length]);

  if (!shouldShowAds || adSettings.topAdsEnabled === false || topAds.length === 0) {
    return null;
  }

  const currentAd = topAds[activeIndex] || topAds[0];
  const safeHref = sanitizeAdTargetUrl(currentAd.targetUrl);
  if (!safeHref) return null;
  const isInternal = safeHref.startsWith('/');

  return (
    <div
      className={`w-full border-b relative z-20 ${
        isDark
          ? 'bg-[#080D1B]/85 border-violet-500/20 text-slate-100'
          : 'bg-slate-50/95 border-slate-200 text-slate-900'
      }`}
      aria-label="Sponsored advertisement"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2 min-h-[64px] flex items-center justify-between gap-3">
        <div
          key={currentAd.id}
          className="flex items-center gap-3 min-w-0 flex-1 transition-opacity duration-300"
        >
          {currentAd.imageUrl && sanitizeAdTargetUrl(currentAd.imageUrl) ? (
            <img
              src={currentAd.imageUrl}
              alt={currentAd.title}
              className="w-10 h-10 rounded-lg object-cover shrink-0 border border-white/10"
              referrerPolicy="no-referrer"
            />
          ) : (
            <div
              className={`w-9 h-9 rounded-lg shrink-0 flex items-center justify-center border ${
                isDark
                  ? 'bg-violet-500/15 border-violet-500/35 text-violet-300'
                  : 'bg-indigo-50 border-indigo-200 text-indigo-600'
              }`}
            >
              <Megaphone className="w-4 h-4" />
            </div>
          )}

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span
                className={`text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded border shrink-0 ${
                  isDark
                    ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                    : 'bg-amber-50 border-amber-300 text-amber-700'
                }`}
              >
                {currentAd.providerLabel || 'Sponsored'}
              </span>
              <span className="text-xs sm:text-sm font-semibold truncate">
                {currentAd.title}
              </span>
            </div>
            {currentAd.subtitle && (
              <p
                className={`text-[11px] truncate mt-0.5 ${
                  isDark ? 'text-slate-400' : 'text-slate-600'
                }`}
              >
                {currentAd.subtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {topAds.length > 1 && (
            <div className="hidden sm:flex items-center gap-1" aria-hidden="true">
              {topAds.map((ad, idx) => (
                <button
                  key={ad.id}
                  type="button"
                  onClick={() => setActiveIndex(idx)}
                  aria-label={`Show advertisement ${idx + 1}`}
                  className={`h-1.5 rounded-full transition-all cursor-pointer ${
                    idx === activeIndex
                      ? 'w-4 bg-violet-400'
                      : isDark
                      ? 'w-1.5 bg-slate-700 hover:bg-slate-500'
                      : 'w-1.5 bg-slate-300 hover:bg-slate-400'
                  }`}
                />
              ))}
            </div>
          )}

          {isInternal ? (
            <button
              type="button"
              onClick={() => navigate(safeHref)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
                isDark
                  ? 'bg-violet-500/15 hover:bg-violet-500/25 border-violet-400/40 text-violet-200'
                  : 'bg-indigo-600 hover:bg-indigo-700 border-indigo-600 text-white'
              }`}
            >
              {currentAd.ctaText || 'Learn More'}
            </button>
          ) : (
            <a
              href={safeHref}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border inline-flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                isDark
                  ? 'bg-violet-500/15 hover:bg-violet-500/25 border-violet-400/40 text-violet-200'
                  : 'bg-indigo-600 hover:bg-indigo-700 border-indigo-600 text-white'
              }`}
            >
              <span>{currentAd.ctaText || 'Learn More'}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
