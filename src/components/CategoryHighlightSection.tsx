import React, { useState, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Sparkles,
  ArrowRight,
  ChevronRight,
  Flame,
  Crown,
  Zap,
  Package,
  SlidersHorizontal,
  FolderOpen,
  LayoutGrid,
  Layers,
  Wrench,
  ShieldCheck,
  Gamepad2,
  Music,
  FileText,
  Activity,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { AppCard, PublicAppCardItem } from './AppCard.tsx';
import {
  getLocalBackupApps,
  fetchCloudPublishedApps,
} from '../services/appPersistence.ts';
import { EASE_4K } from '../lib/motionVariants.ts';

export interface CategoryItem {
  id: number;
  slug: string;
  name: string;
  nameBn: string;
  description: string | null;
  descriptionBn: string | null;
  categoryType: string;
  publishedAppCount: number;
}

interface CategoryHighlightSectionProps {
  categories?: CategoryItem[];
}

const CATEGORY_THEMES = [
  {
    rank: '#1',
    rankBadge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    accentText: 'text-emerald-400',
    borderActive: 'border-emerald-500 shadow-emerald-500/20',
    tabGlow: 'from-emerald-500/25 via-teal-500/10 to-transparent',
    gradientBtn: 'from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-slate-950',
    headerBadge: 'bg-emerald-950/80 text-emerald-300 border-emerald-500/40',
    icon: Crown,
  },
  {
    rank: '#2',
    rankBadge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    accentText: 'text-cyan-400',
    borderActive: 'border-cyan-500 shadow-cyan-500/20',
    tabGlow: 'from-cyan-500/25 via-blue-500/10 to-transparent',
    gradientBtn: 'from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-slate-950',
    headerBadge: 'bg-cyan-950/80 text-cyan-300 border-cyan-500/40',
    icon: Flame,
  },
  {
    rank: '#3',
    rankBadge: 'bg-violet-500/20 text-violet-300 border-violet-500/40',
    accentText: 'text-violet-400',
    borderActive: 'border-violet-500 shadow-violet-500/20',
    tabGlow: 'from-violet-500/25 via-fuchsia-500/10 to-transparent',
    gradientBtn: 'from-violet-500 to-fuchsia-600 hover:from-violet-400 hover:to-fuchsia-500 text-white',
    headerBadge: 'bg-violet-950/80 text-violet-300 border-violet-500/40',
    icon: Zap,
  },
];

const getCategoryIcon = (slug: string, type: string) => {
  if (slug.includes('tool') || slug.includes('util')) return Wrench;
  if (slug.includes('secur') || slug.includes('privac')) return ShieldCheck;
  if (slug.includes('game') || slug.includes('rpg') || type === 'game') return Gamepad2;
  if (slug.includes('audio') || slug.includes('music')) return Music;
  if (slug.includes('product') || slug.includes('cad')) return FileText;
  return Layers;
};

export const CategoryHighlightSection: React.FC<CategoryHighlightSectionProps> = ({
  categories: initialCategories,
}) => {
  const { lang, loc, theme, navigate } = useApp();
  const isDark = theme === 'dark';

  const [categoriesList, setCategoriesList] = useState<CategoryItem[]>(
    initialCategories || []
  );
  const [appsByCategory, setAppsByCategory] = useState<Record<string, PublicAppCardItem[]>>({});
  const [loadingMap, setLoadingMap] = useState<Record<string, boolean>>({});
  const [activeTabSlug, setActiveTabSlug] = useState<string>('');
  const [viewMode, setViewMode] = useState<'focused' | 'all'>('focused');

  // Load categories if not provided
  useEffect(() => {
    if (initialCategories && initialCategories.length > 0) {
      setCategoriesList(initialCategories);
      return;
    }
    let isCurrent = true;
    fetch('/api/categories')
      .then((res) => res.json())
      .then((data) => {
        if (isCurrent && data.items) {
          setCategoriesList(data.items);
        }
      })
      .catch((err) => console.error('Failed to load categories for highlight:', err));

    return () => {
      isCurrent = false;
    };
  }, [initialCategories]);

  // Dynamically select the most popular 3 categories based on published app counts
  const topThreeCategories = useMemo(() => {
    if (!categoriesList || categoriesList.length === 0) return [];
    const sorted = [...categoriesList].sort((a, b) => {
      if ((b.publishedAppCount || 0) !== (a.publishedAppCount || 0)) {
        return (b.publishedAppCount || 0) - (a.publishedAppCount || 0);
      }
      return (a.id || 0) - (b.id || 0);
    });
    return sorted.slice(0, 3);
  }, [categoriesList]);

  // Automatically select the first popular category
  useEffect(() => {
    if (topThreeCategories.length > 0 && !activeTabSlug) {
      setActiveTabSlug(topThreeCategories[0].slug);
    }
  }, [topThreeCategories, activeTabSlug]);

  // Dynamically fetch apps for the top 3 categories
  useEffect(() => {
    if (topThreeCategories.length === 0) return;

    let isCurrent = true;

    topThreeCategories.forEach(async (cat) => {
      if (appsByCategory[cat.slug]) return; // already loaded

      setLoadingMap((prev) => ({ ...prev, [cat.slug]: true }));

      try {
        const [res, cloudApps, localApps] = await Promise.all([
          fetch(`/api/apps?category=${cat.slug}&limit=6`),
          fetchCloudPublishedApps().catch(() => []),
          Promise.resolve(getLocalBackupApps()),
        ]);

        const data = await res.json().catch(() => ({ items: [] }));
        const apiItems: PublicAppCardItem[] = data.items || [];

        // Merge custom published apps that match category
        const customMatches: PublicAppCardItem[] = [];
        const seenSlugs = new Set(apiItems.map((a) => a.slug));

        [...localApps, ...cloudApps].forEach((custom: any) => {
          if (!custom || !custom.slug || custom.status !== 'published') return;
          if (seenSlugs.has(custom.slug)) return;

          // Check if custom app matches category
          const hasCatMatch =
            custom.categories?.some((c: any) => c.slug === cat.slug || c.id === cat.id) ||
            (cat.categoryType === 'game' && custom.appType === 'game') ||
            (cat.categoryType === 'app' && custom.appType === 'app');

          if (hasCatMatch) {
            seenSlugs.add(custom.slug);
            customMatches.push(custom);
          }
        });

        const merged = [...customMatches, ...apiItems].slice(0, 6);

        if (isCurrent) {
          setAppsByCategory((prev) => ({ ...prev, [cat.slug]: merged }));
        }
      } catch (err) {
        console.error(`Failed to fetch apps for highlight category "${cat.slug}":`, err);
      } finally {
        if (isCurrent) {
          setLoadingMap((prev) => ({ ...prev, [cat.slug]: false }));
        }
      }
    });

    return () => {
      isCurrent = false;
    };
  }, [topThreeCategories]);

  if (topThreeCategories.length === 0) {
    return null;
  }

  const activeCategory =
    topThreeCategories.find((c) => c.slug === activeTabSlug) || topThreeCategories[0];
  const activeCategoryIndex = topThreeCategories.findIndex(
    (c) => c.slug === activeCategory.slug
  );
  const activeTheme =
    CATEGORY_THEMES[activeCategoryIndex % CATEGORY_THEMES.length] || CATEGORY_THEMES[0];

  const currentApps = appsByCategory[activeCategory.slug] || [];
  const isLoadingActive = loadingMap[activeCategory.slug];

  return (
    <section
      aria-label="Popular Category Highlights"
      className={`p-4 sm:p-6 sm:rounded-2xl space-y-5 border relative overflow-hidden transition-all duration-300 ${
        isDark
          ? 'bg-[#111726] border-slate-800/80 shadow-xl shadow-black/30'
          : 'bg-white border-slate-200/90 shadow-sm'
      }`}
    >
      {/* Background Specular Ambient Light Flare */}
      <div
        className={`absolute -top-24 right-1/4 w-80 h-80 rounded-full blur-3xl pointer-events-none opacity-20 bg-gradient-to-br ${activeTheme.tabGlow}`}
      />

      {/* Section Header: Stylish Title + View Mode Toggle + Explore Categories Link */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 relative z-10">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30 inline-flex items-center gap-1.5">
              <Sparkles className="w-3 h-3 text-emerald-400 animate-spin-slow" />
              <span>{lang === 'bn' ? 'শীর্ষ ৩ ট্রেন্ডিং ক্যাটাগরি' : 'Top 3 Trending Categories'}</span>
            </span>
            <span className="text-xs font-mono text-slate-400 hidden md:inline">
              · {lang === 'bn' ? 'ভেরিফাইড ডেভেলপার কালেকশন' : 'Verified Developer Collection'}
            </span>
          </div>

          <h2 className="text-lg sm:text-2xl font-black font-display tracking-tight flex items-center gap-2">
            <span className={isDark ? 'text-white' : 'text-slate-950'}>
              {lang === 'bn' ? 'ক্যাটাগরি হাইলাইটস' : 'Category Highlights'}
            </span>
            <span className="text-emerald-500 font-cyber-display text-base sm:text-xl font-bold">
              ★ 3X
            </span>
          </h2>
          <p className={`text-xs sm:text-sm mt-0.5 max-w-xl ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
            {lang === 'bn'
              ? 'সবচেয়ে বেশি ডাউনলোড ও ভেরিফাইড অ্যাপস থাকা শীর্ষ ৩টি ক্যাটাগরি থেকে সেরা অ্যাপসমূহ।'
              : 'Handpicked verified Android APKs from our 3 most popular marketplace categories.'}
          </p>
        </div>

        {/* Right Action: View Mode Toggle & Explore All Categories Link */}
        <div className="flex items-center gap-2 self-start sm:self-auto shrink-0">
          <div
            className={`p-1 rounded-xl border flex items-center gap-1 text-xs font-medium ${
              isDark ? 'bg-slate-900/90 border-slate-800' : 'bg-slate-100 border-slate-200'
            }`}
          >
            <button
              type="button"
              onClick={() => setViewMode('focused')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all inline-flex items-center gap-1.5 ${
                viewMode === 'focused'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'ট্যাব ফোকাস' : 'Focused Tabs'}</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all inline-flex items-center gap-1.5 ${
                viewMode === 'all'
                  ? 'bg-emerald-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'সব ৩টি দেখুন' : 'Show All 3'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => navigate('/categories')}
            className="text-xs font-bold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1 px-3 py-2 rounded-xl hover:bg-emerald-500/10 transition-colors"
          >
            <span>{lang === 'bn' ? 'সব ক্যাটাগরি' : 'All Categories'}</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Top 3 Interactive Category Selector Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 relative z-10">
        {topThreeCategories.map((cat, idx) => {
          const catTheme = CATEGORY_THEMES[idx] || CATEGORY_THEMES[0];
          const IconComponent = getCategoryIcon(cat.slug, cat.categoryType);
          const isSelected = activeTabSlug === cat.slug;

          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setActiveTabSlug(cat.slug);
                if (viewMode === 'all') setViewMode('focused');
              }}
              className={`p-3.5 sm:p-4 rounded-xl sm:rounded-2xl border text-left transition-all duration-200 relative overflow-hidden group btn-stylish-press ${
                isSelected
                  ? `${catTheme.borderActive} bg-gradient-to-br ${catTheme.tabGlow} ${
                      isDark ? 'bg-slate-900/90' : 'bg-white shadow-md'
                    }`
                  : `${
                      isDark
                        ? 'bg-slate-900/40 border-slate-800/80 hover:border-slate-700'
                        : 'bg-slate-50 border-slate-200 hover:border-slate-300'
                    }`
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border transition-transform duration-200 group-hover:scale-105 ${
                      isSelected
                        ? `${catTheme.rankBadge}`
                        : isDark
                        ? 'bg-slate-800/80 border-slate-700 text-slate-300'
                        : 'bg-white border-slate-200 text-slate-700 shadow-2xs'
                    }`}
                  >
                    <IconComponent className="w-5 h-5" />
                  </div>

                  <div>
                    <div className="flex items-center gap-1.5">
                      <span
                        className={`px-1.5 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider border ${catTheme.rankBadge}`}
                      >
                        {catTheme.rank} {cat.categoryType === 'game' ? 'GAME' : 'APP'}
                      </span>
                      {isSelected && (
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                      )}
                    </div>
                    <h3
                      className={`text-sm sm:text-base font-bold font-display mt-0.5 truncate max-w-[170px] ${
                        isSelected
                          ? isDark
                            ? 'text-white'
                            : 'text-slate-950'
                          : isDark
                          ? 'text-slate-200'
                          : 'text-slate-800'
                      }`}
                    >
                      {loc(cat, 'name')}
                    </h3>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <span
                    className={`text-xs font-mono font-bold block ${
                      isSelected ? catTheme.accentText : 'text-slate-400'
                    }`}
                  >
                    {cat.publishedAppCount} {lang === 'bn' ? 'অ্যাপ' : 'apps'}
                  </span>
                  <span className="text-[10px] text-slate-500 font-mono">
                    {lang === 'bn' ? 'ভেরিফাইড' : 'Verified'}
                  </span>
                </div>
              </div>

              {/* Active Neon Glow Underline */}
              {isSelected && (
                <div
                  className={`absolute bottom-0 left-3 right-3 h-[2px] bg-gradient-to-r from-transparent via-${
                    idx === 0 ? 'emerald' : idx === 1 ? 'cyan' : 'violet'
                  }-400 to-transparent`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* VIEW MODE 1: FOCUSED CATEGORY SHOWCASE */}
      {viewMode === 'focused' && (
        <motion.div
          key={activeCategory.slug}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -12 }}
          transition={{ duration: 0.35, ease: EASE_4K }}
          className="space-y-4 pt-2"
        >
          {/* Active Category Header Banner */}
          <div
            className={`p-4 rounded-xl sm:rounded-2xl border flex flex-col md:flex-row md:items-center justify-between gap-3 bg-gradient-to-r ${activeTheme.tabGlow} ${
              isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div
                className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 border ${activeTheme.rankBadge} shadow-lg`}
              >
                {React.createElement(getCategoryIcon(activeCategory.slug, activeCategory.categoryType), {
                  className: 'w-6 h-6',
                })}
              </div>

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3
                    className={`text-base sm:text-lg font-black font-display truncate ${
                      isDark ? 'text-white' : 'text-slate-950'
                    }`}
                  >
                    {loc(activeCategory, 'name')}
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider border ${activeTheme.headerBadge}`}
                  >
                    {activeTheme.rank} {lang === 'bn' ? 'ভেরিফাইড চয়েস' : 'VERIFIED COLLECTION'}
                  </span>
                </div>
                <p
                  className={`text-xs truncate max-w-xl mt-0.5 ${
                    isDark ? 'text-slate-300/90' : 'text-slate-600'
                  }`}
                >
                  {loc(activeCategory, 'description') ||
                    (lang === 'bn'
                      ? 'এই ক্যাটাগরির সমস্ত এপিকে ফাইল ভাইরাসমুক্ত ও ক্রিপ্টোগ্রাফিকালি সাইন করা।'
                      : 'All APK packages in this category are cryptographically verified and malware-free.')}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => navigate(`/categories/${activeCategory.slug}`)}
              className={`px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 shadow-md btn-stylish-press shrink-0 bg-gradient-to-r ${activeTheme.gradientBtn}`}
            >
              <span>{lang === 'bn' ? 'সব অ্যাপস দেখুন' : 'Explore Full Category'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Apps Grid for Active Category */}
          {isLoadingActive ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3].map((n) => (
                <div
                  key={n}
                  className={`p-4 rounded-xl border animate-pulse space-y-3 ${
                    isDark ? 'bg-slate-900/60 border-slate-800' : 'bg-slate-100 border-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-2xl bg-slate-800/80" />
                    <div className="space-y-2 flex-1">
                      <div className="h-4 bg-slate-800/80 rounded w-3/4" />
                      <div className="h-3 bg-slate-800/80 rounded w-1/2" />
                    </div>
                  </div>
                  <div className="h-10 bg-slate-800/80 rounded-xl" />
                </div>
              ))}
            </div>
          ) : currentApps.length === 0 ? (
            <div
              className={`p-8 rounded-2xl border border-dashed text-center space-y-3 ${
                isDark
                  ? 'bg-slate-900/30 border-slate-800 text-slate-300'
                  : 'bg-slate-50 border-slate-300 text-slate-700'
              }`}
            >
              <Package className="w-10 h-10 mx-auto text-slate-500" />
              <div className="space-y-1">
                <h4 className="text-sm font-bold font-display">
                  {lang === 'bn'
                    ? 'এই ক্যাটাগরিতে এখনো কোনো অ্যাপ যোগ করা হয়নি'
                    : 'No apps published in this category yet'}
                </h4>
                <p className="text-xs text-slate-400 max-w-sm mx-auto">
                  {lang === 'bn'
                    ? 'অ্যাডমিন ড্যাশবোর্ড থেকে এই ক্যাটাগরিতে নতুন অ্যাপ আপলোড করুন।'
                    : 'Upload apps to this category from the Admin Dashboard to showcase them here.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="px-3.5 py-1.5 rounded-lg bg-emerald-500 text-slate-950 font-bold text-xs inline-flex items-center gap-1"
              >
                <span>{lang === 'bn' ? 'অ্যাপ আপলোড করুন' : 'Upload APK'}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {currentApps.map((app) => (
                <AppCard key={app.id} app={app} />
              ))}
            </div>
          )}
        </motion.div>
      )}

      {/* VIEW MODE 2: SHOW ALL 3 CATEGORIES SIMULTANEOUSLY */}
      {viewMode === 'all' && (
        <div className="space-y-7 pt-2">
          {topThreeCategories.map((cat, idx) => {
            const catTheme = CATEGORY_THEMES[idx] || CATEGORY_THEMES[0];
            const apps = appsByCategory[cat.slug] || [];
            const loading = loadingMap[cat.slug];

            return (
              <div key={cat.id} className="space-y-3">
                <div className="flex items-center justify-between border-b border-slate-800/60 pb-2">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wider border ${catTheme.rankBadge}`}
                    >
                      {catTheme.rank}
                    </span>
                    <h3
                      className={`text-base sm:text-lg font-bold font-display ${
                        isDark ? 'text-white' : 'text-slate-950'
                      }`}
                    >
                      {loc(cat, 'name')}
                    </h3>
                    <span className="text-xs font-mono text-slate-400">
                      ({cat.publishedAppCount} {lang === 'bn' ? 'অ্যাপস' : 'APKs'})
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/categories/${cat.slug}`)}
                    className={`text-xs font-bold inline-flex items-center gap-1 ${catTheme.accentText} hover:underline`}
                  >
                    <span>{lang === 'bn' ? 'সব দেখুন' : 'View All'}</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                {loading ? (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {[1, 2, 3].map((n) => (
                      <div
                        key={n}
                        className="h-28 rounded-xl bg-slate-800/40 animate-pulse border border-slate-800"
                      />
                    ))}
                  </div>
                ) : apps.length === 0 ? (
                  <div className="p-4 rounded-xl border border-dashed border-slate-800 text-xs text-slate-400 text-center">
                    {lang === 'bn'
                      ? 'এই ক্যাটাগরিতে এখনো কোনো অ্যাপ যোগ করা হয়নি।'
                      : 'No apps currently found in this category.'}
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {apps.slice(0, 3).map((app) => (
                      <AppCard key={app.id} app={app} />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
