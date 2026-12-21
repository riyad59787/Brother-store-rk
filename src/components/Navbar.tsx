import React, { useState, useEffect, useRef } from 'react';
import {
  Search,
  Sun,
  Moon,
  Globe,
  Compass,
  Smartphone,
  Gamepad2,
  Grid,
  ShieldCheck,
  Palette,
  UserCheck,
  User,
  Zap,
  X,
  Menu,
  Home,
  FileText,
  Package,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  ShieldAlert,
  Bot,
  Sparkles,
  Heart,
  Crown,
  Code2,
  HeartHandshake,
} from 'lucide-react';
import { useApp, COLOR_PALETTES } from '../context/AppContext.tsx';
import { PWAHeaderButton, PWAInstallModal } from './PWAInstallComponents.tsx';
import { LiveDownloadCounterWidget } from './LiveDownloadCounterWidget.tsx';

interface SuggestionItem {
  slug: string;
  name: string;
  nameBn: string | null;
  packageName: string;
  appType: string;
  iconUrl: string;
}

export const Navbar: React.FC = () => {
  const {
    lang,
    setLang,
    t,
    loc,
    theme,
    toggleTheme,
    colorPalette,
    setColorPalette,
    gamingFxEnabled,
    setGamingFxEnabled,
    triggerGamingFlyby,
    publicUser,
    userDownloads,
    setAuthModalOpen,
    setPremiumModalOpen,
    setSupportModalOpen,
    simulateAdBlock,
    setSimulateAdBlock,
    currentPath,
    searchParams,
    navigate,
    wishlistCount,
    adminProfile,
    perfPreset,
    setPerfPreset,
    setCustomizerOpen,
  } = useApp();

  const [query, setQuery] = useState(searchParams.get('q') || '');
  const [suggestions, setSuggestions] = useState<SuggestionItem[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [articlesExpanded, setArticlesExpanded] = useState(true);
  const [productsExpanded, setProductsExpanded] = useState(false);
  const [drawerInstallModalOpen, setDrawerInstallModalOpen] = useState(false);
  const [searchBarMode, setSearchBarMode] = useState(
    currentPath === '/search'
  );

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setQuery(searchParams.get('q') || '');
    setSearchBarMode(currentPath === '/search');
  }, [currentPath, searchParams]);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions([]);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/apps/suggestions?q=${encodeURIComponent(trimmed)}`
        );
        if (res.ok) {
          const data = await res.json();
          setSuggestions(data.items || []);
        }
      } catch {
        // Ignore transient autocomplete error
      }
    }, 180);

    return () => clearTimeout(timer);
  }, [query]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowSuggestions(false);
    const trimmed = query.trim();
    if (trimmed) {
      navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      navigate('/search');
    }
  };

  const handleDrawerNav = (path: string) => {
    setDrawerOpen(false);
    navigate(path);
  };

  const isDark = theme === 'dark';

  return (
    <>
      {/* Brother Store RK Neon Glass Top Bar */}
      <header
        className={`sticky top-0 z-40 transition-colors duration-200 border-b ${
          isDark
            ? 'bg-[#070B18]/90 backdrop-blur-xl border-violet-500/25 text-white shadow-[0_8px_32px_rgba(88,28,135,0.22)]'
            : 'bg-gradient-to-r from-indigo-600 via-blue-600 to-cyan-600 border-white/15 text-white shadow-md'
        }`}
      >
        <div className="max-w-7xl mx-auto px-3 sm:px-6 h-14 flex items-center justify-between gap-3">
          {searchBarMode ? (
            /* Screenshot 3 Search Header Mode: [←] [White Pill Search Input] [🔍] */
            <form
              onSubmit={handleSearchSubmit}
              className="w-full flex items-center gap-2.5"
            >
              <button
                type="button"
                onClick={() => {
                  setSearchBarMode(false);
                  if (currentPath === '/search') {
                    navigate('/');
                  }
                }}
                className="p-2 rounded-full hover:bg-black/10 text-white shrink-0"
                aria-label="Back"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>

              <div ref={searchContainerRef} className="relative flex-1">
                <input
                  ref={searchInputRef}
                  type="search"
                  value={query}
                  onFocus={() => setShowSuggestions(true)}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setShowSuggestions(true);
                  }}
                  placeholder="Brother Store"
                  aria-label="Search Brother Store"
                  className="w-full h-9 px-4 rounded-full bg-white text-slate-800 placeholder:text-slate-400 text-sm focus:outline-none shadow-inner"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setSuggestions([]);
                    }}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}

                {/* Autocomplete Dropdown */}
                {showSuggestions && suggestions.length > 0 && (
                  <div
                    className={`absolute left-0 right-0 mt-2 rounded-2xl border shadow-2xl z-50 overflow-hidden ${
                      isDark
                        ? 'bg-[#121927] border-slate-800 text-slate-100'
                        : 'bg-white border-slate-200 text-slate-900'
                    }`}
                  >
                    {suggestions.map((item) => (
                      <button
                        key={item.slug}
                        type="button"
                        onClick={() => {
                          setShowSuggestions(false);
                          navigate(`/app/${item.slug}`);
                        }}
                        className={`w-full flex items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors ${
                          isDark ? 'hover:bg-slate-800/70' : 'hover:bg-slate-100'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={item.iconUrl}
                            alt={loc(item, 'name')}
                            referrerPolicy="no-referrer"
                            className="w-8 h-8 rounded-lg object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="text-sm font-medium truncate">
                              {loc(item, 'name')}
                            </div>
                            <div className="text-[11px] text-slate-400 font-mono truncate">
                              {item.packageName}
                            </div>
                          </div>
                        </div>
                        <span className="text-xs text-[#24CD77] font-mono shrink-0">
                          {item.appType === 'game' ? 'Game' : 'App'} →
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="submit"
                className="p-2 rounded-full hover:bg-black/10 text-white shrink-0"
                aria-label="Submit search"
              >
                <Search className="w-5 h-5" />
              </button>
            </form>
          ) : (
            /* Screenshot 1 Standard Header: [☰ with Red Dot] — [Logo + Brother Store] — [🔍 & Actions] */
            <>
              {/* Left: Hamburger Menu Button with Notification Dot */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(true)}
                  aria-label="Open navigation menu"
                  className="relative p-2 rounded-lg hover:bg-black/10 transition-colors"
                >
                  <Menu className="w-6 h-6 text-white" />
                  <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500 ring-2 ring-[#24CD77]" />
                </button>

                {/* Desktop Quick Nav Links */}
                <nav
                  aria-label="Primary Navigation"
                  className="hidden lg:flex items-center gap-3.5 xl:gap-5 text-sm font-semibold ml-1 whitespace-nowrap"
                >
                  {[
                    { path: '/', label: t('nav.discover') },
                    { path: '/games', label: t('nav.games') },
                    { path: '/apps', label: t('nav.apps') },
                    { path: '/categories', label: t('nav.categories') },
                    { path: '/apk-safety', label: t('nav.apkSafety') },
                    {
                      path: '/developer-mode',
                      label: lang === 'bn' ? 'ডেভেলপার মোড' : 'Developer Mode',
                    },
                  ].map((link) => {
                    const active =
                      link.path === '/'
                        ? currentPath === '/'
                        : currentPath.startsWith(link.path);
                    return (
                      <a
                        key={link.path}
                        href={link.path}
                        onClick={(e) => {
                          e.preventDefault();
                          navigate(link.path);
                        }}
                        className={`py-1 border-b-2 transition-opacity ${
                          active
                            ? 'border-white text-white font-bold'
                            : 'border-transparent text-white/90 hover:text-white'
                        }`}
                      >
                        {link.label}
                      </a>
                    );
                  })}
                </nav>
              </div>

              {/* Center: Compact Casual Brand Mark & Wordmark */}
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/');
                }}
                className="group flex items-center gap-2 text-white hover:opacity-95 transition-all select-none shrink-0"
              >
                <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black p-[1px] shadow-sm group-hover:scale-105 transition-transform duration-200 overflow-hidden shrink-0 border border-emerald-300/60">
                  <img
                    src="/assets/aistudio/Brother_Store_RK_1MB_d40c9314.jpg"
                    alt="Brother Store RK Logo"
                    className="w-full h-full object-cover rounded-full"
                  />
                </div>

                <div className="flex items-baseline gap-1 whitespace-nowrap">
                  <span className="text-base sm:text-lg font-extrabold font-brand-casual tracking-tight type-3d-brand-white">
                    Brother
                  </span>
                  <span className="text-sm sm:text-base font-bold font-brand-casual px-1.5 py-0.5 rounded-lg bg-slate-950/55 text-amber-200 border border-white/25 leading-none type-3d-subtle">
                    Store
                  </span>
                </div>
              </a>

              {/* Right: Live Download Counter + Performance Switcher + Search + VIP + Corner Login */}
              <div className="flex items-center gap-1.5 sm:gap-2">
                <LiveDownloadCounterWidget />

                {/* 3-Tier Adaptive Performance Switcher (Ultra -> Balanced -> Lite) */}
                <button
                  type="button"
                  onClick={() => {
                    const next =
                      perfPreset === 'ultra'
                        ? 'balanced'
                        : perfPreset === 'balanced'
                        ? 'lite'
                        : 'ultra';
                    setPerfPreset(next);
                  }}
                  className={`px-2.5 py-1.5 rounded-full border text-xs font-bold inline-flex items-center gap-1 transition-all shadow-xs whitespace-nowrap shrink-0 cursor-pointer ${
                    perfPreset === 'lite'
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : perfPreset === 'balanced'
                      ? 'bg-cyan-500/20 border-cyan-400/50 text-cyan-200'
                      : 'bg-violet-600/30 hover:bg-violet-600/45 border-violet-400/50 text-white'
                  }`}
                  title={
                    lang === 'bn'
                      ? `পারফরম্যান্স মোড: ${perfPreset.toUpperCase()} (পরিবর্তন করতে ক্লিক করুন)`
                      : `Adaptive Engine: ${perfPreset.toUpperCase()} (Click to cycle Ultra / Balanced / Lite)`
                  }
                >
                  <Zap
                    className={`w-3.5 h-3.5 ${
                      perfPreset === 'lite'
                        ? 'text-slate-950 fill-slate-950'
                        : perfPreset === 'balanced'
                        ? 'text-cyan-300'
                        : 'text-violet-300'
                    }`}
                  />
                  <span className="text-[11px] font-semibold hidden md:inline capitalize">
                    {perfPreset}
                  </span>
                </button>

                {/* Theme & Visual Customizer Studio Button */}
                <button
                  type="button"
                  onClick={() => setCustomizerOpen(true)}
                  className="p-2 rounded-full bg-slate-950/35 hover:bg-violet-500/30 border border-white/20 text-white transition-colors shrink-0 cursor-pointer"
                  aria-label="Theme & Performance Settings"
                  title={lang === 'bn' ? 'থিম ও ভিজ্যুয়াল কাস্টমাইজেশন' : 'Customize Theme, Neon Accents & Performance'}
                >
                  <Palette className="w-4 h-4 text-cyan-300" />
                </button>

                {/* Progressive Web App Direct Install Button */}
                <PWAHeaderButton />

                {/* Custom Developer Support Button */}
                <button
                  type="button"
                  onClick={() => navigate('/support')}
                  className="px-2.5 py-1.5 rounded-full border border-rose-400/50 bg-rose-500/20 hover:bg-rose-500/30 text-rose-100 text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-xs whitespace-nowrap shrink-0 cursor-pointer"
                  title="Follow & Support Developer Channel to Growth"
                >
                  <HeartHandshake className="w-3.5 h-3.5 text-rose-300" />
                  <span className="hidden xl:inline text-[11px] font-sans font-bold">
                    {lang === 'bn' ? 'সাপোর্ট' : 'Support'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSearchBarMode(true);
                    if (currentPath !== '/search') {
                      navigate('/search');
                    }
                    setTimeout(() => searchInputRef.current?.focus(), 60);
                  }}
                  aria-label="Search apps and games"
                  className="p-2 rounded-full hover:bg-black/10 text-white transition-colors shrink-0"
                >
                  <Search className="w-5 h-5" />
                </button>

                {/* AI Agent Helper Button */}
                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(new CustomEvent('open-brother-ai-agent'))
                  }
                  className="px-2.5 py-1.5 rounded-full bg-slate-950/35 hover:bg-slate-950/50 border border-white/25 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-xs whitespace-nowrap shrink-0"
                  title="Ask Brother Store AI Agent about downloading APKs"
                >
                  <Bot className="w-3.5 h-3.5 text-yellow-300" />
                  <span className="hidden xl:inline">
                    {lang === 'bn' ? 'এআই এজেন্ট' : 'AI Agent'}
                  </span>
                </button>

                {/* Wishlist Saved Apps Button */}
                <button
                  type="button"
                  onClick={() => navigate('/wishlist')}
                  className={`px-2.5 py-1.5 rounded-full border text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors shadow-xs ${
                    currentPath === '/wishlist'
                      ? 'bg-rose-500/30 border-rose-400 text-rose-200'
                      : 'bg-slate-950/35 hover:bg-slate-950/50 border-white/25 hover:border-rose-400/40'
                  }`}
                  title="My Saved Wishlist"
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      wishlistCount > 0
                        ? 'fill-rose-400 text-rose-400'
                        : 'text-slate-300'
                    }`}
                  />
                  <span className="hidden md:inline">
                    {lang === 'bn' ? 'উইশলিস্ট' : 'Wishlist'}
                  </span>
                  {wishlistCount > 0 && (
                    <span className="w-4 h-4 rounded-full bg-rose-500 text-white font-mono text-[10px] flex items-center justify-center font-bold">
                      {wishlistCount}
                    </span>
                  )}
                </button>

                {/* VIP Premium Pass Button */}
                <button
                  type="button"
                  onClick={() => setPremiumModalOpen(true)}
                  className="px-2.5 py-1.5 rounded-full bg-gradient-to-r from-amber-500/30 to-yellow-500/20 hover:from-amber-500/40 hover:to-yellow-500/30 border border-amber-400/50 text-amber-200 text-xs font-bold inline-flex items-center gap-1.5 transition-all shadow-xs"
                  title="VIP Premium Membership (Ad-Free & Unlimited Speed)"
                >
                  <Crown className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                  <span className="hidden sm:inline">
                    {lang === 'bn' ? 'ভিআইপি' : 'VIP'}
                  </span>
                </button>

                {/* Top-Right Corner: Black (Dark) / White (Day) Mode Switcher */}
                <button
                  type="button"
                  onClick={toggleTheme}
                  aria-label={isDark ? 'Switch to White Day Mode' : 'Switch to Black Dark Mode'}
                  title={
                    isDark
                      ? lang === 'bn'
                        ? 'ডে / হোয়াইট মোড চালু করুন'
                        : 'Switch to Day Mode (White)'
                      : lang === 'bn'
                      ? 'ডার্ক / ব্ল্যাক মোড চালু করুন'
                      : 'Switch to Dark Mode (Black)'
                  }
                  className={`px-2.5 py-1.5 rounded-full border text-xs font-extrabold inline-flex items-center gap-1.5 transition-all shadow-xs whitespace-nowrap shrink-0 cursor-pointer ${
                    isDark
                      ? 'bg-slate-950/85 hover:bg-black border-white/30 text-amber-300'
                      : 'bg-white hover:bg-slate-100 border-slate-900/20 text-slate-900'
                  }`}
                >
                  {isDark ? (
                    <>
                      <Sun className="w-3.5 h-3.5 text-amber-300" />
                      <span className="text-[11px]">{lang === 'bn' ? 'ডে' : 'Day'}</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5 text-slate-900" />
                      <span className="text-[11px]">{lang === 'bn' ? 'ডার্ক' : 'Dark'}</span>
                    </>
                  )}
                </button>

                {/* Corner User Account / Download History Button */}
                <button
                  type="button"
                  onClick={() => setAuthModalOpen(true)}
                  className="px-3 py-1.5 rounded-full bg-black/20 hover:bg-black/30 border border-white/20 text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
                  title="User Sign In / Sign Up & Download History"
                >
                  {publicUser ? (
                    <>
                      <UserCheck className="w-3.5 h-3.5" />
                      <span className="hidden sm:inline max-w-[110px] truncate">
                        {publicUser.displayName} ({userDownloads.length})
                      </span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                      <span className="hidden sm:inline">
                        {lang === 'bn' ? 'লগইন / সাইন আপ' : 'Sign In / Up'}
                      </span>
                    </>
                  )}
                </button>

                {adminProfile && (
                  <button
                    type="button"
                    onClick={() => navigate('/brother-control-portal')}
                    className="px-3.5 py-1.5 rounded-full brand-gradient-bg text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shadow-md shadow-emerald-500/25 active:scale-95 transition-all cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'অ্যাডমিন কনসোল' : 'Admin Console'}</span>
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </header>

      {/* Screenshot 2 Slide-Out Left Drawer Menu (/#menu) */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            onClick={(e) => e.stopPropagation()}
            className={`w-76 max-w-[84vw] h-full overflow-y-auto shadow-2xl flex flex-col justify-between animate-smooth-enter ${
              isDark
                ? 'bg-[#121826] text-slate-100 border-r border-slate-800'
                : 'bg-white text-slate-800'
            }`}
          >
            <div>
              {/* Top Close (X) Row */}
              <div className="px-5 pt-4 pb-2 flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  className={`p-1.5 rounded-lg ${
                    isDark
                      ? 'text-slate-400 hover:text-white hover:bg-slate-800'
                      : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                  aria-label="Close menu"
                >
                  <X className="w-5 h-5" />
                </button>
                <span className="text-xs font-mono text-[#24CD77] font-bold">
                  Brother Store
                </span>
              </div>

              {/* Screenshot 2 User Login / Downloaded Apps Prompt */}
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setAuthModalOpen(true);
                }}
                className={`w-full px-5 py-4 border-b text-left flex items-center gap-3.5 transition-colors ${
                  isDark
                    ? 'border-slate-800 hover:bg-slate-800/50'
                    : 'border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="relative shrink-0">
                  <div
                    className={`w-11 h-11 rounded-full flex items-center justify-center ${
                      publicUser
                        ? 'bg-[#24CD77] text-white'
                        : isDark
                        ? 'bg-slate-800 text-slate-400'
                        : 'bg-slate-200 text-slate-500'
                    }`}
                  >
                    {publicUser ? (
                      <UserCheck className="w-6 h-6" />
                    ) : (
                      <User className="w-6 h-6" />
                    )}
                  </div>
                  <span className="absolute -top-0.5 -left-0.5 w-2.5 h-2.5 rounded-full bg-red-500 ring-2 ring-white" />
                </div>

                <div className="min-w-0 flex-1">
                  {publicUser ? (
                    <>
                      <div className="text-sm font-bold truncate">
                        {publicUser.displayName}
                      </div>
                      <div className="text-xs text-[#24CD77] truncate">
                        Manage your {userDownloads.length} downloaded apps →
                      </div>
                    </>
                  ) : (
                    <div
                      className={`text-xs leading-snug ${
                        isDark ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {lang === 'bn'
                        ? 'আপনার ডাউনলোড করা অ্যাপস এবং হিস্টরি দেখতে লগইন করুন...'
                        : 'Log in to manage your downloaded apps and...'}
                    </div>
                  )}
                </div>
              </button>

              {/* Real-Time Store Download Counter + Install PWA Quick Banner */}
              <div className="p-3 border-b border-slate-800/80 space-y-2">
                <LiveDownloadCounterWidget compact />
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setDrawerInstallModalOpen(true);
                  }}
                  className="w-full py-2.5 px-3.5 rounded-xl bg-gradient-to-r from-emerald-500/20 via-teal-500/20 to-cyan-500/20 hover:from-emerald-500/30 hover:to-cyan-500/30 border border-emerald-500/40 text-emerald-300 flex items-center justify-between text-xs font-bold transition shadow-sm"
                >
                  <div className="flex items-center gap-2.5">
                    <img
                      src="/assets/aistudio/Brother_Store_RK_1MB_d40c9314.jpg"
                      alt="Brother Store RK Logo"
                      className="w-7 h-7 rounded-full object-cover border border-emerald-400/50"
                    />
                    <span>{lang === 'bn' ? 'হোম স্ক্রিনে অ্যাপ ইনস্টল' : 'Install Brother Store App'}</span>
                  </div>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500 text-slate-950 font-black">
                    APK
                  </span>
                </button>
              </div>

              {/* Drawer Navigation Items matching Screenshot 2 */}
              <nav className="py-2 text-sm">
                <button
                  type="button"
                  onClick={() => handleDrawerNav('/')}
                  className={`w-full px-5 py-3.5 flex items-center gap-4 transition-colors ${
                    currentPath === '/'
                      ? 'text-[#24CD77] font-bold'
                      : isDark
                      ? 'text-slate-200 hover:bg-slate-800/60'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Home className="w-5 h-5 opacity-75" />
                  <span>Home</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDrawerNav('/games')}
                  className={`w-full px-5 py-3.5 flex items-center gap-4 transition-colors ${
                    currentPath === '/games'
                      ? 'text-[#24CD77] font-bold'
                      : isDark
                      ? 'text-slate-200 hover:bg-slate-800/60'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Gamepad2 className="w-5 h-5 opacity-75" />
                  <span>Games</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDrawerNav('/apps')}
                  className={`w-full px-5 py-3.5 flex items-center gap-4 transition-colors ${
                    currentPath === '/apps'
                      ? 'text-[#24CD77] font-bold'
                      : isDark
                      ? 'text-slate-200 hover:bg-slate-800/60'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Smartphone className="w-5 h-5 opacity-75" />
                  <span>Apps</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDrawerNav('/wishlist')}
                  className={`w-full px-5 py-3.5 flex items-center justify-between transition-colors ${
                    currentPath === '/wishlist'
                      ? 'text-[#24CD77] font-bold'
                      : isDark
                      ? 'text-slate-200 hover:bg-slate-800/60'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="flex items-center gap-4">
                    <Heart className="w-5 h-5 opacity-75 text-rose-400 fill-rose-400" />
                    <span>{lang === 'bn' ? 'উইশলিস্ট' : 'My Wishlist'}</span>
                  </span>
                  {wishlistCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-rose-500 text-white font-mono text-xs font-bold">
                      {wishlistCount}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    setPremiumModalOpen(true);
                  }}
                  className="w-full px-5 py-3.5 flex items-center gap-4 transition-colors text-amber-400 hover:bg-amber-500/10 font-bold"
                >
                  <Crown className="w-5 h-5 text-amber-400 fill-amber-400" />
                  <span>{lang === 'bn' ? 'ভিআইপি প্রিমিয়াম (অ্যাড স্টপ)' : 'VIP Premium Pass (Ad-Free)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDrawerNav('/developer-mode')}
                  className={`w-full px-5 py-3.5 flex items-center gap-4 transition-colors ${
                    currentPath === '/developer-mode'
                      ? 'text-[#24CD77] font-bold'
                      : isDark
                      ? 'text-slate-200 hover:bg-slate-800/60'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Code2 className="w-5 h-5 opacity-75 text-cyan-400" />
                  <span>{lang === 'bn' ? 'ডেভেলপার মোড (অ্যাপ সাবমিট)' : 'Developer Mode (Publish)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDrawerNav('/support')}
                  className="w-full px-5 py-3.5 flex items-center gap-4 transition-colors text-rose-300 hover:bg-rose-500/10 font-bold cursor-pointer"
                >
                  <HeartHandshake className="w-5 h-5 text-rose-400" />
                  <span>{lang === 'bn' ? '👨‍💻 কাস্টম সাপোর্ট (চ্যানেল সাপোর্ট)' : '👨‍💻 Developer & Custom Support'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDrawerNav('/workspace')}
                  className={`w-full px-5 py-3.5 flex items-center gap-4 transition-colors cursor-pointer ${
                    currentPath === '/workspace'
                      ? 'text-[#24CD77] font-bold'
                      : isDark
                      ? 'text-slate-200 hover:bg-slate-800/60'
                      : 'text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <Globe className="w-5 h-5 text-blue-400" />
                  <span>{lang === 'bn' ? 'Google Workspace (Drive, Gmail, Sheets)' : 'Google Workspace Hub'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleDrawerNav('/ai')}
                  className={`w-full px-5 py-3.5 flex items-center gap-4 transition-colors cursor-pointer ${
                    currentPath === '/ai'
                      ? 'text-[#24CD77] font-bold'
                      : isDark
                      ? 'text-slate-200 hover:bg-slate-800/60'
                      : 'text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <Bot className="w-5 h-5 text-emerald-400" />
                  <span>{lang === 'bn' ? 'Gemini AI অ্যাসিস্ট্যান্ট' : 'Gemini AI Assistant'}</span>
                </button>

                {/* Expandable Articles Group (News, Reviews, How To) */}
                <div>
                  <button
                    type="button"
                    onClick={() => setArticlesExpanded((v) => !v)}
                    className={`w-full px-5 py-3.5 flex items-center justify-between transition-colors ${
                      isDark
                        ? 'text-slate-200 hover:bg-slate-800/60'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-4">
                      <FileText className="w-5 h-5 opacity-75" />
                      <span>Articles</span>
                    </span>
                    {articlesExpanded ? (
                      <ChevronUp className="w-4 h-4 opacity-60" />
                    ) : (
                      <ChevronDown className="w-4 h-4 opacity-60" />
                    )}
                  </button>

                  {articlesExpanded && (
                    <div
                      className={`py-1 ${
                        isDark ? 'bg-slate-900/60' : 'bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleDrawerNav('/trending')}
                        className={`w-full pl-14 pr-5 py-2.5 text-left text-sm cursor-pointer hover:text-[#24CD77] ${isDark ? 'text-slate-300' : 'text-slate-700'}`}
                      >
                        News
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDrawerNav('/popular-games')}
                        className={`w-full pl-14 pr-5 py-2.5 text-left text-sm cursor-pointer hover:text-[#24CD77] ${isDark ? 'text-slate-300' : 'text-slate-700'}`}
                      >
                        Reviews
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDrawerNav('/apk-safety')}
                        className={`w-full pl-14 pr-5 py-2.5 text-left text-sm cursor-pointer hover:text-cyan-400 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}
                      >
                        APK Safety Guide
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDrawerNav('/apk-verifier')}
                        className="w-full pl-14 pr-5 py-2.5 text-left text-sm font-semibold text-cyan-400 hover:text-cyan-300 cursor-pointer"
                      >
                        {lang === 'bn' ? 'SHA-256 হ্যাশ ভেরিফায়ার' : 'Verify APK SHA-256 Hash'}
                      </button>
                    </div>
                  )}
                </div>

                {/* Expandable Products Group */}
                <div>
                  <button
                    type="button"
                    onClick={() => setProductsExpanded((v) => !v)}
                    className={`w-full px-5 py-3.5 flex items-center justify-between transition-colors ${
                      isDark
                        ? 'text-slate-200 hover:bg-slate-800/60'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span className="flex items-center gap-4">
                      <Package className="w-5 h-5 opacity-75" />
                      <span>Products</span>
                    </span>
                    {productsExpanded ? (
                      <ChevronUp className="w-4 h-4 opacity-60" />
                    ) : (
                      <ChevronDown className="w-4 h-4 opacity-60" />
                    )}
                  </button>

                  {productsExpanded && (
                    <div
                      className={`py-1 ${
                        isDark ? 'bg-slate-900/60' : 'bg-slate-50'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleDrawerNav('/categories')}
                        className={`w-full pl-14 pr-5 py-2.5 text-left text-sm cursor-pointer hover:text-[#24CD77] ${isDark ? 'text-slate-300' : 'text-slate-700'}`}
                      >
                        Categories
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDrawerNav('/recently-added')}
                        className={`w-full pl-14 pr-5 py-2.5 text-left text-sm cursor-pointer hover:text-[#24CD77] ${isDark ? 'text-slate-300' : 'text-slate-700'}`}
                      >
                        Recently Added
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDrawerNav('/recently-updated')}
                        className={`w-full pl-14 pr-5 py-2.5 text-left text-sm cursor-pointer hover:text-[#24CD77] ${isDark ? 'text-slate-300' : 'text-slate-700'}`}
                      >
                        Recently Updated
                      </button>
                    </div>
                  )}
                </div>

                {adminProfile && (
                  <button
                    type="button"
                    onClick={() => handleDrawerNav('/brother-control-portal')}
                    className="w-full px-5 py-3.5 flex items-center gap-4 text-emerald-400 font-bold hover:bg-emerald-500/10 transition-colors"
                  >
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                    <span>{lang === 'bn' ? 'অ্যাডমিন কনসোল' : 'Admin Console'}</span>
                  </button>
                )}
              </nav>
            </div>

            {/* Drawer Footer Controls: Theme, Multi-Color Palette, Language, Gaming FX & AdBlocker Test */}
            <div
              className={`p-4 border-t space-y-3 text-xs ${
                isDark ? 'border-slate-800 bg-[#0D121D]' : 'border-slate-200 bg-slate-50'
              }`}
            >
              {/* Color Palette Selector */}
              <div className="flex items-center justify-between">
                <span className="text-slate-400 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-[#24CD77]" />
                  <span>Theme Color</span>
                </span>
                <div className="flex items-center gap-1">
                  {COLOR_PALETTES.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setColorPalette(p.id)}
                      title={p.label}
                      className={`w-4 h-4 rounded-full ${p.swatchClass} ${
                        colorPalette === p.id
                          ? 'ring-2 ring-white scale-110'
                          : 'opacity-70'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {/* Language & Dark/Light Mode Row */}
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex rounded-lg border border-slate-700/50 p-0.5">
                  <button
                    type="button"
                    onClick={() => setLang('en')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                      lang === 'en'
                        ? 'bg-[#24CD77] text-white'
                        : 'text-slate-400'
                    }`}
                  >
                    EN
                  </button>
                  <button
                    type="button"
                    onClick={() => setLang('bn')}
                    className={`px-2.5 py-1 rounded-md text-xs font-semibold ${
                      lang === 'bn'
                        ? 'bg-[#24CD77] text-white'
                        : 'text-slate-400'
                    }`}
                  >
                    বাংলা
                  </button>
                </div>

                <button
                  type="button"
                  onClick={toggleTheme}
                  className="px-3 py-1.5 rounded-lg border border-slate-700/50 inline-flex items-center gap-1.5"
                >
                  {isDark ? (
                    <>
                      <Sun className="w-3.5 h-3.5 text-amber-400" />
                      <span>Light</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5 text-slate-700" />
                      <span>Dark</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const next =
                      perfPreset === 'ultra'
                        ? 'balanced'
                        : perfPreset === 'balanced'
                        ? 'lite'
                        : 'ultra';
                    setPerfPreset(next);
                  }}
                  className={`px-2.5 py-1.5 rounded-lg border inline-flex items-center gap-1 text-xs font-bold capitalize ${
                    perfPreset === 'lite'
                      ? 'border-amber-400/70 bg-amber-500/20 text-amber-300'
                      : 'border-violet-500/40 bg-violet-500/15 text-cyan-300'
                  }`}
                  title="Cycle Ultra / Balanced / Lite Performance Mode"
                >
                  <Zap
                    className={`w-3.5 h-3.5 ${
                      perfPreset === 'lite' ? 'text-amber-400' : 'text-cyan-400'
                    }`}
                  />
                  <span>{perfPreset}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    if (!gamingFxEnabled) setGamingFxEnabled(true);
                    triggerGamingFlyby();
                    setDrawerOpen(false);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-amber-500/40 text-amber-400 inline-flex items-center gap-1"
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>FX</span>
                </button>
              </div>

              {/* Test AdBlocker Shield Button */}
              <button
                type="button"
                onClick={() => {
                  setDrawerOpen(false);
                  setSimulateAdBlock(!simulateAdBlock);
                }}
                className="w-full py-2 px-3 rounded-lg border border-red-500/30 bg-red-500/10 text-red-400 font-semibold flex items-center justify-center gap-1.5"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>
                  {simulateAdBlock
                    ? 'Disable AdBlocker Test Mode'
                    : 'Preview AdBlocker Lock Screen'}
                </span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className={`md:hidden fixed bottom-0 left-0 right-0 z-40 h-13 border-t flex items-center justify-around px-2 ${
          isDark
            ? 'bg-[#0B0F17]/95 border-slate-800 text-slate-300 backdrop-blur-md'
            : 'bg-white/95 border-slate-200 text-slate-700 backdrop-blur-md'
        }`}
      >
        {[
          { path: '/', label: t('nav.discover'), icon: Compass },
          { path: '/games', label: t('nav.games'), icon: Gamepad2 },
          { path: '/apps', label: t('nav.apps'), icon: Smartphone },
          { path: '/categories', label: t('nav.categories'), icon: Grid },
          { path: '/apk-safety', label: t('nav.apkSafety'), icon: ShieldCheck },
        ].map((item) => {
          const Icon = item.icon;
          const active =
            item.path === '/'
              ? currentPath === '/'
              : currentPath.startsWith(item.path);
          return (
            <button
              key={item.path}
              type="button"
              onClick={() => navigate(item.path)}
              className={`flex flex-col items-center justify-center py-1 px-2 text-[11px] font-medium whitespace-nowrap shrink-0 ${
                active ? 'text-[#24CD77] font-bold' : 'text-slate-400'
              }`}
            >
              <Icon className="w-4 h-4 mb-0.5" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Drawer PWA Installation Guidance Modal */}
      <PWAInstallModal
        isOpen={drawerInstallModalOpen}
        onClose={() => setDrawerInstallModalOpen(false)}
      />
    </>
  );
};
