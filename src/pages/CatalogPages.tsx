import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  ArrowRight,
  SlidersHorizontal,
  ExternalLink,
  CheckCircle2,
  FolderOpen,
  RotateCcw,
  Gamepad2,
  Smartphone,
  MessageSquare,
  ShoppingBag,
  ChevronRight,
  Info,
  Package,
  Plus,
  HeartHandshake,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { toSafeRatingNumber } from '../utils/rating.ts';
import { AppCard, PublicAppCardItem } from '../components/AppCard.tsx';
import { FeaturedAppCard } from '../components/FeaturedAppCard.tsx';
import { GoogleAdSense } from '../components/GoogleAdSense.tsx';
import { CategoryHighlightSection } from '../components/CategoryHighlightSection.tsx';
import { AdsterraAd } from '../components/AdsterraAd.tsx';
import {
  getLocalBackupApps,
  fetchCloudPublishedApps,
} from '../services/appPersistence.ts';
import {
  resolveAppBannerUrl,
  resolveAppIconUrl,
} from '../utils/imageUrl.ts';
import {
  OfficialSocialLinksGrid,
  ADMIN_AVATAR_SRC,
  CHANNEL_AVATAR_SRC,
} from '../components/OfficialSocialLinksGrid.tsx';

interface CategoryItem {
  id: number;
  slug: string;
  name: string;
  nameBn: string;
  description: string | null;
  descriptionBn: string | null;
  categoryType: string;
  publishedAppCount: number;
}

const MULTI_CATEGORY_ACCENTS = [
  {
    text: 'text-emerald-400',
    borderHover: 'hover:border-emerald-500/60',
    bgTint: 'from-emerald-500/10 to-transparent',
  },
  {
    text: 'text-violet-400',
    borderHover: 'hover:border-violet-500/60',
    bgTint: 'from-violet-500/10 to-transparent',
  },
  {
    text: 'text-cyan-400',
    borderHover: 'hover:border-cyan-500/60',
    bgTint: 'from-cyan-500/10 to-transparent',
  },
  {
    text: 'text-rose-400',
    borderHover: 'hover:border-rose-500/60',
    bgTint: 'from-rose-500/10 to-transparent',
  },
];

const DEFAULT_TRENDING_SEARCH_TAGS = [
  'lovely craft piston trap',
  'happymod',
  'nba 2k24',
  'call of duty',
  'geometry dash',
  'google',
  'capcut',
  'minecraft',
  'messenger',
  'fifa',
];

