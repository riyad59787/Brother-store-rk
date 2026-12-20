import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Code2,
  Lock,
  Mail,
  User,
  Globe,
  UploadCloud,
  CheckCircle2,
  AlertTriangle,
  Play,
  Clock,
  Sparkles,
  ExternalLink,
  Trash2,
  ShieldAlert,
  Zap,
  HelpCircle,
  Eye,
  LogOut,
  Layers,
  ArrowRight,
  Video,
  RefreshCw,
  Database,
  HardDrive,
  Check,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import {
  getLocalStorageCacheStats,
  clearLocalStorageAppCache,
  forceRefreshAppCache,
} from '../services/appPersistence.ts';
import { EASE_4K } from '../lib/motionVariants.ts';

interface DeveloperProfile {
  id: number;
  slug: string;
  name: string;
  email: string;
  websiteUrl?: string;
  bio?: string;
  verifiedPublisher?: boolean;
}

interface DeveloperApp {
  id: number;
  name: string;
  packageName: string;
  slug: string;
  appType: string;
  iconUrl: string;
  status: string;
  downloadCount: number;
  createdAt: string;
}

export const DeveloperConsolePage: React.FC = () => {
  const { lang, theme, navigate, updatePageSeo, adSettings } = useApp();
  const isDark = theme === 'dark';

  // Auth State
  const [developer, setDeveloper] = useState<DeveloperProfile | null>(() => {
    try {
      const stored = localStorage.getItem('brother_developer_profile');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });
  const [devApps, setDevApps] = useState<DeveloperApp[]>([]);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authWebsite, setAuthWebsite] = useState('');
  const [authBio, setAuthBio] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // App Submission Form State
  const [appName, setAppName] = useState('');
  const [packageName, setPackageName] = useState('');
  const [downloadUrl, setDownloadUrl] = useState('');
  const [appType, setAppType] = useState<'game' | 'app'>('game');
  const [versionName, setVersionName] = useState('1.0.0');
  const [fileSizeMb, setFileSizeMb] = useState(45);
  const [iconUrl, setIconUrl] = useState('');
  const [screenshotUrls, setScreenshotUrls] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [description, setDescription] = useState('');

  // 10 Ads Verification Gate State (Mandatory requirement for publishing free apps)
  const [watchedAds, setWatchedAds] = useState<number>(0);
  const [adModalOpen, setAdModalOpen] = useState(false);
  const [adSecondsLeft, setAdSecondsLeft] = useState(15);
  const [adBlockDetected, setAdBlockDetected] = useState(false);
  const [submittingApp, setSubmittingApp] = useState(false);
  const [publishSuccessMsg, setPublishSuccessMsg] = useState<string | null>(null);
  const [publishErrorMsg, setPublishErrorMsg] = useState<string | null>(null);

  // Cache & Force-Refresh Management State
  const [cacheStats, setCacheStats] = useState(() => getLocalStorageCacheStats());
  const [cacheRefreshing, setCacheRefreshing] = useState(false);
  const [cacheFeedback, setCacheFeedback] = useState<{
    type: 'success' | 'info' | 'error';
    text: string;
    details?: string;
  } | null>(null);

  const refreshCacheInfo = () => {
    setCacheStats(getLocalStorageCacheStats());
  };

  const handleClearAppCache = () => {
    const res = clearLocalStorageAppCache();
    refreshCacheInfo();
    if (developer?.id) {
      fetchDevApps(developer.id);
    }
    setCacheFeedback({
      type: 'success',
      text: lang === 'bn'
        ? `ক্যাশ সফলভাবে ক্লিয়ার করা হয়েছে! ${res.clearedCount}টি অ্যাপ রেকর্ড মুছে ফেলা হয়েছে (${(res.clearedBytes / 1024).toFixed(1)} KB খালাস)।`
        : `Cache successfully cleared! Removed ${res.clearedCount} local app records (${(res.clearedBytes / 1024).toFixed(1)} KB freed).`,
      details: lang === 'bn'
        ? 'লোকাল স্টোরেজ থেকে স্টেল অ্যাপ ডেটা মুছে দেওয়া হয়েছে এবং স্টোরফ্রন্ট অবিলম্বে রিফ্রেশ হবে।'
        : 'Stale local storage app state was wiped clean. Open storefront views will reflect the canonical database.',
    });
  };

  const handleForceRefreshAppCache = async () => {
    setCacheRefreshing(true);
    setCacheFeedback(null);
    try {
      const res = await forceRefreshAppCache();
      refreshCacheInfo();
      if (developer?.id) {
        await fetchDevApps(developer.id);
      }
      setCacheFeedback({
        type: 'success',
        text: lang === 'bn'
          ? `ফোর্স রিফ্রেশ সম্পন্ন! ${res.refreshedCount}টি অ্যাপ ডেটা রিলোড হয়েছে (${res.cloudCount} ক্লাউড + ${res.serverCount} সার্ভার ক্যাটালগ)।`
          : `Force-refresh complete! Re-synchronized ${res.refreshedCount} apps (${res.cloudCount} cloud + ${res.serverCount} server catalog).`,
        details: lang === 'bn'
          ? 'ক্লাউড ফায়ারস্টোর ও সার্ভার থেকে ফ্রেশ ডেটা ফেচ করে লোকাল স্টোরেজ স্টেট আপডেট করা হয়েছে।'
          : 'Fresh app records were retrieved from Cloud Firestore and server API, overwriting any stale cache.',
      });
    } catch (err: any) {
      setCacheFeedback({
        type: 'error',
        text: lang === 'bn' ? 'ফোর্স রিফ্রেশ ব্যর্থ হয়েছে।' : 'Force refresh failed.',
        details: err.message,
      });
    } finally {
      setCacheRefreshing(false);
    }
  };

  useEffect(() => {
    updatePageSeo({
      title: lang === 'bn' ? 'ডেভেলপার মোড ও কনসোল – Brother Store' : 'Developer Mode & Console – Brother Store',
      description: 'Publish your Android applications and games on Brother Store using direct download links.',
      canonicalPath: '/developer-mode',
    });
  }, [lang, updatePageSeo]);

  // Anti AdBlocker Detection
  useEffect(() => {
    const testAd = document.createElement('div');
    testAd.innerHTML = '&nbsp;';
    testAd.className = 'adsbox pub_300x250 pub_300x250m pub_728x90 text-ad text_ad banner_ad';
    testAd.style.position = 'absolute';
    testAd.style.top = '-9999px';
    document.body.appendChild(testAd);

    const check = setTimeout(() => {
      if (testAd.offsetHeight === 0 || testAd.clientHeight === 0) {
        setAdBlockDetected(true);
      }
      document.body.removeChild(testAd);
    }, 100);

    return () => clearTimeout(check);
  }, []);

  // Fetch developer apps if logged in
  const fetchDevApps = async (devId: number) => {
    try {
      const res = await fetch(`/api/developer/profile/${devId}`);
      if (res.ok) {
        const data = await res.json();
        setDevApps(data.apps || []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (developer?.id) {
      fetchDevApps(developer.id);
    }
  }, [developer]);

  // Ad viewing countdown timer
  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (adModalOpen && adSecondsLeft > 0) {
      timer = setInterval(() => {
        setAdSecondsLeft((prev) => prev - 1);
      }, 1000);
    }
    return () => clearInterval(timer);
  }, [adModalOpen, adSecondsLeft]);

  const handleDevAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    setAuthLoading(true);

    try {
      if (authMode === 'register') {
        const res = await fetch('/api/developer/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: authName,
            email: authEmail,
            password: authPassword,
            websiteUrl: authWebsite,
            bio: authBio,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Registration failed');
        setDeveloper(data.developer);
        localStorage.setItem('brother_developer_profile', JSON.stringify(data.developer));
      } else {
        const res = await fetch('/api/developer/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: authEmail,
            password: authPassword,
          }),
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Login failed');
        setDeveloper(data.developer);
        localStorage.setItem('brother_developer_profile', JSON.stringify(data.developer));
      }
    } catch (err: any) {
      setAuthError(err.message || 'Authentication error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleDevLogout = () => {
    setDeveloper(null);
    setDevApps([]);
    localStorage.removeItem('brother_developer_profile');
  };

  // Launch Ad
  const handleWatchAd = () => {
    if (adBlockDetected) {
      alert(
        lang === 'bn'
          ? 'অ্যাড ব্লকার ডিটেক্ট হয়েছে! দয়া করে আপনার অ্যাড ব্লকার বন্ধ করুন।'
          : 'Ad-Blocker detected! Please disable ad-blocker to watch sponsor ads.'
      );
      return;
    }

    setAdSecondsLeft(15);
    setAdModalOpen(true);

    // Call StartApp / Start.io SDK if present
    const win = window as any;
    try {
      if (win.startio?.showRewardedAd) {
        win.startio.showRewardedAd({ appId: '209591447' });
      } else if (win.StartApp?.showAd) {
        win.StartApp.showAd({ appId: '209591447' });
      }
    } catch {}
  };

  const handleFinishAd = () => {
    setWatchedAds((prev) => Math.min(10, prev + 1));
    setAdModalOpen(false);
  };

  const handlePublishApp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!developer) return;
    setPublishErrorMsg(null);
    setPublishSuccessMsg(null);

    if (watchedAds < 10) {
      setPublishErrorMsg(
        lang === 'bn'
          ? `অ্যাপ পাবলিশ করতে অবশ্যই ১০টি অ্যাড দেখতে হবে। আপনি দেখেছেন ${watchedAds}/১০টি।`
          : `Must watch all 10 sponsor ads before publishing for free. You watched ${watchedAds}/10.`
      );
      return;
    }

    if (!downloadUrl.trim().startsWith('http')) {
      setPublishErrorMsg(
        lang === 'bn'
          ? 'অনুগ্রহ করে সঠিক ডাউনলোড লিঙ্ক দিন (Google Drive, MediaFire, Mega, ইত্যাদি)।'
          : 'Please enter a valid HTTP/HTTPS download link.'
      );
      return;
    }

    setSubmittingApp(true);
    try {
      const res = await fetch('/api/developer/apps/publish', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          developerId: developer.id,
          name: appName,
          packageName,
          downloadUrl,
          appType,
          version: versionName,
          fileSizeMb,
          iconUrl: iconUrl || 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?w=200&auto=format&fit=crop&q=80',
          screenshots: screenshotUrls ? screenshotUrls.split(',').map((s) => s.trim()) : [],
          shortDescription,
          description,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to publish application');

      setPublishSuccessMsg(
        lang === 'bn'
          ? `🎉 অভিনন্দন! "${appName}" সফলভাবে প্রকাশিত হয়েছে!`
          : `🎉 Success! "${appName}" is now publicly published!`
      );

      // Reset form
      setAppName('');
      setPackageName('');
      setDownloadUrl('');
      setShortDescription('');
      setDescription('');
      setWatchedAds(0); // Reset for next app

      fetchDevApps(developer.id);
    } catch (err: any) {
      setPublishErrorMsg(err.message || 'Publishing failed.');
    } finally {
      setSubmittingApp(false);
    }
  };

  const handleDeleteApp = async (appId: number) => {
    if (!developer) return;
    if (!confirm(lang === 'bn' ? 'আপনি কি নিশ্চিত যে এই অ্যাপটি ডিলিট করতে চান?' : 'Are you sure you want to delete this app?')) return;

    try {
      const res = await fetch(`/api/developer/apps/${appId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ developerId: developer.id }),
      });
      if (res.ok) {
        setDevApps((prev) => prev.filter((a) => a.id !== appId));
      }
    } catch {
      // ignore
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Page Header */}
      <div className="p-6 rounded-3xl bg-gradient-to-r from-cyan-950/60 via-[#0D1627] to-slate-900 border border-cyan-500/30 flex flex-wrap items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-mono uppercase text-cyan-400 font-bold">
            <Code2 className="w-4 h-4" />
            <span>Brother Store Developer Hub</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black font-display tracking-tight text-white">
            {lang === 'bn' ? 'ব্রাদার স্টোর ডেভেলপার মোড' : 'Brother Store Developer Mode'}
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 max-w-xl">
            {lang === 'bn'
              ? 'এখানে কোনো APK ফাইল আপলোড করতে হবে না। শুধুমাত্র আপনার অ্যাপের ডাউনলোড লিঙ্ক (Drive, MediaFire, Mega, ইত্যাদি) শেয়ার করে সরাসরি পাবলিশ করুন।'
              : 'Zero APK hosting hassle. Publish your apps and games instantly using your direct download links (Google Drive, MediaFire, Mega, GitHub, etc.).'}
          </p>
        </div>

        {developer && (
          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="text-xs font-bold text-cyan-300">{developer.name}</div>
              <div className="text-[11px] text-slate-400 font-mono">{developer.email}</div>
            </div>
            <button
              type="button"
              onClick={handleDevLogout}
              className="p-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs font-bold flex items-center gap-1.5"
            >
              <LogOut className="w-4 h-4" />
              <span>Logout</span>
            </button>
          </div>
        )}
      </div>

      {/* Ad Blocker Alert Warning Banner */}
      {adBlockDetected && (
        <div className="p-4 rounded-2xl bg-rose-500/15 border-2 border-rose-500 text-rose-200 text-xs flex items-center gap-3 shadow-lg">
          <ShieldAlert className="w-6 h-6 text-rose-400 shrink-0 animate-pulse" />
          <div className="leading-relaxed">
            <div className="font-bold text-sm text-rose-300">
              {lang === 'bn' ? 'অ্যাড ব্লকার ডিটেক্ট করা হয়েছে (AdBlocker Detected)!' : 'AdBlocker Detected!'}
            </div>
            <div>
              {lang === 'bn'
                ? 'ফ্রি অ্যাপ পাবলিশ করার জন্য ১০টি স্পনসর অ্যাড দেখা আবশ্যক। অনুগ্রহ করে আপনার ব্রাউজারের AdBlocker এক্সটেনশনটি বন্ধ করুন।'
                : 'Please disable your ad-blocker extension to watch the 10 sponsor ads and submit your app.'}
            </div>
          </div>
        </div>
      )}

      {/* Developer Storage & Cache Force-Refresh Utility */}
      <div className="p-5 sm:p-6 rounded-3xl bg-[#0F1523]/95 border border-cyan-500/30 text-white space-y-4 shadow-xl glass-4k-card relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-gradient-to-bl from-cyan-500/10 via-emerald-500/5 to-transparent rounded-full blur-3xl pointer-events-none" />

        <div className="flex flex-wrap items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-cyan-500 via-teal-400 to-emerald-400 p-0.5 shadow-lg shadow-cyan-500/20 flex-shrink-0">
              <div className="w-full h-full bg-[#080D18] rounded-[14px] flex items-center justify-center">
                <Database className="w-5 h-5 text-cyan-400" />
              </div>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base sm:text-lg font-bold font-display text-white">
                  {lang === 'bn' ? 'অ্যাপ ক্যাশ ও লোকাল স্টোরেজ স্টেট ইউটিলিটি' : 'App Cache & Local Storage State Utility'}
                </h2>
                <span className="px-2 py-0.5 rounded-md bg-cyan-500/15 border border-cyan-500/30 text-cyan-300 font-mono text-[10px] uppercase font-bold">
                  Dev Tool
                </span>
              </div>
              <p className="text-xs text-slate-300">
                {lang === 'bn'
                  ? 'লোকাল স্টোরেজ থেকে স্টেল/পুরানো অ্যাপ ডেটা পরিষ্কার করুন এবং ক্লাউড ফায়ারস্টোর থেকে ফ্রেশ অ্যাপস ফোর্স-রিফ্রেশ করুন।'
                  : 'Force-refresh stale or desynchronized app data from the browser local storage state and Firestore cloud.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 ml-auto">
            <button
              type="button"
              disabled={cacheRefreshing}
              onClick={handleForceRefreshAppCache}
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 text-xs font-bold shadow-md shadow-cyan-500/20 hover:opacity-95 flex items-center gap-2 btn-stylish-press disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${cacheRefreshing ? 'animate-spin' : ''}`} />
              <span>
                {cacheRefreshing
                  ? lang === 'bn' ? 'রিফ্রেশ হচ্ছে...' : 'Refreshing...'
                  : lang === 'bn' ? 'ফোর্স রিফ্রেশ (Force Refresh)' : 'Force Refresh App Data'}
              </span>
            </button>

            <button
              type="button"
              disabled={cacheRefreshing}
              onClick={handleClearAppCache}
              className="px-4 py-2.5 rounded-xl border border-rose-500/40 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 text-xs font-bold flex items-center gap-1.5 btn-stylish-press disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{lang === 'bn' ? 'ক্যাশ ক্লিয়ার (Clear Cache)' : 'Clear App Cache'}</span>
            </button>
          </div>
        </div>

        {/* Live Cache Status Metric Chips */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1">
            <div className="text-[10px] text-slate-400 font-mono uppercase flex items-center gap-1">
              <HardDrive className="w-3 h-3 text-cyan-400" />
              <span>{lang === 'bn' ? 'ক্যাশকৃত অ্যাপস' : 'Cached Apps'}</span>
            </div>
            <div className="text-base font-bold font-mono text-cyan-300">
              {cacheStats.appCount} <span className="text-xs text-slate-400 font-normal">{lang === 'bn' ? 'টি' : 'items'}</span>
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1">
            <div className="text-[10px] text-slate-400 font-mono uppercase flex items-center gap-1">
              <Database className="w-3 h-3 text-emerald-400" />
              <span>{lang === 'bn' ? 'স্টোরেজ সাইজ' : 'Storage Size'}</span>
            </div>
            <div className="text-base font-bold font-mono text-emerald-300">
              {cacheStats.formattedSize}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1">
            <div className="text-[10px] text-slate-400 font-mono uppercase flex items-center gap-1">
              <Sparkles className="w-3 h-3 text-amber-400" />
              <span>{lang === 'bn' ? 'ক্যাশ স্থিতি' : 'Cache Health'}</span>
            </div>
            <div className="text-xs font-bold font-mono flex items-center gap-1 text-amber-300">
              {cacheStats.hasStaleData ? (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400" />
                  <span className="text-rose-300">Stale Detected</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-300">Clean &amp; In-Sync</span>
                </>
              )}
            </div>
          </div>

          <div className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1">
            <div className="text-[10px] text-slate-400 font-mono uppercase flex items-center gap-1">
              <Zap className="w-3 h-3 text-purple-400" />
              <span>{lang === 'bn' ? 'সিঙ্ক সোর্স' : 'Cloud Sync'}</span>
            </div>
            <div className="text-xs font-bold font-mono text-purple-300 truncate">
              Firestore Cloud
            </div>
          </div>
        </div>

        {/* Live Feedback Toast/Banner */}
        <AnimatePresence>
          {cacheFeedback && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.28, ease: EASE_4K }}
              className={`p-3.5 rounded-2xl border text-xs flex items-start gap-2.5 ${
                cacheFeedback.type === 'success'
                  ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                  : cacheFeedback.type === 'error'
                  ? 'bg-rose-500/15 border-rose-400/50 text-rose-200'
                  : 'bg-cyan-500/15 border-cyan-400/50 text-cyan-200'
              }`}
            >
              {cacheFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div className="space-y-0.5">
                <div className="font-bold">{cacheFeedback.text}</div>
                {cacheFeedback.details && (
                  <div className="text-[11px] opacity-85 leading-relaxed">{cacheFeedback.details}</div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!developer ? (
        /* Developer Login / Register Portal */
        <div className="max-w-md mx-auto p-6 sm:p-8 rounded-3xl bg-[#0F1523] border border-cyan-500/30 text-white shadow-2xl space-y-6">
          <div className="text-center space-y-1">
            <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center mx-auto mb-2 border border-cyan-500/30">
              <Code2 className="w-6 h-6" />
            </div>
            <h2 className="text-lg font-bold font-display">
              {authMode === 'login'
                ? lang === 'bn'
                  ? 'ডেভেলপার অ্যাকাউন্টে লগইন করুন'
                  : 'Developer Portal Sign In'
                : lang === 'bn'
                ? 'নতুন ডেভেলপার অ্যাকাউন্ট তৈরি করুন'
                : 'Create Developer Account'}
            </h2>
            <p className="text-xs text-slate-400">
              {lang === 'bn'
                ? 'আপনার অ্যাপ ও গেমসমূহ ম্যানেজ ও পাবলিশ করার পোর্টাল'
                : 'Publish link-based applications and track downloads'}
            </p>
          </div>

          {/* Toggle */}
          <div className="grid grid-cols-2 p-1 rounded-xl bg-white/5 border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => setAuthMode('login')}
              className={`py-2 rounded-lg font-bold transition-all ${
                authMode === 'login' ? 'bg-cyan-400 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('register')}
              className={`py-2 rounded-lg font-bold transition-all ${
                authMode === 'register' ? 'bg-cyan-400 text-slate-950 shadow-sm' : 'text-slate-400 hover:text-white'
              }`}
            >
              Register
            </button>
          </div>

          {authError && (
            <div className="p-3 rounded-xl bg-rose-500/20 border border-rose-500 text-xs text-rose-200">
              {authError}
            </div>
          )}

          <form onSubmit={handleDevAuth} className="space-y-4 text-xs">
            {authMode === 'register' && (
              <div>
                <label className="block font-semibold mb-1 text-slate-300">
                  {lang === 'bn' ? 'ডেভেলপার / স্টুডিও নাম *' : 'Developer / Studio Name *'}
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-cyan-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    placeholder="e.g. DreamForge Games BD"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/10 bg-[#080D18] focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>
            )}

            <div>
              <label className="block font-semibold mb-1 text-slate-300">
                {lang === 'bn' ? 'ইমেইল অ্যাড্রেস *' : 'Developer Email Address *'}
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-cyan-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="developer@studio.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/10 bg-[#080D18] font-mono focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold mb-1 text-slate-300">
                {lang === 'bn' ? 'পাসওয়ার্ড *' : 'Password *'}
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-cyan-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  minLength={4}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/10 bg-[#080D18] font-mono focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            {authMode === 'register' && (
              <>
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Website or GitHub (Optional)</label>
                  <div className="relative">
                    <Globe className="w-4 h-4 text-cyan-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      value={authWebsite}
                      onChange={(e) => setAuthWebsite(e.target.value)}
                      placeholder="https://mygame.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/10 bg-[#080D18] focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>
                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Short Bio / Description</label>
                  <input
                    type="text"
                    value={authBio}
                    onChange={(e) => setAuthBio(e.target.value)}
                    placeholder="Mobile game developer creating action RPGs"
                    className="w-full px-3 py-2.5 rounded-xl border border-white/10 bg-[#080D18] focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full py-3.5 rounded-xl bg-gradient-to-r from-cyan-400 to-emerald-400 text-slate-950 font-bold text-xs sm:text-sm shadow-lg shadow-cyan-500/25 flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50"
            >
              <span>{authLoading ? 'Authenticating...' : authMode === 'login' ? 'Enter Developer Console' : 'Register Developer Account'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      ) : (
        /* Developer Workspace */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* LEFT 7 Cols: Publish New App Form */}
          <div className="lg:col-span-7 space-y-6">
            <div className="p-6 sm:p-7 rounded-3xl bg-[#0F1523] border border-cyan-500/30 text-white space-y-6 shadow-xl">
              <div>
                <div className="text-xs font-mono uppercase text-cyan-400 font-bold flex items-center gap-1.5">
                  <UploadCloud className="w-4 h-4" />
                  <span>Link-Based Publishing Engine</span>
                </div>
                <h2 className="text-xl font-bold font-display mt-1">
                  {lang === 'bn' ? 'নতুন অ্যাপ পাবলিশ করুন (লিঙ্ক শেয়ার)' : 'Publish Link-Based Application'}
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  {lang === 'bn'
                    ? 'কোনো এপিকে ফাইল আপলোড করতে হবে না। শুধুমাত্র গুগল ড্রাইভ বা মিডিয়াফায়ার লিঙ্ক বসিয়ে দিন।'
                    : 'Paste direct link from MediaFire, Google Drive, Mega, GitHub Releases, or PlayStore.'}
                </p>
              </div>

              {publishSuccessMsg && (
                <div className="p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-400 text-emerald-200 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{publishSuccessMsg}</span>
                </div>
              )}

              {publishErrorMsg && (
                <div className="p-3.5 rounded-2xl bg-rose-500/20 border border-rose-500 text-rose-200 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
                  <span>{publishErrorMsg}</span>
                </div>
              )}

              <form onSubmit={handlePublishApp} className="space-y-4 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-semibold mb-1 text-slate-300">
                      {lang === 'bn' ? 'অ্যাপের নাম *' : 'Application Name *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={appName}
                      onChange={(e) => setAppName(e.target.value)}
                      placeholder="e.g. Shadow Fighter Extreme"
                      className="w-full px-3 py-2.5 rounded-xl border border-white/10 bg-[#080D18] focus:outline-none focus:border-cyan-400"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 text-slate-300">
                      {lang === 'bn' ? 'প্যাকেজ নাম (Package Name) *' : 'Package Name *'}
                    </label>
                    <input
                      type="text"
                      required
                      value={packageName}
                      onChange={(e) => setPackageName(e.target.value)}
                      placeholder="e.g. com.studio.shadowfighter"
                      className="w-full px-3 py-2.5 rounded-xl border border-white/10 bg-[#080D18] font-mono focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>

                {/* Direct Download URL Input */}
                <div>
                  <label className="block font-semibold mb-1 text-slate-300 flex items-center justify-between">
                    <span>{lang === 'bn' ? 'সরাসরি এপিকে ডাউনলোড লিঙ্ক (Direct Download Link) *' : 'Direct APK Download Link (MediaFire / Drive / Mega) *'}</span>
                    <span className="text-[10px] text-cyan-400 font-mono">No File Upload Needed</span>
                  </label>
                  <div className="relative">
                    <ExternalLink className="w-4 h-4 text-cyan-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      required
                      value={downloadUrl}
                      onChange={(e) => setDownloadUrl(e.target.value)}
                      placeholder="https://www.mediafire.com/file/... or Google Drive Link"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/10 bg-[#080D18] font-mono text-cyan-300 focus:outline-none focus:border-cyan-400"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block font-semibold mb-1 text-slate-300">App Type</label>
                    <select
                      value={appType}
                      onChange={(e) => setAppType(e.target.value as any)}
                      className="w-full px-3 py-2.5 rounded-xl border border-white/10 bg-[#080D18] focus:outline-none"
                    >
                      <option value="game">Game (গেম)</option>
                      <option value="app">Application (অ্যাপ)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 text-slate-300">Version Name</label>
                    <input
                      type="text"
                      required
                      value={versionName}
                      onChange={(e) => setVersionName(e.target.value)}
                      placeholder="1.0.0"
                      className="w-full px-3 py-2.5 rounded-xl border border-white/10 bg-[#080D18] font-mono focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 text-slate-300">Approx. Size (MB)</label>
                    <input
                      type="number"
                      min={1}
                      max={4000}
                      value={fileSizeMb}
                      onChange={(e) => setFileSizeMb(Number(e.target.value))}
                      className="w-full px-3 py-2.5 rounded-xl border border-white/10 bg-[#080D18] font-mono focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-semibold mb-1 text-slate-300">App Icon Image URL</label>
                    <input
                      type="url"
                      value={iconUrl}
                      onChange={(e) => setIconUrl(e.target.value)}
                      placeholder="https://.../icon.png"
                      className="w-full px-3 py-2.5 rounded-xl border border-white/10 bg-[#080D18] focus:outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-semibold mb-1 text-slate-300">Screenshots URLs (comma separated)</label>
                    <input
                      type="text"
                      value={screenshotUrls}
                      onChange={(e) => setScreenshotUrls(e.target.value)}
                      placeholder="https://.../s1.jpg, https://.../s2.jpg"
                      className="w-full px-3 py-2.5 rounded-xl border border-white/10 bg-[#080D18] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Short Summary</label>
                  <input
                    type="text"
                    required
                    value={shortDescription}
                    onChange={(e) => setShortDescription(e.target.value)}
                    placeholder="One-line highlight of your app or game"
                    className="w-full px-3 py-2.5 rounded-xl border border-white/10 bg-[#080D18] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold mb-1 text-slate-300">Full Description</label>
                  <textarea
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Detailed features, gameplay, controls, and instructions..."
                    className="w-full px-3 py-2 rounded-xl border border-white/10 bg-[#080D18] focus:outline-none"
                  />
                </div>

                {/* 10 Ads Verification Box */}
                <div className="p-4 rounded-2xl bg-gradient-to-r from-amber-500/10 via-yellow-500/10 to-amber-500/10 border border-amber-500/30 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Zap className="w-4 h-4 text-amber-400" />
                      <span className="font-bold text-xs text-amber-300">
                        {lang === 'bn'
                          ? 'ফ্রি অ্যাপ ছাড়ার জন্য ১০টি স্পনসর অ্যাড দেখা জরুরি'
                          : 'Mandatory 10 Sponsor Ads Requirement (App ID: 209591447)'}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-amber-400">
                      {watchedAds} / 10
                    </span>
                  </div>

                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    {lang === 'bn'
                      ? 'ফ্রি পাবলিশিং সক্রিয় করতে স্টার্ট আইও (Start.io ID: 209591447) থেকে ১০টি অ্যাড দেখা সম্পন্ন করতে হবে।'
                      : 'To publish apps completely free without fees, you must watch 10 full sponsor video ads.'}
                  </p>

                  <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden">
                    <div
                      className="bg-amber-400 h-full transition-all duration-300"
                      style={{ width: `${(watchedAds / 10) * 100}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <button
                      type="button"
                      onClick={handleWatchAd}
                      disabled={watchedAds >= 10}
                      className="px-4 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs flex items-center gap-1.5 disabled:opacity-50 shadow-md"
                    >
                      <Play className="w-3.5 h-3.5 fill-current" />
                      <span>
                        {watchedAds >= 10
                          ? '✅ ১০টি অ্যাড দেখা সম্পন্ন!'
                          : `অ্যাড দেখুন (${watchedAds + 1}/১০)`}
                      </span>
                    </button>

                    {watchedAds >= 10 ? (
                      <span className="text-[11px] font-bold text-emerald-400 flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Ready to Publish</span>
                      </span>
                    ) : (
                      <span className="text-[11px] text-slate-400">
                        আর {10 - watchedAds}টি অ্যাড বাকি
                      </span>
                    )}
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingApp || watchedAds < 10}
                  className="w-full py-4 rounded-2xl brand-gradient-bg text-slate-950 font-black text-sm tracking-wide shadow-xl shadow-emerald-500/25 flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50 transition-all cursor-pointer"
                >
                  <UploadCloud className="w-5 h-5" />
                  <span>
                    {submittingApp
                      ? 'অ্যাপ পাবলিশ করা হচ্ছে...'
                      : watchedAds >= 10
                      ? 'এখনই অ্যাপ পাবলিশ করুন (Publish App Now)'
                      : `আগে ১০টি অ্যাড দেখুন (${watchedAds}/১০)`}
                  </span>
                </button>
              </form>
            </div>
          </div>

          {/* RIGHT 5 Cols: Developer Profile & My Published Apps */}
          <div className="lg:col-span-5 space-y-6">
            {/* Developer Card */}
            <div className="p-5 rounded-3xl bg-[#0F1523] border border-cyan-500/30 text-white space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 text-cyan-400 border border-cyan-500/40 flex items-center justify-center font-bold text-lg font-display">
                  {developer.name[0].toUpperCase()}
                </div>
                <div>
                  <div className="font-bold text-sm text-cyan-300">{developer.name}</div>
                  <div className="text-xs text-slate-400 font-mono">{developer.email}</div>
                  <div className="text-[10px] text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full inline-block mt-1">
                    Verified Independent Developer
                  </div>
                </div>
              </div>

              {developer.bio && (
                <p className="text-xs text-slate-300 italic pt-1 border-t border-white/10">
                  "{developer.bio}"
                </p>
              )}
            </div>

            {/* My Published Apps List */}
            <div className="p-5 rounded-3xl bg-[#0F1523] border border-cyan-500/30 text-white space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold font-display flex items-center gap-2">
                  <Layers className="w-4 h-4 text-cyan-400" />
                  <span>{lang === 'bn' ? 'আমার প্রকাশিত অ্যাপসমূহ' : 'My Published Apps'}</span>
                </h3>
                <span className="text-xs font-mono text-cyan-400 font-bold">
                  {devApps.length} Apps
                </span>
              </div>

              {devApps.length === 0 ? (
                <div className="p-6 rounded-2xl bg-white/5 border border-white/10 text-center text-xs text-slate-400 space-y-1">
                  <Code2 className="w-6 h-6 mx-auto text-cyan-400/60" />
                  <div>{lang === 'bn' ? 'আপনি এখনো কোনো অ্যাপ পাবলিশ করেননি।' : 'No apps published yet under your developer account.'}</div>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                  {devApps.map((item) => (
                    <div
                      key={item.id}
                      className="p-3 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.iconUrl}
                          alt={item.name}
                          className="w-10 h-10 rounded-xl object-cover bg-slate-900 border border-slate-700 shrink-0"
                        />
                        <div className="min-w-0">
                          <div className="font-bold truncate text-slate-200">{item.name}</div>
                          <div className="text-[10px] text-slate-400 font-mono truncate">{item.packageName}</div>
                          <div className="text-[10px] text-emerald-400 font-mono mt-0.5">
                            {item.downloadCount || 0} Downloads · Published
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => navigate(`/app/${item.slug}`)}
                          className="px-2.5 py-1 rounded-lg bg-cyan-500/20 text-cyan-300 font-bold text-[11px] hover:bg-cyan-500/30"
                        >
                          View
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteApp(item.id)}
                          className="p-1.5 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/20"
                          title="Delete App"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 10-Ads Viewing Modal (Start.io ID: 209591447) */}
      <AnimatePresence>
        {adModalOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.95 }}
              animate={{ scale: 1 }}
              exit={{ scale: 0.95 }}
              className="w-full max-w-md rounded-3xl bg-[#090E1A] border-2 border-amber-400 text-white p-6 space-y-4 shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-ping" />
                  <span className="font-bold text-xs font-mono text-amber-300">
                    Start.io Sponsor Video Ad #{watchedAds + 1}
                  </span>
                </div>
                <span className="text-xs font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold">
                  App ID: 209591447
                </span>
              </div>

              {/* Video Mockup */}
              <div className="aspect-video rounded-2xl bg-black border border-white/10 relative overflow-hidden flex flex-col items-center justify-center text-center p-4">
                <Video className="w-10 h-10 text-amber-400 animate-pulse mb-2" />
                <div className="font-bold text-sm">Start.io Premium Rewarded Video</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {lang === 'bn' ? 'ফ্রি অ্যাপ পাবলিশিং আনলক হচ্ছে...' : 'Verifying sponsor engagement for free app submission...'}
                </div>

                <div className="absolute bottom-3 inset-x-4 flex items-center justify-between text-xs font-mono text-amber-300">
                  <span>StartApp 209591447</span>
                  <span>{adSecondsLeft > 0 ? `⏱️ ${adSecondsLeft}s remaining` : '✅ Completed!'}</span>
                </div>
              </div>

              {/* Action Button */}
              {adSecondsLeft > 0 ? (
                <div className="w-full py-3 rounded-xl bg-slate-800 text-slate-400 font-bold text-xs text-center">
                  {lang === 'bn' ? `দয়া করে অপেক্ষা করুন (${adSecondsLeft}s)...` : `Please watch video (${adSecondsLeft}s)...`}
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleFinishAd}
                  className="w-full py-3 rounded-xl bg-gradient-to-r from-emerald-400 to-teal-400 text-slate-950 font-bold text-xs shadow-lg flex items-center justify-center gap-1.5"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    {lang === 'bn'
                      ? `অ্যাড সম্পন্ন হয়েছে! সংগ্রহ করুন (${watchedAds + 1}/১০)`
                      : `Ad Complete! Claim (${watchedAds + 1}/10)`}
                  </span>
                </button>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
