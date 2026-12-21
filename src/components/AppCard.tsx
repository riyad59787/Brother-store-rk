import React, { useState, useRef } from 'react';
import { Download, ShieldCheck, Package, Heart, Star } from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { formatBytes } from '../i18n/translations.ts';
import { formatSafeRating, hasPositiveRating } from '../utils/rating.ts';
import {
  resolveAppBannerUrl,
  resolveAppIconUrl,
} from '../utils/imageUrl.ts';

export interface PublicAppCardItem {
  id: number;
  slug: string;
  name: string;
  nameBn?: string | null;
  packageName: string;
  appType: string;
  shortDescription?: string | null;
  shortDescriptionBn?: string | null;
  iconUrl: string;
  bannerUrl?: string | null;
  sourceType: string;
  redistributionAuthorized: boolean;
  isFeatured: boolean;
  downloadCount: number;
  verifiedRating: number | null;
  verifiedRatingCount: number;
  ageRating?: string;
  updatedAt: string;
  developer?: {
    id: number;
    slug: string;
    name: string;
    nameBn?: string | null;
    verifiedPublisher: boolean;
  } | null;
  categories?: Array<{
    slug: string;
    name: string;
    nameBn?: string | null;
  }>;
  latestRelease?: {
    id: number;
    versionName: string;
    versionCode: number;
    minimumAndroidVersion: string;
    packageFormat: string;
    fileSize: number;
    sha256: string;
    scanStatus: string;
    hasAuthorizedDownload: boolean;
  } | null;
}

