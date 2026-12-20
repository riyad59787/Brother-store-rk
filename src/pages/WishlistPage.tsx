import React, { useState, useEffect } from 'react';
import {
  Heart,
  BookmarkCheck,
  Trash2,
  Download,
  ArrowRight,
  Sparkles,
  CloudCheck,
  HardDrive,
  LogIn,
  Search,
  Package,
  Layers,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { WishlistItem } from '../services/wishlistService.ts';

export const WishlistPage: React.FC = () => {
  const {
    lang,
    theme,
    navigate,
    user,
    publicUser,
    wishlist,
    removeFromWishlist,
    setAuthModalOpen,
    updatePageSeo,
  } = useApp();

  const isDark = theme === 'dark';
  const isAuthenticated = Boolean(user || publicUser);

  const [searchQuery, setSearchQuery] = useState('');
  const [removedSlug, setRemovedSlug] = useState<string | null>(null);

  useEffect(() => {
    updatePageSeo({
      title: lang === 'bn' ? 'আমার উইশলিস্ট – Brother Store' : 'My Wishlist – Brother Store',
      description:
        lang === 'bn'
          ? 'আপনার সংরক্ষিত অ্যান্ড্রয়েড অ্যাপ ও গেমসের ব্যক্তিগত উইশলিস্ট কালেকশন।'
          : 'Your saved collection of verified Android APK & XAPK games and apps.',
      canonicalPath: '/wishlist',
    });
  }, [lang, updatePageSeo]);

  const filteredItems = wishlist.filter((item) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase();
    return (
      item.name.toLowerCase().includes(q) ||
      (item.nameBn && item.nameBn.toLowerCase().includes(q)) ||
      item.packageName.toLowerCase().includes(q) ||
      item.appSlug.toLowerCase().includes(q)
    );
  });

  const handleRemove = async (e: React.MouseEvent, slug: string) => {
    e.stopPropagation();
    setRemovedSlug(slug);
    await removeFromWishlist(slug);
    setTimeout(() => setRemovedSlug(null), 300);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 animate-smooth-enter">
      {/* Header Banner */}
      <div
        className={`p-6 sm:p-8 rounded-3xl border relative overflow-hidden flex flex-col md:flex-row md:items-center justify-between gap-6 ${
          isDark
            ? 'bg-gradient-to-br from-[#111726] via-[#0F1626] to-[#151D30] border-slate-800'
            : 'bg-gradient-to-br from-white via-slate-50 to-emerald-50/30 border-slate-200'
        }`}
      >
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold bg-rose-500/10 text-rose-400 border border-rose-500/20">
            <Heart className="w-3.5 h-3.5 fill-rose-500 text-rose-500" />
            <span>
              {lang === 'bn' ? 'ব্যক্তিগত সংগ্রহশালা' : 'Personal Collection'}
            </span>
            <span className="font-mono bg-rose-500/20 px-1.5 py-0.2 rounded-full text-[11px]">
              {wishlist.length}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold font-display">
            {lang === 'bn' ? 'আমার পছন্দের উইশলিস্ট' : 'My Saved Wishlist'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            {lang === 'bn'
              ? 'আপনার পছন্দের অ্যাপস ও গেমস এক জায়গায় সংরক্ষণ করুন। যেকোনো সময় দ্রুত ডাউনলোড এবং আপডেট চেক করুন।'
              : 'Save your favorite APK and XAPK titles in one personal collection for instant offline tracking and one-tap downloading.'}
          </p>

          {/* Dual Persistence Indicator */}
          <div className="pt-2 flex flex-wrap items-center gap-3">
            {isAuthenticated ? (
              <div className="inline-flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-3 py-1 rounded-lg font-mono">
                <CloudCheck className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'bn'
                    ? 'ক্লাউড ফায়ারস্টোরে সিঙ্ক রয়েছে (Cloud Synced)'
                    : 'Synced with Cloud Firestore Database'}
                </span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="inline-flex items-center gap-1.5 text-amber-400 bg-amber-500/10 border border-amber-500/20 px-3 py-1 rounded-lg font-mono">
                  <HardDrive className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'bn'
                      ? 'ব্রাউজারে সংরক্ষিত (Local Storage)'
                      : 'Saved in Local Storage'}
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-[#24CD77] hover:underline"
                >
                  <LogIn className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'bn'
                      ? 'ক্লাউডে সিঙ্ক করতে লগইন করুন'
                      : 'Sign in to sync across devices'}
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Quick Search in Wishlist */}
        {wishlist.length > 0 && (
          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={
                lang === 'bn'
                  ? 'উইশলিস্টে অ্যাপ খুঁজুন...'
                  : 'Search saved apps...'
              }
              className={`w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border outline-none transition-colors ${
                isDark
                  ? 'bg-slate-900 border-slate-700/80 text-slate-200 focus:border-[#24CD77]'
                  : 'bg-white border-slate-300 text-slate-800 focus:border-[#24CD77]'
              }`}
            />
          </div>
        )}
      </div>

      {/* Main Content Area */}
      {wishlist.length === 0 ? (
        <div
          className={`p-12 sm:p-16 rounded-3xl border border-dashed text-center space-y-4 ${
            isDark
              ? 'bg-[#111726]/40 border-slate-800'
              : 'bg-slate-50 border-slate-300'
          }`}
        >
          <div className="w-16 h-16 rounded-2xl bg-rose-500/10 text-rose-400 flex items-center justify-center mx-auto text-2xl shadow-lg shadow-rose-500/10">
            <Heart className="w-8 h-8" />
          </div>
          <div className="space-y-1">
            <h3 className="text-lg font-bold font-display text-slate-200">
              {lang === 'bn'
                ? 'আপনার উইশলিস্ট এখনো খালি'
                : 'Your Wishlist is Empty'}
            </h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              {lang === 'bn'
                ? 'যেকোনো অ্যাপ বা গেমের কার্ডে হার্ট (Heart) চিহ্নে চাপ দিয়ে আপনার উইশলিস্টে যুক্ত করতে পারেন।'
                : 'Browse the store and tap the heart icon on any app or game card to save it here for instant access.'}
            </p>
          </div>
          <div className="pt-2 flex justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/apps')}
              className="px-5 py-2.5 rounded-xl bg-[#24CD77] hover:bg-[#1fa963] text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shadow-md shadow-emerald-500/20 active:scale-95 transition-all cursor-pointer"
            >
              <span>{lang === 'bn' ? 'অ্যাপস দেখুন' : 'Explore Apps'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/games')}
              className="px-5 py-2.5 rounded-xl border border-slate-700 hover:border-[#24CD77] text-slate-200 font-bold text-xs inline-flex items-center gap-1.5 active:scale-95 transition-all cursor-pointer"
            >
              <span>{lang === 'bn' ? 'গেমস দেখুন' : 'Explore Games'}</span>
            </button>
          </div>
        </div>
      ) : filteredItems.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-400">
          {lang === 'bn'
            ? 'এই অনুসন্ধানের সাথে মিল পাওয়া যায়নি।'
            : 'No matching items found in your saved wishlist.'}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredItems.map((item) => (
            <div
              key={item.appSlug}
              onClick={() => navigate(`/app/${item.appSlug}`)}
              className={`group cursor-pointer rounded-2xl border p-4 sm:p-5 flex flex-col justify-between space-y-4 smooth-card relative transition-all duration-200 hover:-translate-y-1 active:scale-[0.99] ${
                removedSlug === item.appSlug ? 'opacity-30 scale-95' : 'opacity-100'
              } ${
                isDark
                  ? 'bg-[#111726] border-slate-800 hover:border-emerald-500/40 shadow-md'
                  : 'bg-white border-slate-200 hover:border-emerald-500/40 shadow-xs'
              }`}
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <img
                  src={
                    item.iconUrl ||
                    '/src/assets/images/speedx_hero_showcase_1791544227504.jpg'
                  }
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  loading="lazy"
                  className="w-16 h-16 rounded-2xl object-cover shrink-0 border border-slate-800/80 bg-slate-900 shadow-sm"
                />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      {item.appType === 'game' ? 'Game' : 'App'}
                    </span>
                    <button
                      type="button"
                      title={lang === 'bn' ? 'উইশলিস্ট থেকে মুছুন' : 'Remove from wishlist'}
                      onClick={(e) => handleRemove(e, item.appSlug)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                  <h3 className="font-bold text-sm sm:text-base font-display truncate text-slate-100 group-hover:text-[#24CD77] transition-colors">
                    {lang === 'bn' && item.nameBn ? item.nameBn : item.name}
                  </h3>
                  <p className="text-[11px] font-mono text-slate-400 truncate">
                    {item.packageName}
                  </p>
                </div>
              </div>

              {item.shortDescription && (
                <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed">
                  {item.shortDescription}
                </p>
              )}

              <div className="pt-3 border-t border-slate-800/40 flex items-center justify-between gap-3 text-xs">
                <span className="text-[11px] font-mono text-slate-500">
                  {item.packageFormat === 'xapk_split' ? 'XAPK Split' : 'APK'}
                </span>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/app/${item.appSlug}`);
                  }}
                  className="px-3.5 py-1.5 rounded-xl bg-[#24CD77] hover:bg-[#1fa963] text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shadow-xs transition-transform active:scale-95"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'ডাউনলোড' : 'Download'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