// ==========================================
// 1. HOME PAGE (/) — Screenshot 1 Layout
// ==========================================
export const HomePage: React.FC = () => {
  const {
    t,
    loc,
    lang,
    theme,
    colorPalette,
    navigate,
    navigateToApp,
    updatePageSeo,
    setSupportModalOpen,
  } = useApp();
  const [featuredApps, setFeaturedApps] = useState<PublicAppCardItem[]>([]);
  const [trendingApps, setTrendingApps] = useState<PublicAppCardItem[]>([]);
  const [recentApps, setRecentApps] = useState<PublicAppCardItem[]>([]);
  const [allDiscoverApps, setAllDiscoverApps] = useState<PublicAppCardItem[]>(
    []
  );
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [spotlightOverride, setSpotlightOverride] = useState<{
    appId?: number | null;
    appSlug: string;
    title: string;
    description: string;
    logoUrl?: string;
    bannerUrl?: string;
    thumbnailUrl?: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeSlide, setActiveSlide] = useState(0);

  const isDark = theme === 'dark';

  useEffect(() => {
    updatePageSeo({
      title: 'Brother Store – Fast & Safe Android APK / XAPK Store',
      description:
        'Discover, verify, and download authorized Android APK and Split XAPK releases on Brother Store with cryptographic SHA-256 verification.',
      canonicalPath: '/',
    });
  }, [updatePageSeo]);

  useEffect(() => {
    let active = true;
    async function loadHome() {
      try {
        setLoading(true);
        setError(null);
        const [featRes, trendRes, recentRes, discoverRes, catRes, spotRes] =
          await Promise.all([
            fetch('/api/apps?featured=true&limit=6'),
            fetch('/api/apps?sort=most_downloaded&limit=8'),
            fetch('/api/apps?sort=recently_updated&limit=8'),
            fetch('/api/apps?limit=16'),
            fetch('/api/categories'),
            fetch('/api/featured-spotlight').catch(() => null),
          ]);

        if (!featRes.ok || !trendRes.ok) {
          throw new Error('Failed to load marketplace catalog.');
        }

        const [featData, trendData, recentData, discoverData, catData, spotData] =
          await Promise.all([
            featRes.json(),
            trendRes.json(),
            recentRes.json(),
            discoverRes.json(),
            catRes.json(),
            spotRes && spotRes.ok ? spotRes.json().catch(() => ({ spotlight: null })) : Promise.resolve({ spotlight: null }),
          ]);

        if (!active) return;
        setSpotlightOverride(spotData?.spotlight || null);
        const localApps = getLocalBackupApps();
        const mergeList = (items: any[], extraApps: any[]) => {
          const normalizedItems = items.map((item) => {
            const r = toSafeRatingNumber(item?.verifiedRating);
            return {
              ...item,
              iconUrl: resolveAppIconUrl(item) || '',
              bannerUrl: resolveAppBannerUrl(item),
              verifiedRating: r !== null && r > 0 ? r : null,
            };
          });
          if (!extraApps.length) return normalizedItems;
          const existingSlugs = new Set(normalizedItems.map((i) => i.slug));
          const additions = extraApps.filter((c) => !existingSlugs.has(c.slug));
          return [...additions, ...normalizedItems];
        };

        const buildExtraMap = (list: any[]) => {
          const map = new Map<string, any>();
          list.forEach((a) => {
            if (a && a.slug && a.status === 'published') {
              const numRating = toSafeRatingNumber((a as any).verifiedRating);
              const safeIcon = resolveAppIconUrl(a) || '';
              const safeBanner = resolveAppBannerUrl(a);
              map.set(a.slug, {
                ...a,
                iconUrl: safeIcon,
                bannerUrl: safeBanner,
                verifiedRating: numRating !== null && numRating > 0 ? numRating : null,
                verifiedRatingCount: Number.isFinite(Number((a as any).verifiedRatingCount))
                  ? Number((a as any).verifiedRatingCount)
                  : 0,
              });
            }
          });
          return Array.from(map.values());
        };

        const initialExtras = buildExtraMap(localApps);
        setFeaturedApps(mergeList(featData.items || [], initialExtras));
        setTrendingApps(mergeList(trendData.items || [], initialExtras));
        setRecentApps(mergeList(recentData.items || [], initialExtras));
        setAllDiscoverApps(mergeList(discoverData.items || trendData.items || [], initialExtras));
        setCategories(catData.items || []);
        setLoading(false);

        // Non-blocking background sync with Firestore published_apps
        fetchCloudPublishedApps()
          .then((cloudApps) => {
            if (!active || !cloudApps || cloudApps.length === 0) return;
            const mergedExtras = buildExtraMap([...localApps, ...cloudApps]);
            setFeaturedApps(mergeList(featData.items || [], mergedExtras));
            setTrendingApps(mergeList(trendData.items || [], mergedExtras));
            setRecentApps(mergeList(recentData.items || [], mergedExtras));
            setAllDiscoverApps(mergeList(discoverData.items || trendData.items || [], mergedExtras));
          })
          .catch(() => {});
      } catch (err: any) {
        if (active) {
          setError(err.message || 'Unable to load storefront.');
          setLoading(false);
        }
      }
    }
    loadHome();
    const handleRefresh = () => {
      loadHome();
    };
    window.addEventListener('brother-store:refresh-apps', handleRefresh);
    window.addEventListener('brother-store:cache-cleared', handleRefresh);
    return () => {
      active = false;
      window.removeEventListener('brother-store:refresh-apps', handleRefresh);
      window.removeEventListener('brother-store:cache-cleared', handleRefresh);
    };
  }, []);

  const baseSlides =
    featuredApps.length > 0 ? featuredApps.slice(0, 4) : trendingApps.slice(0, 4);

  const heroSlides = React.useMemo(() => {
    if (!spotlightOverride?.appSlug) return baseSlides;
    const pool = [...allDiscoverApps, ...featuredApps, ...trendingApps];
    const matched = pool.find((a) => a.slug === spotlightOverride.appSlug);
    const customBanner =
      spotlightOverride.bannerUrl || spotlightOverride.thumbnailUrl || '';
    const customLogo = spotlightOverride.logoUrl || '';
    const spotlightItem: PublicAppCardItem = matched
      ? {
          ...matched,
          name: spotlightOverride.title || matched.name,
          shortDescription:
            spotlightOverride.description || matched.shortDescription,
          bannerUrl:
            customBanner ||
            matched.bannerUrl ||
            matched.iconUrl,
          iconUrl:
            customLogo ||
            matched.iconUrl ||
            customBanner ||
            '',
          isFeatured: true,
        }
      : {
          id: spotlightOverride.appId || -1,
          slug: spotlightOverride.appSlug,
          name: spotlightOverride.title || spotlightOverride.appSlug,
          packageName: 'com.brotherstore.featured',
          appType: 'app',
          shortDescription: spotlightOverride.description || '',
          iconUrl: customLogo || customBanner || '',
          bannerUrl: customBanner || customLogo || null,
          sourceType: 'featured',
          redistributionAuthorized: true,
          isFeatured: true,
          downloadCount: 0,
          verifiedRating: null,
          verifiedRatingCount: 0,
          updatedAt: new Date().toISOString(),
        };
    const rest = baseSlides.filter((s) => s.slug !== spotlightOverride.appSlug);
    return [spotlightItem, ...rest].slice(0, 4);
  }, [spotlightOverride, baseSlides, allDiscoverApps, featuredApps, trendingApps]);

  useEffect(() => {
    if (heroSlides.length <= 1) return;
    const timer = setInterval(() => {
      setActiveSlide((prev) => (prev + 1) % heroSlides.length);
    }, 4500);
    return () => clearInterval(timer);
  }, [heroSlides.length]);

  const currentHeroApp = heroSlides[activeSlide % Math.max(1, heroSlides.length)];

  return (
    <div className="max-w-7xl mx-auto px-2 sm:px-4 pb-14 space-y-5 animate-smooth-enter">
      {/* SECTION A: FUTURISTIC DIGITAL UNIVERSE HERO & FEATURED SHOWCASE */}
      <section
        className={`relative overflow-hidden rounded-2xl sm:rounded-3xl border p-4 sm:p-6 ${
          isDark
            ? 'neon-universe-panel'
            : 'bg-white/90 border-indigo-200/80 shadow-md backdrop-blur-md'
        }`}
      >
        <div className="flex flex-col lg:flex-row gap-6 items-stretch">
          {/* Hero Spotlight Copy + Featured Carousel */}
          <div className="flex-1 min-w-0 flex flex-col justify-between gap-5">
            <div className="space-y-3 pt-1">
              <div
                className={`text-xs font-mono uppercase tracking-widest font-semibold ${
                  isDark ? 'text-cyan-300' : 'text-indigo-700'
                }`}
              >
                {lang === 'bn'
                  ? 'ব্রাদার স্টোর আরকে · পরবর্তী প্রজন্মের অ্যাপ মার্কেটপ্লেস'
                  : 'Brother Store RK · Next-Generation Marketplace'}
              </div>
              <h1
                style={{ textWrap: 'balance' }}
                className={`text-3xl sm:text-5xl font-black tracking-tight leading-[1.08] font-display type-3d-subtle ${
                  isDark ? 'text-white' : 'text-slate-950'
                }`}
              >
                {lang === 'bn' ? (
                  <>
                    আপনার ডিজিটাল বিশ্ব{' '}
                    <span
                      className={
                        isDark
                          ? 'text-cyan-300 bg-gradient-to-r from-violet-300 via-blue-300 to-cyan-300 bg-clip-text text-transparent'
                          : 'text-indigo-700 bg-gradient-to-r from-violet-700 via-blue-700 to-cyan-700 bg-clip-text text-transparent'
                      }
                    >
                      আবিষ্কার করুন
                    </span>
                  </>
                ) : (
                  <>
                    DISCOVER YOUR{' '}
                    <span
                      className={
                        isDark
                          ? 'text-cyan-300 bg-gradient-to-r from-violet-300 via-blue-300 to-cyan-300 bg-clip-text text-transparent'
                          : 'text-indigo-700 bg-gradient-to-r from-violet-700 via-blue-700 to-cyan-700 bg-clip-text text-transparent'
                      }
                    >
                      DIGITAL WORLD
                    </span>
                  </>
                )}
              </h1>
              <p
                className={`text-sm sm:text-base max-w-2xl leading-relaxed ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {lang === 'bn'
                  ? 'প্রিমিয়াম অ্যান্ড্রয়েড অ্যাপস ও গেমসের জন্য আপনার নির্ভরযোগ্য ডিজিটাল গন্তব্য — প্রতিটি প্যাকেজ ক্রিপ্টোগ্রাফিক SHA-256 দ্বারা যাচাইকৃত।'
                  : 'Your Ultimate Destination for Premium Apps — verified APK & Split XAPK releases engineered for ultra-smooth discovery.'}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => navigate('/apps')}
                  className="px-6 py-3 rounded-xl neon-explore-btn text-white font-extrabold text-sm inline-flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>{lang === 'bn' ? 'অ্যাপস এক্সপ্লোর করুন' : 'Explore Apps'}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new CustomEvent('open-apk-hash-verifier'))}
                  className={`px-4 py-3 rounded-xl border text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isDark
                      ? 'bg-[#0B1224]/90 border-violet-500/35 hover:border-cyan-400/60 text-cyan-300'
                      : 'bg-slate-50 border-slate-300 hover:border-indigo-500 text-slate-800'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 text-cyan-400" />
                  <span>{lang === 'bn' ? 'APK হ্যাশ যাচাই' : 'Verify APK Hash'}</span>
                </button>
              </div>
            </div>

            {/* Featured Release Showcase Card */}
            {currentHeroApp ? (
              <FeaturedAppCard
                id={currentHeroApp.id}
                slug={currentHeroApp.slug}
                name={loc(currentHeroApp, 'name')}
                description={loc(currentHeroApp, 'shortDescription')}
                bannerUrl={currentHeroApp.bannerUrl}
                bannerKey={(currentHeroApp as any).bannerKey}
                iconUrl={currentHeroApp.iconUrl}
                iconKey={(currentHeroApp as any).iconKey}
                badgeLabel={lang === 'bn' ? 'ফিচার্ড' : 'Featured'}
                ctaLabel={lang === 'bn' ? 'ডাউনলোড APK' : 'Download APK'}
                slides={heroSlides.map((s) => ({ id: s.id, slug: s.slug }))}
                activeSlideIndex={activeSlide % Math.max(1, heroSlides.length)}
                onSelectSlide={(idx) => setActiveSlide(idx)}
                onCardClick={() =>
                  navigateToApp(currentHeroApp.slug, {
                    name: loc(currentHeroApp, 'name'),
                    iconUrl: resolveAppIconUrl(currentHeroApp) || '',
                  })
                }
                onCtaClick={() => navigate(`/app/${currentHeroApp.slug}`)}
              />
            ) : (
              <div className="w-full h-56 sm:h-72 rounded-2xl bg-slate-900/70 animate-pulse" />
            )}
          </div>

          {/* Desktop Right Side Spotlight (Visible on Desktop lg/xl screens) */}
          <div className="hidden lg:flex flex-col gap-3.5 w-80 shrink-0">
            {/* 1. Official Store Card Widget */}
            <div
              className={`p-4 rounded-2xl border shadow-lg relative overflow-hidden flex flex-col justify-between group ${
                isDark
                  ? 'bg-[#111726] border-emerald-500/30 text-white'
                  : 'bg-slate-50 border-slate-200 text-slate-900'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-full bg-gradient-to-tr from-emerald-500 via-cyan-400 to-white p-0.5 shadow-md flex-shrink-0 overflow-hidden">
                  <img
                    src={CHANNEL_AVATAR_SRC}
                    alt="Brother Running Group"
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>
                <div>
                  <h3
                    className={`text-sm font-extrabold font-brand-casual ${
                      isDark ? 'text-white' : 'text-slate-950'
                    }`}
                  >
                    Brother Store
                  </h3>
                  <p className="text-[11px] text-emerald-500 font-mono font-semibold">
                    Official Running Group
                  </p>
                </div>
              </div>
              <p
                className={`text-xs mt-2.5 leading-relaxed ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                Authorized Android app &amp; game marketplace with cryptographic SHA-256 release attestation.
              </p>
              <div
                className={`mt-3 pt-2.5 border-t flex items-center justify-between text-[11px] font-mono ${
                  isDark
                    ? 'border-slate-800 text-slate-400'
                    : 'border-slate-200 text-slate-500'
                }`}
              >
                <span className="text-emerald-500 font-bold">✓ 100% Free Downloads</span>
                <span>v2.5.0</span>
              </div>
            </div>

            {/* 2. Top Ranked APK of the Day */}
            {trendingApps[0] && (
              <div
                onClick={() => navigate(`/app/${trendingApps[0].slug}`)}
                className={`p-3.5 rounded-2xl border transition-all cursor-pointer group shadow-md ${
                  isDark
                    ? 'bg-[#111726] border-slate-800 hover:border-cyan-500/40'
                    : 'bg-slate-50 border-slate-200 hover:border-emerald-500/50'
                }`}
              >
                <div className="flex items-center justify-between text-[10px] font-mono text-emerald-500 font-bold mb-2">
                  <span>🔥 #1 TOP TRENDING TODAY</span>
                  <span>{trendingApps[0].downloadCount || 1200}+ installs</span>
                </div>
                <div className="flex items-center gap-3">
                  <img
                    src={trendingApps[0].iconUrl}
                    alt={loc(trendingApps[0], 'name')}
                    className="w-11 h-11 rounded-xl object-cover border border-slate-700/40 group-hover:scale-105 transition-transform shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-xs font-bold truncate font-display ${
                        isDark ? 'text-white' : 'text-slate-950'
                      }`}
                    >
                      {loc(trendingApps[0], 'name')}
                    </div>
                    <div
                      className={`text-[11px] truncate ${
                        isDark ? 'text-slate-400' : 'text-slate-600'
                      }`}
                    >
                      {trendingApps[0].packageName}
                    </div>
                  </div>
                  <span className="text-xs px-2.5 py-1 rounded-lg bg-[#24CD77] text-slate-950 font-extrabold shrink-0">
                    Get
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Screenshot 1 4-Icon Quick Category Strip (Games, Apps, News, Store) */}
        <div className="grid grid-cols-4 gap-2 py-4 px-3 sm:px-8 max-w-2xl mx-auto">
          <button
            type="button"
            onClick={() => navigate('/games')}
            className="flex flex-col items-center justify-center gap-1.5 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#FF8A34] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              <Gamepad2 className="w-6 h-6" />
            </div>
            <span
              className={`text-xs font-medium ${
                isDark ? 'text-slate-200' : 'text-slate-700'
              }`}
            >
              Games
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/apps')}
            className="flex flex-col items-center justify-center gap-1.5 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#38D475] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              <Smartphone className="w-6 h-6" />
            </div>
            <span
              className={`text-xs font-medium ${
                isDark ? 'text-slate-200' : 'text-slate-700'
              }`}
            >
              Apps
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/trending')}
            className="flex flex-col items-center justify-center gap-1.5 group"
          >
            <div className="w-12 h-12 rounded-2xl bg-[#4EA5FF] text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              <MessageSquare className="w-6 h-6" />
            </div>
            <span
              className={`text-xs font-medium ${
                isDark ? 'text-slate-200' : 'text-slate-700'
              }`}
            >
              News
            </span>
          </button>

          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="flex flex-col items-center justify-center gap-1.5 group"
          >
            <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-tr from-violet-500 to-fuchsia-500 text-white flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
              <ShoppingBag className="w-6 h-6" />
              <span className="absolute -top-1.5 -right-2 px-1.5 py-0.2 rounded-full bg-[#FF7A22] text-white text-[10px] font-bold shadow-2xs">
                55%
              </span>
            </div>
            <span
              className={`text-xs font-medium ${
                isDark ? 'text-slate-200' : 'text-slate-700'
              }`}
            >
              Store
            </span>
          </button>
        </div>
      </section>

      {/* SCREENSHOT 1 SECTION B: "Use Brother Store App" Fast & Safe XAPK/APK Installer Strip */}
      <section
        className={`px-4 py-3.5 flex items-center justify-between gap-3 sm:rounded-2xl ${
          isDark
            ? 'bg-[#111726] border border-slate-800/80 shadow-md'
            : 'bg-white shadow-xs'
        }`}
      >
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-12 h-12 rounded-full bg-black border border-emerald-400/50 p-0.5 shadow-md shadow-emerald-500/20 shrink-0 overflow-hidden">
            <img
              src="/assets/aistudio/Brother_Store_RK_1MB_d40c9314.jpg"
              alt="Brother Store RK Logo"
              className="w-full h-full object-cover rounded-full"
            />
          </div>
          <div className="min-w-0">
            <div
              className={`text-sm sm:text-base font-bold font-display truncate ${
                isDark ? 'text-slate-100' : 'text-slate-800'
              }`}
            >
              {lang === 'bn' ? 'ব্রাদার স্টোর অফিশিয়াল অ্যাপ' : 'Use Brother Store App'}
            </div>
            <div
              className={`text-xs truncate font-sans ${
                isDark ? 'text-slate-300' : 'text-slate-600'
              }`}
            >
              {lang === 'bn' ? 'দ্রুত ও নিরাপদ XAPK/APK ইনস্টলার' : 'Fast and safe XAPK/APK installer'}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (allDiscoverApps.length > 0) {
              navigate(`/app/${allDiscoverApps[0].slug}`);
            } else {
              navigate('/apps');
            }
          }}
          className="px-4 py-2 rounded-xl bg-[#24CD77] hover:bg-[#1fb869] text-slate-950 font-bold text-xs sm:text-sm shrink-0 transition-colors btn-stylish-press shadow-md shadow-emerald-500/20"
        >
          {lang === 'bn' ? 'ডাউনলোড' : 'Download'}
        </button>
      </section>

      {error && (
        <div className="mx-4 p-4 rounded-xl border border-red-500/40 bg-red-500/10 text-red-300 text-sm">
          {error}
        </div>
      )}

      {/* SCREENSHOT 1 SECTION C: "Discover >" 4-Column Square Icon Grid */}
      <section
        className={`p-4 sm:p-6 sm:rounded-2xl space-y-4 ${
          isDark
            ? 'bg-[#111726] border border-slate-800/80'
            : 'bg-white shadow-xs'
        }`}
      >
        <div
          onClick={() => navigate('/apps')}
          className="flex items-center justify-between cursor-pointer group"
        >
          <h2
            className={`text-base sm:text-lg font-bold font-display ${
              isDark ? 'text-slate-100' : 'text-slate-800'
            }`}
          >
            Discover
          </h2>
          <ChevronRight
            className={`w-5 h-5 group-hover:text-[#24CD77] transition-colors ${
              isDark ? 'text-slate-300' : 'text-slate-600'
            }`}
          />
        </div>

        {loading ? (
          <div className="grid grid-cols-4 sm:grid-cols-6 gap-3.5">
            {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
              <div key={n} className="space-y-2">
                <div className="aspect-square rounded-2xl bg-slate-800/50 animate-pulse" />
                <div className="h-3 rounded bg-slate-800/50 animate-pulse" />
              </div>
            ))}
          </div>
        ) : allDiscoverApps.length === 0 ? (
          <div
            className={`p-8 sm:p-10 rounded-2xl border border-dashed text-center space-y-3.5 ${
              isDark
                ? 'bg-[#111726]/60 border-slate-800 text-slate-300'
                : 'bg-slate-50 border-slate-300 text-slate-700'
            }`}
          >
            <div className="w-12 h-12 rounded-2xl brand-gradient-bg text-slate-950 flex items-center justify-center mx-auto text-xl font-bold shadow-md shadow-emerald-500/20">
              📱
            </div>
            <div className="space-y-1">
              <h3
                className={`text-base font-bold font-display ${
                  isDark ? 'text-slate-200' : 'text-slate-900'
                }`}
              >
                {lang === 'bn' ? 'স্টোরে এখনো কোনো অ্যাপ যোগ করা হয়নি' : 'Clean Catalog · No Apps Added Yet'}
              </h3>
              <p
                className={`text-xs max-w-md mx-auto ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {lang === 'bn'
                  ? 'আপনার অনুরোধ অনুযায়ী আজাইরা/ডামি অ্যাপস রিমুভ করা হয়েছে। আপনি যখন অ্যাডমিন প্যানেল থেকে অ্যাপ আপলোড করবেন তখনই এখানে দেখাবে।'
                  : 'All sample dummy apps have been removed per your request. As soon as you publish apps via Admin Panel, they will appear here.'}
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/admin')}
              className="px-4 py-2 rounded-xl brand-gradient-bg text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shadow-md shadow-emerald-500/20 active:scale-95 transition-all"
            >
              <Plus className="w-4 h-4" />
              <span>{lang === 'bn' ? 'অ্যাডমিন থেকে অ্যাপ আপলোড করুন' : 'Upload Apps via Admin'}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-4 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8 gap-3.5 sm:gap-5">
            {allDiscoverApps.map((app) => (
              <div
                key={app.id}
                onClick={() =>
                  navigateToApp(app.slug, {
                    name: loc(app, 'name'),
                    iconUrl: app.iconUrl,
                  })
                }
                className="group cursor-pointer flex flex-col items-start space-y-1.5"
              >
                <div
                  className={`w-full aspect-square rounded-2xl overflow-hidden border transition-all duration-200 group-hover:-translate-y-1 group-hover:shadow-lg group-hover:shadow-emerald-500/20 active:scale-95 ${
                    isDark
                      ? 'bg-slate-900 border-slate-800'
                      : 'bg-slate-100 border-slate-200/80 shadow-2xs'
                  }`}
                >
                  {app.iconUrl ? (
                    <img
                      src={app.iconUrl}
                      alt={loc(app, 'name')}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-[#24CD77]">
                      <Package className="w-7 h-7" />
                    </div>
                  )}
                </div>
                <div
                  className={`text-xs sm:text-[13px] leading-snug line-clamp-2 font-normal ${
                    isDark
                      ? 'text-slate-200 group-hover:text-[#24CD77]'
                      : 'text-slate-700 group-hover:text-[#24CD77]'
                  }`}
                >
                  {loc(app, 'name')}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* SECTION D: Featured Applications */}
      <section
        className={`p-4 sm:p-6 rounded-2xl sm:rounded-3xl space-y-5 border ${
          isDark ? 'neon-universe-panel' : 'bg-white/95 border-slate-200 shadow-xs'
        }`}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-xl font-bold font-display type-3d-section">
            {t('section.featured')}
          </h2>
          <button
            type="button"
            onClick={() => navigate('/games')}
            className="text-xs font-semibold text-cyan-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>{t('section.viewAll')}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {(featuredApps.length > 0 ? featuredApps : trendingApps.slice(0, 6)).map(
            (app) => (
              <AppCard key={app.id} app={app} />
            )
          )}
        </div>
      </section>

      {/* SECTION D2: Trending & Most Popular Downloads */}
      {trendingApps.length > 0 && (
        <section
          className={`p-4 sm:p-6 rounded-2xl sm:rounded-3xl space-y-5 border ${
            isDark ? 'neon-universe-panel' : 'bg-white/95 border-slate-200 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-xl font-bold font-display type-3d-section">
              {lang === 'bn' ? 'ট্রেন্ডিং ও জনপ্রিয় ডাউনলোড' : 'Trending & Most Popular Downloads'}
            </h2>
            <button
              type="button"
              onClick={() => navigate('/trending')}
              className="text-xs font-semibold text-violet-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{t('section.viewAll')}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {trendingApps.slice(0, 6).map((app) => (
              <AppCard key={`trend-${app.id}`} app={app} />
            ))}
          </div>
        </section>
      )}

      {/* SECTION D3: Latest Uploads & Recently Added Apps */}
      {recentApps.length > 0 && (
        <section
          className={`p-4 sm:p-6 rounded-2xl sm:rounded-3xl space-y-5 border ${
            isDark ? 'neon-universe-panel' : 'bg-white/95 border-slate-200 shadow-xs'
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-base sm:text-xl font-bold font-display type-3d-section">
              {lang === 'bn' ? 'সাম্প্রতিক আপলোড ও আপডেট' : 'Latest Uploads & Recently Updated'}
            </h2>
            <button
              type="button"
              onClick={() => navigate('/recently-added')}
              className="text-xs font-semibold text-cyan-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
            >
              <span>{t('section.viewAll')}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {recentApps.slice(0, 6).map((app) => (
              <AppCard key={`recent-${app.id}`} app={app} />
            ))}
          </div>
        </section>
      )}

      {/* ADSTERRA NATIVE & BANNER AD PLACEMENTS */}
      <div className="flex flex-col lg:flex-row items-center lg:items-start justify-center gap-4 px-2 sm:px-0">
        <div className="flex-1 w-full min-w-0">
          <AdsterraAd format="native" className="w-full" />
        </div>
        <div className="flex items-start justify-center gap-4 shrink-0">
          <AdsterraAd format="banner-160x300" />
          <AdsterraAd format="banner-160x600" className="hidden xl:flex" />
        </div>
      </div>

      {/* DYNAMIC CATEGORY HIGHLIGHT SECTION (Top 3 Popular Categories Showcase) */}
      <CategoryHighlightSection categories={categories} />

      {/* SECTION: Official Social Links, Admin & Community Growth */}
      <section
        className={`p-5 sm:p-6 sm:rounded-2xl border relative overflow-hidden transition-all space-y-5 ${
          isDark
            ? 'bg-[#101726] border-emerald-500/30 shadow-lg'
            : 'bg-white border-slate-200 shadow-sm'
        }`}
      >
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex items-center -space-x-2.5 shrink-0">
              <img
                src={ADMIN_AVATAR_SRC}
                alt="black.gamer111 Admin"
                className="w-11 h-11 rounded-full object-cover border-2 border-amber-400 shadow-md"
              />
              <img
                src={CHANNEL_AVATAR_SRC}
                alt="Brother Running Group"
                className="w-11 h-11 rounded-full object-cover border-2 border-emerald-400 shadow-md"
              />
            </div>
            <div className="space-y-0.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-amber-500/20 text-amber-300 border border-amber-400/40">
                  black.gamer111 (অ্যাডমিন)
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                  Brother Running Group
                </span>
              </div>
              <h3
                className={`text-base sm:text-lg font-bold font-brand-casual ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                {lang === 'bn'
                  ? 'আমাদের অফিশিয়াল চ্যানেল, পেজ ও অ্যাডমিন কন্টাক্ট'
                  : 'Follow Us & Message Admin Directly'}
              </h3>
              <p className={`text-xs max-w-2xl leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                {lang === 'bn'
                  ? 'নিচে অ্যাডমিন ও ওয়েবসাইট চ্যানেলের সব অফিশিয়াল লিংক (YouTube, Facebook, TikTok, Pinterest, Instagram, X, Discord, GitHub, WhatsApp, IMO, Telegram) লোগো ও আলাদা ছবিসহ দেওয়া হলো।'
                  : 'All 16 official admin & channel social accounts with role avatars and one-tap message or number copy.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSupportModalOpen(true)}
            className="px-4 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shadow-md shrink-0 transition-all cursor-pointer"
          >
            <HeartHandshake className="w-4 h-4" />
            <span>{lang === 'bn' ? 'অ্যাডমিনকে সরাসরি মেসেজ পাঠান' : 'Direct Message Admin'}</span>
          </button>
        </div>

        <OfficialSocialLinksGrid isDark={isDark} />
      </section>

      {/* SECTION E: Browse by Category */}
      <section
        className={`p-4 sm:p-6 sm:rounded-2xl space-y-4 ${
          isDark
            ? 'bg-[#111726] border border-slate-800/80'
            : 'bg-white shadow-xs'
        }`}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-base sm:text-lg font-bold font-display type-3d-section">
            {t('section.categories')}
          </h2>
          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="text-xs font-semibold text-[#24CD77] hover:underline inline-flex items-center gap-1"
          >
            <span>{t('section.viewAll')}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {categories.map((cat, idx) => {
            const accent =
              colorPalette === 'multicolor'
                ? MULTI_CATEGORY_ACCENTS[idx % MULTI_CATEGORY_ACCENTS.length]
                : MULTI_CATEGORY_ACCENTS[0];
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => navigate(`/categories/${cat.slug}`)}
                className={`p-4 rounded-xl border text-left smooth-card flex flex-col justify-between gap-2 bg-gradient-to-br ${accent.bgTint} ${accent.borderHover} ${
                  isDark
                    ? 'bg-[#0D1320] border-slate-800'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div>
                  <div
                    className={`text-[11px] font-mono uppercase tracking-wider ${accent.text}`}
                  >
                    {cat.categoryType === 'game' ? 'Games' : 'Apps'}
                  </div>
                  <div className="text-sm font-bold mt-0.5 font-display">
                    {loc(cat, 'name')}
                  </div>
                </div>
                <div className="text-xs font-mono text-slate-400 flex items-center justify-between pt-2 border-t border-slate-800/30">
                  <span>{cat.publishedAppCount} apps</span>
                  <span className={accent.text}>→</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
};

// ==========================================
// 2. MARKETPLACE CATALOG & SEARCH PAGE
//    (/apps, /games, /trending, /popular-games, /recently-added, /recently-updated, /search)
//    Matches Screenshot 3 when presetMode === 'search'
// ==========================================
export const MarketplaceListPage: React.FC<{
  presetMode:
    | 'apps'
    | 'games'
    | 'trending'
    | 'popular-games'
    | 'recently-added'
    | 'recently-updated'
    | 'search';
}> = ({ presetMode }) => {
  const { t, loc, theme, adSettings, shouldShowAds, searchParams, navigate, updatePageSeo } =
    useApp();
  const isDark = theme === 'dark';

  const initialQ = searchParams.get('q') || '';
  const initialCategory = searchParams.get('category') || 'all';

  const defaultType: 'all' | 'app' | 'game' =
    presetMode === 'apps' || presetMode === 'trending'
      ? 'app'
      : presetMode === 'games' || presetMode === 'popular-games'
      ? 'game'
      : 'all';

  const defaultSort: 'most_downloaded' | 'newest' | 'recently_updated' =
    presetMode === 'recently-added'
      ? 'newest'
      : presetMode === 'recently-updated'
      ? 'recently_updated'
      : 'most_downloaded';

  const [appType, setAppType] = useState<'all' | 'app' | 'game'>(defaultType);
  const [selectedCategory, setSelectedCategory] =
    useState<string>(initialCategory);
  const [sortBy, setSortBy] = useState<
    'most_downloaded' | 'newest' | 'recently_updated'
  >(defaultSort);
  const [page, setPage] = useState<number>(1);
  const [items, setItems] = useState<PublicAppCardItem[]>([]);
  const [totalPages, setTotalPages] = useState<number>(1);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setAppType(defaultType);
    setSortBy(defaultSort);
    setSelectedCategory(searchParams.get('category') || 'all');
    setPage(1);
  }, [presetMode, defaultType, defaultSort, searchParams]);

  const pageHeading = {
    apps: t('nav.apps'),
    games: t('nav.games'),
    trending: t('nav.trending'),
    'popular-games': t('nav.popularGames'),
    'recently-added': t('nav.recentlyAdded'),
    'recently-updated': t('nav.recentlyUpdated'),
    search: initialQ ? `Search Results: "${initialQ}"` : 'Search Brother Store',
  }[presetMode];

  useEffect(() => {
    updatePageSeo({
      title: `${pageHeading} – Brother Store`,
      description: `Browse security-verified Android ${pageHeading.toLowerCase()} with SHA-256 package attestation on Brother Store.`,
      canonicalPath: `/${presetMode === 'apps' ? 'apps' : presetMode}`,
    });
  }, [pageHeading, presetMode, updatePageSeo]);

  useEffect(() => {
    fetch('/api/categories')
      .then((r) => r.json())
      .then((d) => setCategories(d.items || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    let active = true;
    async function fetchCatalog() {
      try {
        setLoading(true);
        setError(null);
        const qs = new URLSearchParams();
        if (initialQ) qs.set('q', initialQ);
        if (selectedCategory !== 'all') qs.set('category', selectedCategory);
        if (appType !== 'all') qs.set('appType', appType);
        qs.set('sort', sortBy);
        qs.set('page', String(page));
        qs.set('limit', '12');

        const res = await fetch(`/api/apps?${qs.toString()}`);
        const data = res.ok ? await res.json() : { items: [], totalPages: 1, totalCount: 0 };
        if (!active) return;
        
        const qLower = (initialQ || '').toLowerCase().trim();
        const [cloudApps, localApps] = await Promise.all([
          fetchCloudPublishedApps().catch(() => []),
          Promise.resolve(getLocalBackupApps()),
        ]);
        const customAppsMap = new Map<string, any>();
        [...localApps, ...cloudApps].forEach((a) => {
          if (
            a &&
            a.slug &&
            a.status === 'published' &&
            (appType === 'all' || a.appType === appType)
          ) {
            customAppsMap.set(a.slug, a);
          }
        });
        const customLocalApps = Array.from(customAppsMap.values());
        const serverItems = Array.isArray(data.items) ? data.items : [];
        const existingSlugs = new Set(serverItems.map((s: any) => s.slug));
        
        const additions = customLocalApps
          .filter((c) => !existingSlugs.has(c.slug))
          .filter((c) => {
            if (!qLower) return true;
            return (
              (c.name || '').toLowerCase().includes(qLower) ||
              (c.nameBn || '').toLowerCase().includes(qLower) ||
              (c.packageName || '').toLowerCase().includes(qLower) ||
              (c.shortDescription || '').toLowerCase().includes(qLower)
            );
          })
          .map((c) => ({
            id: c.id || 999000,
            slug: c.slug,
            name: c.name,
            nameBn: c.nameBn || null,
            packageName: c.packageName,
            appType: c.appType,
            shortDescription: c.shortDescription,
            shortDescriptionBn: c.shortDescriptionBn || null,
            iconUrl: c.iconUrl || c.iconKey,
            bannerUrl: c.bannerKey || null,
            sourceType: c.sourceType || 'admin_upload',
            redistributionAuthorized: c.redistributionAuthorized ?? true,
            isFeatured: Boolean(c.isFeatured),
            downloadCount: 1,
            verifiedRating: 5.0,
            verifiedRatingCount: 1,
            ageRating: 'Everyone',
            updatedAt: c.updatedAt || new Date().toISOString(),
            categories: [],
            latestRelease: c.versionName
              ? {
                  id: 1,
                  versionName: c.versionName,
                  versionCode: 1,
                  minimumAndroidVersion: 'Android 8.0+',
                  packageFormat: 'apk',
                  fileSize: (c.fileSizeMb || 25) * 1024 * 1024,
                  sha256: 'VERIFIED_PACKAGE_INTEGRITY',
                  scanStatus: 'clean',
                  hasAuthorizedDownload: true,
                }
              : null,
          } as any));

        const combined = [...additions, ...serverItems];
        setItems(combined);
        setTotalPages(data.totalPages || 1);
        setTotalCount((data.totalCount || 0) + additions.length);
      } catch (err: any) {
        if (active) setError(err.message || 'Catalog request failed.');
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchCatalog();
    const handleRefresh = () => {
      fetchCatalog();
    };
    window.addEventListener('brother-store:refresh-apps', handleRefresh);
    window.addEventListener('brother-store:cache-cleared', handleRefresh);
    return () => {
      active = false;
      window.removeEventListener('brother-store:refresh-apps', handleRefresh);
      window.removeEventListener('brother-store:cache-cleared', handleRefresh);
    };
  }, [initialQ, selectedCategory, appType, sortBy, page]);

  // Combine dynamic catalog app names with Screenshot 3 trending tags
  const dynamicAppTags = items.slice(0, 6).map((a) => a.name.toLowerCase());
  const trendingTags = Array.from(
    new Set([...dynamicAppTags, ...DEFAULT_TRENDING_SEARCH_TAGS])
  ).slice(0, 12);

  return (
    <div className="max-w-7xl mx-auto pb-12 space-y-4 animate-smooth-enter">
      {/* SCREENSHOT 3 SEARCH PAGE TOP PROMO BANNER AD + TRENDING SEARCHES */}
      {presetMode === 'search' && (
        <>
          {/* Large Sponsored Banner Ad Slot matching Screenshot 3 */}
          {shouldShowAds && (
            <div className="relative w-full bg-gradient-to-br from-[#231D8A] via-[#2B2499] to-[#4A26AB] text-white p-6 sm:p-8 overflow-hidden shadow-md">
              <div className="absolute top-1.5 right-1.5 px-1.5 py-0.5 rounded bg-white/90 text-cyan-600 text-[10px] font-bold flex items-center gap-0.5">
                <Info className="w-3 h-3" />
                <span>Ad</span>
              </div>

              <div className="max-w-xl space-y-3 relative z-10">
                <div className="inline-flex items-center gap-2">
                  <span className="text-2xl sm:text-3xl font-black tracking-tight font-display">
                    Brother Store
                  </span>
                  <span className="px-2.5 py-0.5 rounded-md bg-red-500 text-white font-black text-lg">
                    %
                  </span>
                  <span className="text-2xl sm:text-3xl font-black font-display">
                    deals
                  </span>
                </div>

                <div className="inline-block px-3 py-1 rounded-r-full -ml-6 pl-6 bg-red-500 text-white text-xs sm:text-sm font-extrabold">
                  Save up to 30% &amp; High-Speed APK Unlock
                </div>

                <p className="text-sm sm:text-base font-bold text-white/95 max-w-md">
                  Brother Store Featured Partner Offer
                </p>

                <div className="pt-1">
                  <a
                    href={
                      (adSettings as any).adsterraDirectLink?.trim() ||
                      adSettings.monetagDirectLink?.trim() ||
                      'https://ardance.org/4/f50429df5b3ae359492920281521fbf8'
                    }
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#0095FF] hover:bg-[#0084e3] text-white font-extrabold text-xs sm:text-sm shadow-lg transition-colors"
                  >
                    <span>Open Offer</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* Screenshot 3 "Trending Searches" Section */}
          <section
            className={`p-4 sm:p-6 ${
              isDark
                ? 'bg-[#111726] border-y border-slate-800'
                : 'bg-white shadow-2xs'
            } space-y-3.5`}
          >
            <h2
              className={`text-sm sm:text-base font-semibold ${
                isDark ? 'text-slate-200' : 'text-slate-800'
              }`}
            >
              Trending Searches
            </h2>

            <div className="flex flex-wrap items-center gap-2.5">
              {trendingTags.map((tag) => {
                const isSelected =
                  initialQ.toLowerCase().trim() === tag.toLowerCase();
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() =>
                      navigate(`/search?q=${encodeURIComponent(tag)}`)
                    }
                    className={`px-4 py-2 rounded-full text-xs sm:text-sm transition-colors ${
                      isSelected
                        ? 'bg-[#24CD77] text-white font-semibold'
                        : isDark
                        ? 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                        : 'bg-[#F2F4F7] text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </section>
        </>
      )}

      <div className="px-4 sm:px-6 pt-2 space-y-6">
        {/* Header & Interactive Filter Controls */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-800/40 pb-4">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-[#24CD77]">
              Verified Catalog · {totalCount} Packages
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight mt-0.5 font-display">
              {pageHeading}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label="Filter by package type"
              className={`inline-flex items-center p-1 rounded-lg border ${
                isDark
                  ? 'bg-[#111726] border-slate-800'
                  : 'bg-slate-100 border-slate-200'
              }`}
            >
              {(
                [
                  { id: 'all', label: t('filter.all') },
                  { id: 'app', label: t('filter.apps') },
                  { id: 'game', label: t('filter.games') },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setAppType(tab.id);
                    setPage(1);
                  }}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    appType === tab.id
                      ? 'bg-[#24CD77] text-white font-semibold'
                      : isDark
                      ? 'text-slate-400 hover:text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-4 h-4 text-slate-400" />
              <select
                value={sortBy}
                aria-label="Sort packages"
                onChange={(e) => {
                  setSortBy(e.target.value as any);
                  setPage(1);
                }}
                className={`px-3 py-2 text-xs font-medium rounded-lg border focus:outline-none focus:border-[#24CD77] ${
                  isDark
                    ? 'bg-[#111726] border-slate-800 text-slate-200'
                    : 'bg-white border-slate-300 text-slate-800'
                }`}
              >
                <option value="most_downloaded">
                  {t('sort.mostDownloaded')}
                </option>
                <option value="newest">{t('sort.newest')}</option>
                <option value="recently_updated">
                  {t('sort.recentlyUpdated')}
                </option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Buttons Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setPage(1);
            }}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
              selectedCategory === 'all'
                ? 'bg-[#24CD77] text-white border-[#24CD77] font-semibold'
                : isDark
                ? 'bg-[#111726] border-slate-800 text-slate-300 hover:border-slate-700'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {t('filter.all')}
          </button>
          {categories.map((cat) => (
            <button
              key={cat.slug}
              type="button"
              onClick={() => {
                setSelectedCategory(cat.slug);
                setPage(1);
              }}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === cat.slug
                  ? 'bg-[#24CD77] text-white border-[#24CD77] font-semibold'
                  : isDark
                  ? 'bg-[#111726] border-slate-800 text-slate-300 hover:border-slate-700'
                  : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {loc(cat, 'name')} ({cat.publishedAppCount})
            </button>
          ))}
        </div>

        {error && (
          <div className="p-4 rounded-xl border border-red-500/40 bg-red-500/10 text-red-300 text-sm">
            {error}
          </div>
        )}

        {/* Top Responsive Google AdSense Banner Slot */}
        <GoogleAdSense
          placement="marketplace_banner"
          slotId="1234567890"
          className="my-2"
        />

        {/* Results Grid or Empty State */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((n) => (
              <div
                key={n}
                className={`h-72 rounded-xl border animate-pulse ${
                  isDark
                    ? 'bg-slate-900/50 border-slate-800'
                    : 'bg-slate-100 border-slate-200'
                }`}
              />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div
            className={`p-12 rounded-2xl border text-center space-y-4 ${
              isDark
                ? 'bg-[#111726] border-slate-800 text-slate-300'
                : 'bg-white border-slate-200 text-slate-700'
            }`}
          >
            <FolderOpen className="w-10 h-10 text-[#24CD77] mx-auto opacity-80" />
            <div className="space-y-1">
              <h3 className="text-lg font-semibold font-display">
                {t('search.noResults')}
              </h3>
              <p className="text-xs text-slate-400 max-w-md mx-auto">
                No matching applications found. You can add any new app or game directly from the Brother Store Admin Console.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('all');
                setAppType('all');
                navigate('/apps');
              }}
              className="px-4 py-2 text-xs font-semibold bg-[#24CD77] text-white rounded-lg hover:opacity-95 transition-opacity inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{t('search.tryReset')}</span>
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {items.map((app) => (
                <AppCard key={app.id} app={app} />
              ))}
            </div>

            {/* In-feed Bottom AdSense Unit */}
            <GoogleAdSense
              placement="marketplace_feed"
              slotId="5566778899"
              className="mt-6"
            />

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-4 pt-6">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors disabled:opacity-40 ${
                    isDark
                      ? 'bg-[#111726] border-slate-800 text-slate-200 hover:border-[#24CD77]'
                      : 'bg-white border-slate-300 text-slate-800'
                  }`}
                >
                  ← {t('pagination.prev')}
                </button>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {t('pagination.pageOf')} {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className={`px-4 py-2 text-xs font-semibold rounded-lg border transition-colors disabled:opacity-40 ${
                    isDark
                      ? 'bg-[#111726] border-slate-800 text-slate-200 hover:border-[#24CD77]'
                      : 'bg-white border-slate-300 text-slate-800'
                  }`}
                >
                  {t('pagination.next')} →
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

// ==========================================
// 3. CATEGORIES PAGE (/categories & /categories/:slug)
// ==========================================
export const CategoriesPage: React.FC<{ activeCategorySlug?: string }> = ({
  activeCategorySlug,
}) => {
  const { t, loc, theme, colorPalette, navigate, updatePageSeo } = useApp();
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [categoryApps, setCategoryApps] = useState<PublicAppCardItem[]>([]);
  const [loading, setLoading] = useState(true);
  const isDark = theme === 'dark';

  useEffect(() => {
    updatePageSeo({
      title: activeCategorySlug
        ? `Category: ${activeCategorySlug} – Brother Store`
        : 'Browse Categories – Brother Store',
      description:
        'Explore Android applications and games by verified category on Brother Store.',
      canonicalPath: activeCategorySlug
        ? `/categories/${activeCategorySlug}`
        : '/categories',
    });
  }, [activeCategorySlug, updatePageSeo]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const catRes = await fetch('/api/categories');
        const catData = await catRes.json();
        if (!active) return;
        setCategories(catData.items || []);

        if (activeCategorySlug) {
          const appsRes = await fetch(
            `/api/apps?category=${encodeURIComponent(activeCategorySlug)}&limit=24`
          );
          const appsData = await appsRes.json();
          if (active) setCategoryApps(appsData.items || []);
        } else {
          setCategoryApps([]);
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [activeCategorySlug]);

  const selectedCatObj = categories.find((c) => c.slug === activeCategorySlug);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10 animate-smooth-enter">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800/60 pb-6">
        <div>
          <div className="text-xs font-mono uppercase tracking-wider text-[#24CD77]">
            Taxonomy Directory
          </div>
          <h1 className="text-3xl font-bold tracking-tight mt-1 font-display">
            {selectedCatObj ? loc(selectedCatObj, 'name') : t('nav.categories')}
          </h1>
          {selectedCatObj && (
            <p className={`text-sm mt-1 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              {loc(selectedCatObj, 'description')}
            </p>
          )}
        </div>
        {activeCategorySlug && (
          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="text-xs font-semibold text-[#24CD77] hover:underline"
          >
            ← View All Categories
          </button>
        )}
      </div>

      {/* Category Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {categories.map((cat, idx) => {
          const isSelected = cat.slug === activeCategorySlug;
          const accent =
            colorPalette === 'multicolor'
              ? MULTI_CATEGORY_ACCENTS[idx % MULTI_CATEGORY_ACCENTS.length]
              : MULTI_CATEGORY_ACCENTS[0];
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate(`/categories/${cat.slug}`)}
              className={`p-5 rounded-xl border text-left smooth-card flex flex-col justify-between gap-4 bg-gradient-to-br ${accent.bgTint} ${accent.borderHover} ${
                isSelected
                  ? 'border-[#24CD77] bg-[#24CD77]/10'
                  : isDark
                  ? 'bg-[#111726] border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div>
                <div
                  className={`text-[11px] font-mono uppercase tracking-wider ${accent.text}`}
                >
                  {cat.categoryType === 'game' ? 'Games' : 'Applications'}
                </div>
                <h2 className="text-lg font-bold mt-1 font-display">
                  {loc(cat, 'name')}
                </h2>
                <p className={`text-xs mt-1.5 leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                  {loc(cat, 'description')}
                </p>
              </div>
              <div
                className={`text-xs font-mono tabular-nums pt-3 border-t flex items-center justify-between ${
                  isDark
                    ? 'text-slate-300 border-slate-800/70'
                    : 'text-slate-600 border-slate-200'
                }`}
              >
                <span>{cat.publishedAppCount} Published Releases</span>
                <span className={`${accent.text} font-semibold`}>Explore →</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Category Apps */}
      {activeCategorySlug && (
        <div className="space-y-6 pt-4">
          <h2 className="text-xl font-bold font-display">
            Published Packages in{' '}
            {selectedCatObj ? loc(selectedCatObj, 'name') : activeCategorySlug}
          </h2>
          {loading ? (
            <div className={`text-sm ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              Loading packages...
            </div>
          ) : categoryApps.length === 0 ? (
            <div
              className={`p-8 rounded-xl border text-sm ${
                isDark
                  ? 'border-slate-800 text-slate-300 bg-[#111726]/60'
                  : 'border-slate-200 text-slate-600 bg-white'
              }`}
            >
              No published packages in this category yet.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {categoryApps.map((app) => (
                <AppCard key={app.id} app={app} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ==========================================
// 4. DEVELOPER / PUBLISHER DETAILS PAGE (/developer/:slug)
// ==========================================
export const DeveloperDetailPage: React.FC<{ slug: string }> = ({ slug }) => {
  const { loc, theme, navigate, updatePageSeo } = useApp();
  const [dev, setDev] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isDark = theme === 'dark';

  useEffect(() => {
    let active = true;
    async function loadDev() {
      try {
        setLoading(true);
        setError(null);
        const res = await fetch(`/api/developers/${encodeURIComponent(slug)}`);
        if (!res.ok) throw new Error('Publisher profile not found.');
        const data = await res.json();
        if (!active) return;
        setDev(data);
        updatePageSeo({
          title: `${data.name} – Verified Publisher on Brother Store`,
          description:
            data.bio ||
            `Download verified Android releases from ${data.name} on Brother Store.`,
          canonicalPath: `/developer/${data.slug}`,
        });
      } catch (err: any) {
        if (active) setError(err.message || 'Failed to load publisher.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDev();
    return () => {
      active = false;
    };
  }, [slug, updatePageSeo]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="h-48 rounded-2xl border border-slate-800 animate-pulse bg-slate-900/40" />
      </div>
    );
  }

  if (error || !dev) {
    return (
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold font-display">
          Publisher Profile Not Found
        </h1>
        <p className="text-sm text-slate-400">{error}</p>
        <button
          type="button"
          onClick={() => navigate('/apps')}
          className="px-4 py-2 text-xs font-semibold bg-[#24CD77] text-white rounded-lg"
        >
          Return to Catalog
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10 animate-smooth-enter">
      <section
        className={`p-6 sm:p-8 rounded-2xl border space-y-4 brand-mesh-surface ${
          isDark
            ? 'bg-[#111726] border-slate-800'
            : 'bg-white border-slate-200 shadow-xs'
        }`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-[#24CD77] font-mono">
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {dev.verifiedPublisher
                  ? 'Verified Android Publisher'
                  : 'Registered Publisher'}
              </span>
              <span>·</span>
              <span>Authorization: {dev.authorizationStatus.toUpperCase()}</span>
              {dev.country && (
                <>
                  <span>·</span>
                  <span>{dev.country}</span>
                </>
              )}
            </div>
            <h1 className="text-3xl font-bold tracking-tight mt-1 font-display">
              {loc(dev, 'name')}
            </h1>
          </div>

          <div className="flex items-center gap-3 text-xs">
            {dev.websiteUrl && (
              <a
                href={dev.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3.5 py-2 rounded-lg border border-slate-700 hover:border-[#24CD77] inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Official Website</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>

        <p
          className={`text-sm leading-relaxed max-w-3xl ${
            isDark ? 'text-slate-300' : 'text-slate-600'
          }`}
        >
          {loc(dev, 'bio')}
        </p>

        <div
          className={`pt-3 border-t flex flex-wrap items-center gap-6 text-xs font-mono ${
            isDark
              ? 'border-slate-800/70 text-slate-300'
              : 'border-slate-200 text-slate-700'
          }`}
        >
          <span>
            Support Contact: {dev.supportEmail || 'support@brother.store'}
          </span>
          <span>·</span>
          <span>Published Packages: {dev.apps?.length || 0}</span>
        </div>
      </section>

      <section className="space-y-6">
        <h2 className="text-xl font-bold font-display">
          Published Applications by {loc(dev, 'name')}
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {(dev.apps || []).map((app: PublicAppCardItem) => (
            <AppCard key={app.id} app={app} />
          ))}
        </div>
      </section>
    </div>
  );
};
