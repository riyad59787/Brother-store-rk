import React from 'react';
import { useApp } from '../context/AppContext.tsx';
import { Mail, Heart, Crown } from 'lucide-react';
import {
  OfficialSocialLinksGrid,
  ADMIN_AVATAR_SRC,
  CHANNEL_AVATAR_SRC,
} from './OfficialSocialLinksGrid.tsx';

export const Footer: React.FC = () => {
  const { t, lang, theme, navigate, setPremiumModalOpen, setSupportModalOpen } = useApp();
  const isDark = theme === 'dark';

  return (
    <footer
      className={`border-t mt-16 pb-16 md:pb-10 transition-colors duration-200 ${
        isDark
          ? 'bg-[#060914]/92 border-violet-500/20 text-slate-400'
          : 'bg-slate-100/95 border-slate-200 text-slate-600'
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Column 1: Compact Casual Brand + All Official Social & Admin Links */}
        <div className="lg:col-span-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-full bg-black p-[1px] border border-emerald-400/50 overflow-hidden shrink-0">
                <img
                  src="/assets/aistudio/Brother_Store_RK_1MB_d40c9314.jpg"
                  alt="Brother Store RK Logo"
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <div className="flex items-baseline gap-1.5 leading-none">
                <span
                  className={`text-lg font-extrabold font-brand-casual tracking-tight ${
                    isDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  Brother
                </span>
                <span
                  className={`text-base font-bold font-brand-casual px-2 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/30 ${
                    isDark ? 'text-emerald-300' : 'text-emerald-700'
                  }`}
                >
                  Store
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center -space-x-2">
                <img
                  src={ADMIN_AVATAR_SRC}
                  alt="black.gamer111 Admin"
                  className="w-7 h-7 rounded-full object-cover border-2 border-amber-400"
                />
                <img
                  src={CHANNEL_AVATAR_SRC}
                  alt="Brother Running Group"
                  className="w-7 h-7 rounded-full object-cover border-2 border-emerald-400"
                />
              </div>
              <button
                type="button"
                onClick={() => navigate('/support')}
                className={`text-xs font-bold hover:underline cursor-pointer ${
                  isDark ? 'text-emerald-300' : 'text-emerald-700'
                }`}
              >
                {lang === 'bn' ? 'সাপোর্ট ও রিকোয়েস্ট →' : 'Open Support Hub →'}
              </button>
            </div>
          </div>

          <p className="text-xs sm:text-sm leading-relaxed max-w-2xl">
            {t('footer.tagline')}
          </p>

          {/* Complete Categorized 16 Official Links Directory */}
          <div
            className={`p-4 rounded-2xl border space-y-3 ${
              isDark
                ? 'bg-[#0D1320] border-slate-800'
                : 'bg-white border-slate-200 shadow-xs'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div
                className={`text-xs font-bold flex items-center gap-1.5 ${
                  isDark ? 'text-slate-200' : 'text-slate-800'
                }`}
              >
                <Heart className="w-4 h-4 text-rose-500 fill-rose-500" />
                <span>
                  {lang === 'bn'
                    ? 'অফিসিয়াল চ্যানেল, পেজ ও অ্যাডমিন কন্টাক্ট (সব ১৬টি লিংক)'
                    : 'Official Channels, Pages & Admin Contacts (All 16 Links)'}
                </span>
              </div>
            </div>

            <OfficialSocialLinksGrid compact isDark={isDark} />
          </div>

          <div
            className={`pt-1 text-xs flex flex-wrap items-center gap-2 ${
              isDark ? 'text-slate-300' : 'text-slate-700'
            }`}
          >
            <Mail className={`w-3.5 h-3.5 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
            <span>Official Email:</span>
            <a
              href="mailto:mdrk59787@gmail.com"
              className={`font-mono font-bold hover:underline ${
                isDark ? 'text-emerald-300' : 'text-emerald-700'
              }`}
            >
              mdrk59787@gmail.com
            </a>
          </div>
        </div>

        {/* Column 2 & 3: Marketplace & Safety Links */}
        <div className="lg:col-span-4 grid grid-cols-2 gap-6">
          <div className="space-y-2.5">
            <h3
              className={`text-sm font-semibold ${
                isDark ? 'text-slate-200' : 'text-slate-900'
              }`}
            >
              {t('footer.marketplace')}
            </h3>
            <ul className="space-y-2 text-sm">
              {[
                { path: '/apps', label: t('nav.apps') },
                { path: '/games', label: t('nav.games') },
                { path: '/categories', label: t('nav.categories') },
                { path: '/trending', label: t('nav.trending') },
                { path: '/popular-games', label: t('nav.popularGames') },
                { path: '/developer-mode', label: lang === 'bn' ? 'ডেভেলপার মোড' : 'Developer Mode' },
              ].map((item) => (
                <li key={item.path}>
                  <a
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(item.path);
                    }}
                    className="hover:text-emerald-500 transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
              <li>
                <button
                  type="button"
                  onClick={() => setPremiumModalOpen(true)}
                  className="text-amber-400 hover:text-amber-300 font-bold inline-flex items-center gap-1 transition-colors cursor-pointer"
                >
                  <Crown className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'ভিআইপি মেম্বারশিপ' : 'VIP Premium'}</span>
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3
              className={`text-sm font-semibold ${
                isDark ? 'text-slate-200' : 'text-slate-900'
              }`}
            >
              {t('footer.trustSafety')}
            </h3>
            <ul className="space-y-2 text-sm">
              {[
                { path: '/apk-safety', label: t('footer.apkSafety') },
                { path: '/apk-verifier', label: lang === 'bn' ? 'APK হ্যাশ ভেরিফায়ার' : 'APK Verifier' },
                { path: '/workspace', label: 'Google Workspace' },
                { path: '/ai', label: 'Gemini AI' },
                { path: '/about', label: t('footer.about') },
                { path: '/contact', label: t('footer.contact') },
                { path: '/privacy', label: t('footer.privacy') },
                { path: '/terms', label: t('footer.terms') },
                { path: '/brother-control-portal', label: lang === 'bn' ? 'অ্যাডমিন কনসোল' : 'Admin Portal' },
              ].map((item) => (
                <li key={item.path}>
                  <a
                    href={item.path}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(item.path);
                    }}
                    className="hover:text-emerald-500 transition-colors"
                  >
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className={`max-w-7xl mx-auto px-4 sm:px-6 pt-6 border-t border-slate-800/50 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
        <div>
          © {new Date().getFullYear()} Brother Store. {t('footer.rights')} ·{' '}
          <a href="mailto:mdrk59787@gmail.com" className="text-emerald-400 hover:underline">
            mdrk59787@gmail.com
          </a>
        </div>
        <div className="flex items-center gap-4">
          <a href="/sitemap.xml" target="_blank" rel="noopener noreferrer" className="hover:text-emerald-500">
            Sitemap XML
          </a>
          <span>·</span>
          <a href="/robots.txt" target="_blank" rel="noopener noreferrer" className="hover:text-emerald-500">
            Robots.txt
          </a>
        </div>
      </div>
    </footer>
  );
};
