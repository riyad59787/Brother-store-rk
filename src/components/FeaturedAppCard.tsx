import React, { useState, useEffect } from 'react';
import { Package } from 'lucide-react';
import {
  resolveAppBannerUrl,
  resolveAppIconUrl,
  getAppInitials,
} from '../utils/imageUrl.ts';

export interface FeaturedAppCardProps {
  id?: number | string | null;
  slug?: string;
  name: string;
  description?: string;
  bannerUrl?: string | null;
  bannerKey?: string | null;
  iconUrl?: string | null;
  iconKey?: string | null;
  badgeLabel?: string;
  ctaLabel?: string;
  slides?: Array<{ id: number | string; slug?: string }>;
  activeSlideIndex?: number;
  onSelectSlide?: (idx: number) => void;
  onCardClick?: () => void;
  onCtaClick?: () => void;
  previewMode?: boolean;
  className?: string;
}

export const FeaturedAppCard: React.FC<FeaturedAppCardProps> = ({
  id,
  slug,
  name,
  description,
  bannerUrl,
  bannerKey,
  iconUrl,
  iconKey,
  badgeLabel = 'Featured',
  ctaLabel = 'Download APK',
  slides,
  activeSlideIndex = 0,
  onSelectSlide,
  onCardClick,
  onCtaClick,
  previewMode = false,
  className = '',
}) => {
  const resolvedBanner = resolveAppBannerUrl({
    bannerUrl,
    bannerKey,
    iconUrl,
    iconKey,
  });
  const resolvedIcon = resolveAppIconUrl({
    iconUrl,
    iconKey,
    bannerUrl,
    bannerKey,
  });

  const [bannerLoaded, setBannerLoaded] = useState(false);
  const [bannerError, setBannerError] = useState(false);
  const [iconLoaded, setIconLoaded] = useState(false);
  const [iconError, setIconError] = useState(false);

  // Reset image load/error states whenever the featured item or image source changes
  useEffect(() => {
    setBannerLoaded(false);
    setBannerError(false);
  }, [id, slug, resolvedBanner]);

  useEffect(() => {
    setIconLoaded(false);
    setIconError(false);
  }, [id, slug, resolvedIcon]);

  const showBannerImg = Boolean(resolvedBanner) && !bannerError;
  const showIconImg = Boolean(resolvedIcon) && !iconError;
  const initials = getAppInitials(name);

  return (
    <div
      role={onCardClick && !previewMode ? 'button' : undefined}
      tabIndex={onCardClick && !previewMode ? 0 : undefined}
      onClick={!previewMode ? onCardClick : undefined}
      onKeyDown={
        !previewMode && onCardClick
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onCardClick();
              }
            }
          : undefined
      }
      className={`relative w-full h-56 sm:h-72 rounded-2xl bg-[#070B16] border border-violet-500/30 overflow-hidden group shadow-xl ${
        !previewMode && onCardClick ? 'cursor-pointer' : ''
      } ${className}`}
    >
      {/* Background Banner Image with Loading Placeholder & Clean Fallback */}
      {showBannerImg ? (
        <>
          {!bannerLoaded && (
            <div
              aria-hidden="true"
              className="absolute inset-0 bg-gradient-to-br from-slate-900 via-[#0d1428] to-violet-950/60 animate-pulse"
            />
          )}
          <img
            src={resolvedBanner!}
            alt={name}
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={() => setBannerLoaded(true)}
            onError={() => {
              setBannerError(true);
              setBannerLoaded(false);
            }}
            className={`w-full h-full object-cover object-center transition-all duration-300 ${
              bannerLoaded ? 'opacity-100 group-hover:scale-[1.03]' : 'opacity-0'
            }`}
          />
        </>
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0A0F1F] via-[#101830] to-violet-950/80">
          <div className="flex flex-col items-center gap-2 text-center px-6 -translate-y-6">
            <div className="w-12 h-12 rounded-2xl bg-violet-500/15 border border-violet-400/30 flex items-center justify-center text-cyan-300">
              <Package className="w-6 h-6" />
            </div>
            <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              {initials} · Verified Release
            </span>
          </div>
        </div>
      )}

      {/* Readability Gradient Overlay */}
      <div className="absolute inset-0 bg-gradient-to-t from-[#05070D]/95 via-[#05070D]/45 to-transparent pointer-events-none" />

      {/* Top Left Featured Badge */}
      <div className="absolute top-3 left-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-violet-600/90 border border-violet-300/40 text-[10px] font-mono font-bold text-white uppercase tracking-wider shadow-md pointer-events-none">
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-300" />
        <span>{badgeLabel}</span>
      </div>

      {/* Top Right Slide Dots */}
      {slides && slides.length > 1 && onSelectSlide && (
        <div className="absolute top-3 right-3 flex items-center gap-1.5 z-10">
          {slides.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              aria-label={`Slide ${idx + 1}`}
              onClick={(e) => {
                e.stopPropagation();
                onSelectSlide(idx);
              }}
              className={`w-2 h-2 rounded-full transition-all cursor-pointer ${
                idx === activeSlideIndex
                  ? 'bg-cyan-400 scale-125 ring-2 ring-cyan-400/40'
                  : 'bg-white/45 hover:bg-white/75'
              }`}
            />
          ))}
        </div>
      )}

      {/* Bottom Overlay: Thumbnail + Name + Description + CTA */}
      <div className="absolute bottom-3.5 sm:bottom-4 left-3.5 sm:left-4 right-3.5 sm:right-4 flex items-end sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
          {/* Small App Thumbnail (reserved fixed size, object-contain so icons never clip/distort) */}
          <div className="relative w-12 h-12 sm:w-14 sm:h-14 rounded-2xl border border-violet-400/50 shadow-xl shrink-0 bg-[#0B1224] overflow-hidden flex items-center justify-center p-1">
            {showIconImg ? (
              <>
                {!iconLoaded && (
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 bg-slate-800 animate-pulse"
                  />
                )}
                <img
                  src={resolvedIcon!}
                  alt={`${name} thumbnail`}
                  loading="eager"
                  decoding="async"
                  referrerPolicy="no-referrer"
                  onLoad={() => setIconLoaded(true)}
                  onError={() => {
                    setIconError(true);
                    setIconLoaded(false);
                  }}
                  className={`w-full h-full object-contain rounded-xl transition-opacity duration-200 ${
                    iconLoaded ? 'opacity-100' : 'opacity-0'
                  }`}
                />
              </>
            ) : (
              <div className="w-full h-full rounded-xl bg-gradient-to-br from-violet-600/35 to-cyan-600/25 flex flex-col items-center justify-center text-cyan-200">
                <span className="text-xs sm:text-sm font-black font-display tracking-tight leading-none">
                  {initials}
                </span>
              </div>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <h2 className="text-white font-bold text-base sm:text-xl truncate font-display leading-snug">
              {name}
            </h2>
            {description && (
              <p className="text-xs text-slate-200/90 line-clamp-2 sm:line-clamp-1 leading-snug mt-0.5">
                {description}
              </p>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (!previewMode && onCtaClick) {
              onCtaClick();
            } else if (!previewMode && onCardClick) {
              onCardClick();
            }
          }}
          className="px-3.5 sm:px-4 py-2 rounded-xl neon-explore-btn text-white font-bold text-xs sm:text-sm shrink-0 cursor-pointer whitespace-nowrap"
        >
          {ctaLabel}
        </button>
      </div>
    </div>
  );
};