export const AppCard: React.FC<{ app: PublicAppCardItem }> = ({ app }) => {
  const {
    loc,
    lang,
    theme,
    colorPalette,
    perfPreset,
    customization,
    navigate,
    navigateToApp,
    addToWishlist,
    removeFromWishlist,
    isInWishlist,
  } = useApp();
  const [imgError, setImgError] = useState(false);
  const [iconError, setIconError] = useState(false);
  const safeBannerSrc = resolveAppBannerUrl(app);
  const safeIconSrc = resolveAppIconUrl(app);
  const cardRef = useRef<HTMLElement>(null);
  const rafRef = useRef<number | null>(null);
  const isDark = theme === 'dark';
  const enable3DTilt =
    perfPreset === 'ultra' &&
    customization.visualEffects &&
    customization.animationIntensity === 'full';

  const handleCardClick = () => {
    if (navigateToApp) {
      navigateToApp(app.slug, {
        name: loc(app, 'name'),
        iconUrl: app.iconUrl,
      });
    } else {
      navigate(`/app/${app.slug}`);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (!enable3DTilt || e.pointerType !== 'mouse' || !cardRef.current) return;
    const el = cardRef.current;
    const rect = el.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    const rx = (0.5 - py) * 7;
    const ry = (px - 0.5) * 8;
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(() => {
      if (cardRef.current) {
        cardRef.current.style.transform = `perspective(900px) rotateX(${rx.toFixed(
          2
        )}deg) rotateY(${ry.toFixed(2)}deg) translate3d(0, -4px, 0)`;
      }
    });
  };

  const handlePointerLeave = () => {
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    if (cardRef.current) {
      cardRef.current.style.transform = '';
    }
  };

  const primaryCat =
    app.categories && app.categories.length > 0
      ? loc(app.categories[0], 'name')
      : app.appType === 'game'
      ? 'Game'
      : 'Application';

  const catSlug = app.categories?.[0]?.slug || '';
  const multiAccentText =
    colorPalette === 'bw'
      ? isDark
        ? 'text-slate-200'
        : 'text-slate-800'
      : colorPalette === 'neon_universe'
      ? app.appType === 'game' || catSlug.includes('game')
        ? 'text-violet-400'
        : catSlug.includes('media')
        ? 'text-blue-400'
        : 'text-cyan-400'
      : colorPalette !== 'multicolor'
      ? 'text-emerald-400'
      : app.appType === 'game' || catSlug.includes('game')
      ? 'text-violet-400'
      : catSlug.includes('media')
      ? 'text-rose-400'
      : 'text-cyan-400';

  const cardSurfaceClass =
    customization.cardStyle === 'clean_solid' || perfPreset === 'lite'
      ? isDark
        ? 'bg-[#0c1222] border-slate-800 hover:border-violet-400/60'
        : 'bg-white border-slate-200 hover:border-indigo-400 shadow-xs'
      : customization.cardStyle === 'neon_border'
      ? isDark
        ? 'bg-[#0A0F1F]/90 border-violet-500/45 shadow-lg shadow-violet-950/30 hover:border-cyan-400/70'
        : 'bg-white/95 border-indigo-300 shadow-sm hover:border-indigo-500'
      : isDark
      ? 'neon-universe-panel hover:border-cyan-400/55'
      : 'neon-universe-panel hover:border-indigo-400/60';

  return (
    <article
      ref={cardRef}
      onClick={handleCardClick}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className={`group cursor-pointer rounded-2xl border smooth-card flex flex-col justify-between overflow-hidden transition-[transform,border-color,box-shadow] duration-150 active:scale-[0.985] ${cardSurfaceClass}`}
    >
      <div>
        {/* Visual Header & Icon Showcase */}
        <div className="relative h-40 w-full overflow-hidden bg-[#060913]">
          {!imgError && safeBannerSrc ? (
            <img
              src={safeBannerSrc}
              alt={loc(app, 'name')}
              referrerPolicy="no-referrer"
              loading="lazy"
              decoding="async"
              onError={() => setImgError(true)}
              className="w-full h-full object-cover object-center group-hover:scale-[1.04] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
            />
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-br from-[#0A0F1F] via-slate-900 to-violet-950 text-cyan-400 p-4">
              <Package className="w-8 h-8 mb-1.5 opacity-80" />
              <span className="text-xs font-mono text-slate-300 truncate max-w-full">
                {app.packageName}
              </span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#05070D]/90 via-[#05070D]/30 to-transparent" />

          {/* Optional Single Featured Marker */}
          {app.isFeatured && (
            <div className="absolute top-2.5 left-3 px-2 py-0.5 rounded-md bg-violet-600/85 border border-violet-300/40 text-[10px] font-mono font-bold text-white uppercase tracking-wider">
              Featured
            </div>
          )}

          {/* Quick Wishlist Save Button */}
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              if (isInWishlist(app.slug)) {
                removeFromWishlist(app.slug);
              } else {
                addToWishlist({
                  appId: app.id,
                  appSlug: app.slug,
                  name: app.name,
                  nameBn: app.nameBn,
                  packageName: app.packageName,
                  iconUrl: app.iconUrl,
                  appType: app.appType,
                  shortDescription: loc(app, 'shortDescription'),
                  versionName: app.latestRelease?.versionName,
                  packageFormat: app.latestRelease?.packageFormat,
                  addedAt: new Date().toISOString(),
                });
              }
            }}
            className={`absolute top-2.5 right-2.5 p-2 rounded-full transition-transform duration-150 hover:scale-110 active:scale-90 z-10 cursor-pointer ${
              isInWishlist(app.slug)
                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/40'
                : 'bg-black/65 text-white/95 hover:bg-black/85 hover:text-rose-400'
            }`}
            title={isInWishlist(app.slug) ? 'Remove from Wishlist' : 'Add to Wishlist'}
            aria-label="Wishlist"
          >
            <Heart
              className={`w-3.5 h-3.5 transition-colors ${
                isInWishlist(app.slug) ? 'fill-white text-white' : ''
              }`}
            />
          </button>

          {/* App Icon + Category + Title Overlay */}
          <div className="absolute bottom-3 left-3.5 right-3.5 flex items-end gap-3">
            {!iconError && safeIconSrc ? (
              <img
                src={safeIconSrc}
                alt={loc(app, 'name')}
                referrerPolicy="no-referrer"
                loading="lazy"
                onError={() => setIconError(true)}
                className="w-11 h-11 rounded-xl object-contain p-0.5 border border-white/25 bg-slate-950 shrink-0 shadow-lg"
              />
            ) : (
              <div className="w-11 h-11 rounded-xl border border-white/20 bg-slate-900 shrink-0 shadow-lg flex items-center justify-center text-cyan-300">
                <Package className="w-5 h-5" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <div
                className={`text-[11px] font-semibold uppercase tracking-wider truncate ${multiAccentText}`}
              >
                {primaryCat}
              </div>
              <h3 className="text-base font-bold text-white truncate font-display leading-snug">
                {loc(app, 'name')}
              </h3>
            </div>
          </div>
        </div>

        {/* Body Content */}
        <div className="p-4 space-y-2">
          {app.developer && (
            <div
              className={`flex items-center justify-between text-xs ${
                isDark ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  navigate(`/developer/${app.developer!.slug}`);
                }}
                className={`transition-colors truncate font-medium cursor-pointer ${
                  isDark ? 'hover:text-cyan-300' : 'hover:text-indigo-700'
                }`}
              >
                {loc(app.developer, 'name')}
              </button>
              {app.developer.verifiedPublisher && (
                <span
                  className={`inline-flex items-center gap-1 shrink-0 text-[11px] font-medium ${
                    isDark ? 'text-emerald-300' : 'text-emerald-700'
                  }`}
                >
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Verified</span>
                </span>
              )}
            </div>
          )}

          <p
            className={`text-xs leading-relaxed line-clamp-2 ${
              isDark ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            {loc(app, 'shortDescription')}
          </p>
        </div>
      </div>

      {/* Metadata & Primary Download Footer */}
      <div
        className={`px-4 py-3 border-t flex items-center justify-between gap-2 text-xs ${
          isDark
            ? 'border-violet-500/20 text-slate-300 bg-[#070B16]/70'
            : 'border-slate-200 text-slate-600 bg-slate-50/90'
        }`}
      >
        <div className="flex items-center gap-1.5 font-mono tabular-nums truncate">
          {app.latestRelease ? (
            <>
              <span>v{app.latestRelease.versionName}</span>
              <span aria-hidden="true">·</span>
              <span>{formatBytes(app.latestRelease.fileSize)}</span>
            </>
          ) : (
            <span>Ready</span>
          )}
          {hasPositiveRating(app.verifiedRating) ? (
            <>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-0.5 text-amber-400">
                <Star className="w-3 h-3 fill-amber-400" />
                {formatSafeRating(app.verifiedRating, 1, 'N/A')}
              </span>
            </>
          ) : null}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            handleCardClick();
          }}
          className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-violet-600 via-blue-600 to-cyan-500 hover:from-violet-500 hover:to-cyan-400 text-white text-xs font-bold inline-flex items-center gap-1 shrink-0 shadow-md shadow-violet-500/20 transition-all whitespace-nowrap cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>{lang === 'bn' ? 'ডাউনলোড' : 'Download'}</span>
        </button>
      </div>
    </article>
  );
};
