import React, { useEffect, useMemo, useState } from 'react';
import { ExternalLink, Megaphone } from 'lucide-react';
import { useApp, RotationAdItem } from '../context/AppContext.tsx';
import { sanitizeAdTargetUrl } from './TopAdRotator.tsx';

interface DownloadAreaAdRotatorProps {
  compact?: boolean;
  className?: string;
}

export const DownloadAreaAdRotator: React.FC<DownloadAreaAdRotatorProps> = ({
  compact = false,
  className = '',
}) => {
  const { adSettings, shouldShowAds, theme, navigate } = useApp();
  const isDark = theme === 'dark';

  const downloadAds = useMemo<RotationAdItem[]>(() => {
    if (!shouldShowAds || adSettings.downloadAdsEnabled === false) return [];
    const raw = Array.isArray(adSettings.rotationAds)
      ? adSettings.rotationAds
      : [];
    const seen = new Set<string>();
    const list: RotationAdItem[] = [];
    for (const item of [...raw].sort((a, b) => (a.order ?? 0) - (b.order ?? 0))) {
      if (!item || !item.enabled) continue;
      if (item.placement !== 'download' && item.placement !== 'both') continue;
      if (!item.id || seen.has(item.id)) continue;
      if (!sanitizeAdTargetUrl(item.targetUrl)) continue;
      seen.add(item.id);
      list.push(item);
    }
    return list;
  }, [shouldShowAds, adSettings.downloadAdsEnabled, adSettings.rotationAds]);

  const intervalSeconds = Math.min(
    8,
    Math.max(5, Number(adSettings.downloadAdsIntervalSeconds ?? 6))
  );

  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    if (!shouldShowAds || downloadAds.length <= 1) {
      setActiveIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % downloadAds.length);
    }, intervalSeconds * 1000);
    return () => window.clearInterval(timer);
  }, [shouldShowAds, downloadAds.length, intervalSeconds]);

  useEffect(() => {
    if (activeIndex >= downloadAds.length) {
      setActiveIndex(0);
    }
  }, [activeIndex, downloadAds.length]);

  if (!shouldShowAds || adSettings.downloadAdsEnabled === false || downloadAds.length === 0) {
    return null;
  }

  const currentAd = downloadAds[activeIndex] || downloadAds[0];
  const safeHref = sanitizeAdTargetUrl(currentAd.targetUrl);
  if (!safeHref) return null;
  const isInternal = safeHref.startsWith('/');

  return (
    <div
      className={`rounded-xl border transition-colors ${
        compact ? 'p-2.5' : 'p-3.5'
      } ${
        isDark
          ? 'bg-[#0B1120]/85 border-slate-700/70 text-slate-200'
          : 'bg-slate-50 border-slate-200 text-slate-800'
      } ${className}`}
      aria-label="Download area sponsored advertisement"
    >
      <div className="flex items-center justify-between gap-2 mb-1.5">
        <span
          className={`text-[10px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded border inline-flex items-center gap-1 ${
            isDark
              ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
              : 'bg-amber-50 border-amber-300 text-amber-700'
          }`}
        >
          <Megaphone className="w-2.5 h-2.5" />
          <span>{currentAd.providerLabel || 'Sponsored'}</span>
        </span>
        {downloadAds.length > 1 && (
          <span className="text-[10px] font-mono text-slate-400">
            {activeIndex + 1}/{downloadAds.length}
          </span>
        )}
      </div>

      <div
        key={currentAd.id}
        className="flex items-center justify-between gap-3 transition-opacity duration-300"
      >
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          {currentAd.imageUrl && sanitizeAdTargetUrl(currentAd.imageUrl) && (
            <img
              src={currentAd.imageUrl}
              alt={currentAd.title}
              className={`${
                compact ? 'w-8 h-8' : 'w-10 h-10'
              } rounded-lg object-cover shrink-0 border border-white/10`}
              referrerPolicy="no-referrer"
            />
          )}
          <div className="min-w-0">
            <div
              className={`${
                compact ? 'text-[11px]' : 'text-xs'
              } font-semibold truncate`}
            >
              {currentAd.title}
            </div>
            {currentAd.subtitle && (
              <p
                className={`${
                  compact ? 'text-[10px]' : 'text-[11px]'
                } text-slate-400 line-clamp-1`}
              >
                {currentAd.subtitle}
              </p>
            )}
          </div>
        </div>

        {isInternal ? (
          <button
            type="button"
            onClick={() => navigate(safeHref)}
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium shrink-0 cursor-pointer transition-colors ${
              isDark
                ? 'border-slate-600 bg-slate-800/80 hover:bg-slate-700 text-slate-100'
                : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-800'
            }`}
          >
            {currentAd.ctaText || 'View'}
          </button>
        ) : (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className={`px-2.5 py-1 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 shrink-0 transition-colors ${
              isDark
                ? 'border-slate-600 bg-slate-800/80 hover:bg-slate-700 text-slate-100'
                : 'border-slate-300 bg-white hover:bg-slate-100 text-slate-800'
            }`}
          >
            <span>{currentAd.ctaText || 'View'}</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        )}
      </div>
    </div>
  );
};
