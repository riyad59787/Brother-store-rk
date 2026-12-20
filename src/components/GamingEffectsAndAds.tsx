import React, { useState, useEffect, useCallback } from 'react';
import {
  Gamepad2,
  Zap,
  ShieldCheck,
  Sparkles,
  ExternalLink,
  X,
  RefreshCw,
  Bell,
  Share2,
  Check,
  HeartHandshake,
  Crown,
  ShieldAlert,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import {
  ADMIN_AVATAR_SRC,
  CHANNEL_AVATAR_SRC,
  PlatformIcon,
  RoleBracketBadge,
} from './OfficialSocialLinksGrid.tsx';

const GAMING_FLYBY_BANNERS = [
  {
    title: 'TURBO GAMING ENGINE ACTIVE',
    subtitle: '120FPS Vulkan & Split XAPK Packages Verified',
    color: 'from-emerald-500/90 via-cyan-500/90 to-violet-600/90',
    icon: Zap,
  },
  {
    title: 'BROTHER STORE ARENA READY',
    subtitle: 'SHA-256 Attested Android Games & Pro Utilities',
    color: 'from-violet-600/90 via-fuchsia-500/90 to-cyan-500/90',
    icon: Gamepad2,
  },
  {
    title: 'CRYPTOGRAPHICALLY SIGNED APKs',
    subtitle: 'Zero-Tamper Quarantine Verification Pipeline',
    color: 'from-cyan-500/90 via-emerald-500/90 to-teal-600/90',
    icon: ShieldCheck,
  },
  {
    title: 'HIGH-SPEED VAULT MIRRORS',
    subtitle: 'Instant Ephemeral Sessions · Tracked in Your Account',
    color: 'from-amber-500/90 via-rose-500/90 to-violet-600/90',
    icon: Sparkles,
  },
];

export const GamingEffectsAndAds: React.FC = () => {
  const {
    theme,
    lang,
    adSettings,
    gamingFxEnabled,
    flybyTriggerCount,
    triggerGamingFlyby,
    simulateAdBlock,
    setSimulateAdBlock,
    currentPath,
    adminProfile,
    isPremiumActive,
    shouldShowAds,
    performanceMode,
    setSupportModalOpen,
    setPremiumModalOpen,
  } = useApp();

  const isAdminArea =
    currentPath.startsWith('/admin') ||
    currentPath.startsWith('/brother-control-portal') ||
    currentPath.startsWith('/secure-admin-portal') ||
    Boolean(adminProfile);

  const [activeFlybyIndex, setActiveFlybyIndex] = useState<number | null>(null);
  const [flybyKey, setFlybyKey] = useState<number>(0);
  const [showOfferToast, setShowOfferToast] = useState<boolean>(false);
  const [adBlockDetected, setAdBlockDetected] = useState<boolean>(false);
  const [checkingAdBlock, setCheckingAdBlock] = useState<boolean>(false);
  const [copiedShare, setCopiedShare] = useState<boolean>(false);
  const [dismissedAdBlock, setDismissedAdBlock] = useState<boolean>(false);

  const isDark = theme === 'dark';

  // Multi-Vector AdBlocker Detection (Network Probes + Script Error Trap + Cosmetic DOM Bait)
  const runAdBlockDetection = useCallback(async () => {
    if (isAdminArea || isPremiumActive || !shouldShowAds) {
      setAdBlockDetected(false);
      return false;
    }

    // Avoid false positive if device is completely offline
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      setAdBlockDetected(false);
      return false;
    }

    setCheckingAdBlock(true);
    let blocked = false;

    // Vector 1: Network Fetch Probes against major ad script endpoints
    const probeUrls = [
      'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js',
      'https://al5sm.com/tag.min.js',
      'https://bellnewyork.org/14/66a43cca49fcd255cbba93b65686b5bf',
      'https://accountut.com/1/8a14d60d3e1fdab95c0e047f002675b7',
    ];

    for (const url of probeUrls) {
      try {
        const controller = new AbortController();
        const timeout = setTimeout(() => controller.abort(), 3500);
        await fetch(url, {
          method: 'HEAD',
          mode: 'no-cors',
          cache: 'no-store',
          signal: controller.signal,
        });
        clearTimeout(timeout);
      } catch (err: any) {
        // An ad-blocker blocks fetch immediately (TypeError) whereas AbortError means slow network
        if (err?.name !== 'AbortError') {
          blocked = true;
          break;
        }
      }
    }

    // Vector 2: Cosmetic Filter DOM Bait (detects CSS-hiding extensions like uBlock / ABP / Brave)
    if (!blocked && typeof document !== 'undefined' && document.body) {
      try {
        const bait = document.createElement('div');
        bait.setAttribute('aria-hidden', 'true');
        bait.id = 'ad-banner-unit-bait';
        bait.className =
          'pub_300x250 pub_300x250m pub_728x90 text-ad textAd text_ad text_ads text-ads ad-banner adsbox doubleclick ad-placement';
        bait.style.cssText =
          'position: fixed !important; top: -9999px !important; left: -9999px !important; width: 120px !important; height: 120px !important; display: block !important; visibility: visible !important; pointer-events: none !important;';
        bait.innerHTML = '&nbsp;';
        document.body.appendChild(bait);

        await new Promise((r) => setTimeout(r, 80));

        const computed = window.getComputedStyle(bait);
        if (
          !document.body.contains(bait) ||
          bait.offsetHeight === 0 ||
          bait.offsetWidth === 0 ||
          computed.display === 'none' ||
          computed.visibility === 'hidden' ||
          computed.opacity === '0'
        ) {
          blocked = true;
        }
        bait.remove();
      } catch {
        // ignore DOM probe error
      }
    }

    setAdBlockDetected(blocked);
    if (blocked) {
      setDismissedAdBlock(false);
    }
    setCheckingAdBlock(false);
    return blocked;
  }, [isAdminArea, isPremiumActive, shouldShowAds]);

  useEffect(() => {
    if (isAdminArea || isPremiumActive || !shouldShowAds) return;

    const initialTimer = setTimeout(() => {
      runAdBlockDetection();
    }, 900);

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        runAdBlockDetection();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    const interval = setInterval(() => {
      runAdBlockDetection();
    }, 25000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [isAdminArea, isPremiumActive, shouldShowAds, runAdBlockDetection]);

  // Inject Adsterra Popunder + Social Bar + Monetag Scripts Cleanly (Strictly blocked on Admin routes & active BIP/VIP users)
  useEffect(() => {
    const scriptIds = [
      'adsterra-popunder-script',
      'adsterra-social-bar-script',
      'monetag-main-zone-script',
      'monetag-push-zone-script',
      'startio-web-sdk-script',
      'brother-custom-ad-script',
    ];
    scriptIds.forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.remove();
    });

    if (isAdminArea || !shouldShowAds || isPremiumActive) {
      // Purge dynamically injected ad scripts & floating third-party overlays immediately
      document
        .querySelectorAll(
          'script[src*="al5sm.com"], script[src*="bellnewyork.org"], script[src*="accountut.com"], script[src*="3nbf4.com"], script[src*="cdn.start.io"], iframe[src*="bellnewyork.org"], iframe[src*="accountut.com"], iframe[src*="al5sm.com"], iframe[src*="start.io"], [id^="container-d2edbc9de"], .at-social-bar'
        )
        .forEach((el) => el.remove());

      // Clear active toast/adblock modals immediately on VIP activation
      setShowOfferToast(false);
      setAdBlockDetected(false);

      // Unregister Monetag push/popunder service worker immediately for active BIP/VIP users
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => {
            regs.forEach((reg) => {
              const scriptUrl = reg.active?.scriptURL || reg.installing?.scriptURL || reg.waiting?.scriptURL || '';
              if (scriptUrl.endsWith('/sw.js') || scriptUrl.includes('3nbf4')) {
                reg.unregister().catch(() => {});
              }
            });
          })
          .catch(() => {});
      }
      return;
    }

    // 0. Start.io Web Video Ad SDK (strictly only for non-VIP visitors)
    const startIoId = (adSettings.startIoAppId || '209591447').trim();
    if (startIoId && adSettings.startIoEnabled !== false) {
      (window as any).startioAppId = startIoId;
      const st = document.createElement('script');
      st.id = 'startio-web-sdk-script';
      st.src = 'https://cdn.start.io/web/sdk.js';
      st.async = true;
      st.setAttribute('data-app-id', startIoId);
      document.head.appendChild(st);
    }

    // 1. Adsterra Global Script #1 (bellnewyork.org/14/...)
    const popScript = document.createElement('script');
    popScript.id = 'adsterra-popunder-script';
    popScript.setAttribute('data-cfasync', 'false');
    popScript.src = 'https://bellnewyork.org/14/66a43cca49fcd255cbba93b65686b5bf';
    popScript.async = true;
    document.head.appendChild(popScript);

    // 2. Adsterra Global Social Bar Script #2 (accountut.com/1/...)
    const socialScript = document.createElement('script');
    socialScript.id = 'adsterra-social-bar-script';
    socialScript.setAttribute('data-cfasync', 'false');
    socialScript.src = 'https://accountut.com/1/8a14d60d3e1fdab95c0e047f002675b7';
    socialScript.async = true;
    document.body.appendChild(socialScript);

    // 3. Monetag Main Tag Zone (default 12087963 via https://al5sm.com/tag.min.js)
    const monetagZone = (adSettings.monetagZoneId || '12087963').trim();
    if (monetagZone) {
      const existingTag = document.querySelector(
        `script[src*="al5sm.com/tag.min.js"][data-zone="${monetagZone}"]`
      );
      if (!existingTag) {
        const mScript = document.createElement('script');
        mScript.id = 'monetag-main-zone-script';
        mScript.dataset.zone = monetagZone;
        mScript.src = 'https://al5sm.com/tag.min.js';
        const targetRoot =
          [document.documentElement, document.body].filter(Boolean).pop() ||
          document.head;
        targetRoot.appendChild(mScript);
      }
    }

    // 4. Register Monetag Root Service Worker (/sw.js -> 3nbf4.com zone 12087953)
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js', { scope: '/' }).catch(() => {});
    }

    // 5. Optional Custom Head Ad Script
    if (adSettings.customHeadScript && adSettings.customHeadScript.trim().startsWith('https://')) {
      const customScript = document.createElement('script');
      customScript.id = 'brother-custom-ad-script';
      customScript.async = true;
      customScript.src = adSettings.customHeadScript.trim();
      document.head.appendChild(customScript);
    }

    return () => {
      scriptIds.forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.remove();
      });
    };
  }, [
    isAdminArea,
    shouldShowAds,
    isPremiumActive,
    adSettings.startIoAppId,
    adSettings.startIoEnabled,
    adSettings.monetagZoneId,
    adSettings.monetagInPagePushZoneId,
    adSettings.customHeadScript,
  ]);

  // Welcome Modal state (once per session)
  const [showWelcomeModal, setShowWelcomeModal] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem('brother_store_welcome_seen') !== 'true';
    } catch {
      return true;
    }
  });

  const handleDismissWelcome = () => {
    setShowWelcomeModal(false);
    try {
      sessionStorage.setItem('brother_store_welcome_seen', 'true');
    } catch {}
  };

  // Non-intrusive Periodic Featured Offer Toast (after dwell time)
  useEffect(() => {
    if (isAdminArea || !shouldShowAds || !adSettings.popupEnabled || isPremiumActive) {
      setShowOfferToast(false);
      return;
    }
    if (showWelcomeModal) return;

    const waitMs = Math.max(25, adSettings.popupIntervalSeconds || 45) * 1000;
    const timer = setTimeout(() => {
      try {
        if (sessionStorage.getItem('brother_store_offer_dismissed') !== 'true') {
          setShowOfferToast(true);
        }
      } catch {
        setShowOfferToast(true);
      }
    }, waitMs);

    return () => clearTimeout(timer);
  }, [
    isAdminArea,
    shouldShowAds,
    adSettings.popupEnabled,
    adSettings.popupIntervalSeconds,
    isPremiumActive,
    showWelcomeModal,
  ]);

  // Gaming Flyby Animations (skipped in lite mode)
  useEffect(() => {
    if (!gamingFxEnabled || performanceMode === 'lite') {
      setActiveFlybyIndex(null);
      return;
    }

    if (flybyTriggerCount > 0) {
      setActiveFlybyIndex((prev) =>
        prev === null ? 0 : (prev + 1) % GAMING_FLYBY_BANNERS.length
      );
      setFlybyKey((k) => k + 1);
    }
  }, [flybyTriggerCount, gamingFxEnabled, performanceMode]);

  useEffect(() => {
    if (!gamingFxEnabled || performanceMode === 'lite') return;

    const initialTimer = setTimeout(() => {
      setActiveFlybyIndex(0);
      setFlybyKey((k) => k + 1);
    }, 3500);

    const interval = setInterval(() => {
      setActiveFlybyIndex((prev) =>
        prev === null ? 0 : (prev + 1) % GAMING_FLYBY_BANNERS.length
      );
      setFlybyKey((k) => k + 1);
    }, 22000);

    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, [gamingFxEnabled, performanceMode]);

  const currentFlyby =
    activeFlybyIndex !== null
      ? GAMING_FLYBY_BANNERS[activeFlybyIndex % GAMING_FLYBY_BANNERS.length]
      : null;

  const targetAdLink =
    (adSettings as any).adsterraDirectLink?.trim() ||
    adSettings.monetagDirectLink?.trim() ||
    'https://ardance.org/4/f50429df5b3ae359492920281521fbf8';

  const isBlockedByAdBlocker =
    (adBlockDetected || simulateAdBlock) &&
    !dismissedAdBlock &&
    !isAdminArea &&
    shouldShowAds &&
    !isPremiumActive;

  const handleDismissAdBlock = () => {
    setDismissedAdBlock(true);
    if (simulateAdBlock) setSimulateAdBlock(false);
  };

  const handleFloatingShare = () => {
    navigator.clipboard?.writeText(window.location.href);
    setCopiedShare(true);
    setTimeout(() => setCopiedShare(false), 2000);
  };

  if (isAdminArea) {
    return null;
  }

  return (
    <>
      {/* Gentle Dwell Featured Offer Toast (Clean UI, no Sponsor network labels) */}
      {showOfferToast && !isBlockedByAdBlocker && (
        <aside
          role="complementary"
          className={`fixed bottom-4 left-4 z-40 max-w-xs w-[calc(100vw-2rem)] rounded-2xl border p-3.5 shadow-2xl space-y-2.5 ${
            isDark
              ? 'border-emerald-500/40 bg-[#101828] text-white'
              : 'border-slate-200 bg-white text-slate-900'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-500/40 text-emerald-500 flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] font-mono uppercase tracking-wider text-emerald-500 font-bold">
                  Advertisement
                </div>
                <h4 className="text-xs font-bold truncate font-display">
                  Brother Store Featured Offer
                </h4>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                setShowOfferToast(false);
                try {
                  sessionStorage.setItem('brother_store_offer_dismissed', 'true');
                } catch {}
              }}
              className="p-1 rounded-lg text-slate-400 hover:text-emerald-400 cursor-pointer"
              aria-label="Close Offer Notice"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <p className={`text-[11px] leading-relaxed line-clamp-2 ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
            {lang === 'bn'
              ? 'ফ্রি APK সার্ভিস চালু রাখতে বিজ্ঞাপন দেখুন অথবা VIP মেম্বার হয়ে অ্যাড-ফ্রি ডাউনলোড উপভোগ করুন।'
              : 'Support free APK mirrors or upgrade to VIP for an instant ad-free experience.'}
          </p>
          <div className="flex items-center gap-2">
            {targetAdLink ? (
              <a
                href={targetAdLink}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1"
              >
                <span>Open Offer</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setShowOfferToast(false);
                  setSupportModalOpen(true);
                }}
                className="flex-1 py-1.5 px-3 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs inline-flex items-center justify-center gap-1 cursor-pointer"
              >
                <span>{lang === 'bn' ? 'চ্যানেল ও সাপোর্ট' : 'Support Hub'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setShowOfferToast(false);
                setPremiumModalOpen(true);
              }}
              className="py-1.5 px-2.5 rounded-xl bg-amber-500/20 border border-amber-400/40 text-amber-400 font-bold text-xs inline-flex items-center gap-1 cursor-pointer"
            >
              <Crown className="w-3 h-3" />
              <span>VIP</span>
            </button>
          </div>
        </aside>
      )}

      {/* AUTOMATIC ENGLISH ADBLOCKER DETECTED POPUP MODAL */}
      {isBlockedByAdBlocker && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="adblock-modal-title"
          className="fixed inset-0 z-[9999] bg-black/80 flex items-center justify-center p-4 animate-smooth-enter"
        >
          <div
            className={`w-full max-w-md rounded-3xl border shadow-2xl p-6 space-y-4 relative ${
              isDark
                ? 'bg-[#0E1422] border-rose-500/50 text-white'
                : 'bg-white border-rose-300 text-slate-950'
            }`}
          >
            <button
              type="button"
              onClick={handleDismissAdBlock}
              aria-label="Close Ad Blocker Warning"
              className={`absolute top-4 right-4 p-1.5 rounded-lg cursor-pointer ${
                isDark
                  ? 'text-slate-400 hover:text-white hover:bg-white/10'
                  : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3.5">
              <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 text-rose-500 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-7 h-7" />
              </div>
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-rose-500 font-extrabold">
                  Action Required
                </div>
                <h3 id="adblock-modal-title" className="text-xl font-black font-display">
                  Ad Blocker Detected
                </h3>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-1">
              <p className="text-sm font-bold text-rose-500">
                Your Ad Blocker is turned ON — Please turn off Ad Blocker.
              </p>
              <p className={`text-xs leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                Brother Store keeps all verified Android APK &amp; XAPK downloads 100% free through safe ads. Please disable or pause your Ad Blocker for this site to continue smoothly.
              </p>
            </div>

            <ol className={`text-xs space-y-1.5 list-decimal pl-4 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
              <li>Click the Ad Blocker or Shield icon in your browser toolbar.</li>
              <li>Choose <strong>Pause on this site</strong> or <strong>Turn Off Ad Blocker</strong>.</li>
              <li>Click the <strong>I Turned Off Ad Blocker</strong> button below to verify.</li>
            </ol>

            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                disabled={checkingAdBlock}
                onClick={async () => {
                  if (simulateAdBlock) setSimulateAdBlock(false);
                  const stillBlocked = await runAdBlockDetection();
                  if (!stillBlocked) {
                    setDismissedAdBlock(true);
                  }
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs inline-flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all active:scale-95"
              >
                <RefreshCw className={`w-4 h-4 ${checkingAdBlock ? 'animate-spin' : ''}`} />
                <span>{checkingAdBlock ? 'Checking...' : 'I Turned Off Ad Blocker'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleDismissAdBlock();
                  setPremiumModalOpen(true);
                }}
                className="py-2.5 px-4 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-400 font-bold text-xs inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Crown className="w-4 h-4" />
                <span>Go Ad-Free VIP</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightweight Top Flyby Banner (Zero heavy blur orbs) */}
      {gamingFxEnabled && performanceMode !== 'lite' && currentFlyby && (
        <div
          key={flybyKey}
          aria-hidden="true"
          className="fixed top-16 left-0 right-0 flex justify-center pointer-events-none px-4 z-30"
        >
          <div
            className={`animate-gaming-flyby px-5 py-2 rounded-2xl bg-gradient-to-r ${currentFlyby.color} text-white shadow-xl border border-white/25 flex items-center gap-3`}
          >
            <div className="w-7 h-7 rounded-lg bg-black/30 flex items-center justify-center shrink-0">
              <currentFlyby.icon className="w-4 h-4 text-amber-300" />
            </div>
            <div className="text-left">
              <div className="text-xs font-extrabold tracking-wider font-display uppercase">
                {currentFlyby.title}
              </div>
              <div className="text-[11px] text-white/90 font-mono">
                {currentFlyby.subtitle}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Action Buttons (Bottom-Right Bell & Share) */}
      <div className="fixed right-4 bottom-16 md:bottom-6 z-30 flex flex-col items-center gap-3">
        <button
          type="button"
          onClick={() => triggerGamingFlyby()}
          title="Notifications & Gaming Boost"
          aria-label="Trigger notification banner"
          className="w-11 h-11 rounded-full bg-[#F5B82E] hover:bg-[#e5a920] text-slate-950 shadow-lg flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
        >
          <Bell className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={handleFloatingShare}
          title="Share Brother Store"
          aria-label="Share page link"
          className="w-11 h-11 rounded-full bg-[#FF6448] hover:bg-[#ec5337] text-white shadow-lg flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
        >
          {copiedShare ? <Check className="w-5 h-5" /> : <Share2 className="w-5 h-5" />}
        </button>
      </div>

      {/* Welcome to Brother Store Entry Modal */}
      {showWelcomeModal && !isAdminArea && !isBlockedByAdBlocker && (
        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 animate-smooth-enter overflow-y-auto"
          onClick={handleDismissWelcome}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg rounded-3xl border shadow-2xl overflow-hidden my-auto ${
              isDark
                ? 'bg-[#0E1524] border-emerald-500/40 text-slate-100 shadow-emerald-950/40'
                : 'bg-white border-slate-200 text-slate-900 shadow-xl'
            }`}
          >
            {/* Modal Header */}
            <div className="relative px-6 pt-5 pb-4 border-b border-emerald-500/20 bg-gradient-to-r from-emerald-500/15 via-cyan-500/10 to-transparent flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src={CHANNEL_AVATAR_SRC}
                  alt="Brother Running Group"
                  className="w-11 h-11 rounded-full object-cover border-2 border-emerald-400 shadow-md shrink-0"
                />
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-500 font-extrabold flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    <span>Official Android App Hub</span>
                  </div>
                  <h3 className="text-lg font-bold font-brand-casual">
                    {lang === 'bn' ? 'ব্রাদার স্টোরে স্বাগতম!' : 'Welcome to Brother Store'}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={handleDismissWelcome}
                className="p-2 rounded-xl text-slate-400 hover:text-emerald-400 transition-colors cursor-pointer"
                aria-label="Close Welcome Modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 sm:p-6 space-y-4">
              <div className="space-y-1.5">
                <p className="text-sm font-semibold leading-relaxed">
                  {lang === 'bn'
                    ? 'এখানে আপনি সম্পূর্ণ ফ্রিতে এবং নিরাপদে সব ধরণের অ্যান্ড্রয়েড APK অ্যাপস ও গেমস হাই-স্পিডে ডাউনলোড করতে পারবেন।'
                    : 'Download verified, high-speed Android APKs, XAPKs, and mobile games safely and for free.'}
                </p>
                <p className="text-xs text-slate-400">
                  {lang === 'bn'
                    ? 'কোনো ভাইরাস নেই — প্রতিটি ফাইল SHA-256 দ্বারা পরীক্ষিত।'
                    : 'Zero malware — every package is SHA-256 verified.'}
                </p>
              </div>

              {/* Official Social Channels & Admin Card */}
              <div className="p-4 rounded-2xl border border-rose-500/30 bg-rose-500/10 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <HeartHandshake className="w-4 h-4 text-rose-500 shrink-0" />
                    <span className="text-xs font-extrabold text-rose-500 uppercase tracking-wide">
                      অফিসিয়াল চ্যানেল ও অ্যাডমিন কন্টাক্ট
                    </span>
                  </div>
                  <div className="flex items-center -space-x-1.5">
                    <img
                      src={ADMIN_AVATAR_SRC}
                      alt="black.gamer111"
                      className="w-6 h-6 rounded-full object-cover border border-amber-400"
                    />
                    <img
                      src={CHANNEL_AVATAR_SRC}
                      alt="Brother Running Group"
                      className="w-6 h-6 rounded-full object-cover border border-emerald-400"
                    />
                  </div>
                </div>

                {/* Key Real Social Links */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <a
                    href="https://youtube.com/@black.gmr111?si=uAN7E_RgdOQPVczn"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-400 text-xs font-bold flex items-center justify-between gap-2 transition-all"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <PlatformIcon platform="youtube" className="w-4 h-4 text-red-500" />
                      <span>YouTube</span>
                    </span>
                    <RoleBracketBadge role="admin" labelBn="অ্যাডমিন" compact />
                  </a>

                  <a
                    href="https://t.me/brother59787"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-400 text-xs font-bold flex items-center justify-between gap-2 transition-all"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <PlatformIcon platform="telegram" className="w-4 h-4 text-sky-500" />
                      <span>Telegram</span>
                    </span>
                    <RoleBracketBadge role="channel" labelBn="চ্যানেল" compact />
                  </a>

                  <a
                    href="https://www.facebook.com/brother59787"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-400 text-xs font-bold flex items-center justify-between gap-2 transition-all"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <PlatformIcon platform="facebook" className="w-4 h-4 text-blue-500" />
                      <span>Facebook</span>
                    </span>
                    <RoleBracketBadge role="channel" labelBn="পেইজ" compact />
                  </a>

                  <a
                    href="https://wa.me/8801320492275"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-2 rounded-xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-500 text-xs font-bold flex items-center justify-between gap-2 transition-all"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <PlatformIcon platform="whatsapp" className="w-4 h-4 text-emerald-500" />
                      <span>WhatsApp</span>
                    </span>
                    <RoleBracketBadge role="admin" labelBn="অ্যাডমিন" compact />
                  </a>
                </div>

                <div className="pt-1 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => {
                      handleDismissWelcome();
                      setSupportModalOpen(true);
                    }}
                    className="text-xs font-bold text-rose-500 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <span>
                      {lang === 'bn'
                        ? 'সব ১৬টি সোশ্যাল লিংক ও সরাসরি অ্যাডমিন মেসেজ →'
                        : 'View All 16 Social Links & Direct Admin Support →'}
                    </span>
                  </button>
                </div>
              </div>

              <button
                type="button"
                onClick={handleDismissWelcome}
                className="w-full py-3 px-5 rounded-2xl brand-gradient-bg text-slate-950 font-black text-sm tracking-wide shadow-lg shadow-emerald-500/20 hover:opacity-95 active:scale-[0.98] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Sparkles className="w-4 h-4 text-slate-950" />
                <span>
                  {lang === 'bn' ? 'অ্যাপস ও গেমস এক্সপ্লোর করুন' : 'Explore Verified Apps & Games'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
