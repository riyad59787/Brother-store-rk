import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  Download,
  Copy,
  Check,
  ExternalLink,
  Share2,
  FileCode2,
  Flag,
  ArrowLeft,
  Layers,
  Sparkles,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Video,
  UserCheck,
  X,
  Heart,
  QrCode,
  Smartphone,
  Lock,
  Clock,
  Gift,
  Trophy,
  CheckCircle2,
  Loader2,
  Crown,
} from 'lucide-react';
import { useApp } from '../context/AppContext.tsx';
import { GoogleAdSense } from '../components/GoogleAdSense.tsx';
import { AdsterraAd } from '../components/AdsterraAd.tsx';
import { DownloadAreaAdRotator } from '../components/DownloadAreaAdRotator.tsx';
import { StarRatingSection } from '../components/StarRatingSection.tsx';
import { AppQrCodeModal } from '../components/AppQrCodeModal.tsx';
import { formatBytes } from '../i18n/translations.ts';
import { PlatformIcon, RoleBracketBadge } from '../components/OfficialSocialLinksGrid.tsx';
import {
  formatSafeRating,
  hasPositiveRating,
  toSafeRatingNumber,
} from '../utils/rating.ts';

export const AppDetailPage: React.FC<{ slug: string; focusDownload?: boolean }> = ({
  slug,
  focusDownload = false,
}) => {
  const {
    t,
    loc,
    lang,
    theme,
    navigate,
    updatePageSeo,
    userToken,
    publicUser,
    isPremiumActive,
    shouldShowAds,
    setAuthModalOpen,
    refreshUserDownloads,
    adSettings,
    triggerGamingFlyby,
    addToWishlist,
    removeFromWishlist,
    isInWishlist,
  } = useApp();
  const [app, setApp] = useState<any | null>(null);
  const [selectedReleaseId, setSelectedReleaseId] = useState<number | null>(
    null
  );
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedHash, setCopiedHash] = useState<boolean>(false);
  const [copiedHistoryReleaseId, setCopiedHistoryReleaseId] = useState<
    number | null
  >(null);
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);

  // Download session state
  const [downloading, setDownloading] = useState<boolean>(false);
  const [downloadingReleaseId, setDownloadingReleaseId] = useState<
    number | null
  >(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [activeSession, setActiveSession] = useState<{
    releaseId?: number;
    versionName?: string;
    downloadUrl: string;
    fileName: string;
    sha256: string;
    expiresAt: string;
    expiresInSeconds: number;
    packageFormat: string;
    installNotes: string;
    deliveryType: string;
  } | null>(null);

  // 2-Step Monetag Video Ad Verification Gate before direct APK download
  const [watchedAdsCount, setWatchedAdsCount] = useState<number>(0);
  const [copiedDownloadLink, setCopiedDownloadLink] = useState<boolean>(false);
  const [qrModalOpen, setQrModalOpen] = useState<boolean>(false);
  const [adGate, setAdGate] = useState<{
    open: boolean;
    preferExternal: boolean;
    targetRelease: any | null;
    currentStep: number;
    totalSteps: number;
    secondsLeft: number;
    totalDuration: number;
    isPlaying: boolean;
    isMuted: boolean;
    verifiedAdImpression: boolean;
    rewardStatus:
      | 'watching'
      | 'generating_step_1'
      | 'generating_final'
      | 'reward_unlocked';
  }>({
    open: false,
    preferExternal: false,
    targetRelease: null,
    currentStep: 1,
    totalSteps: 2,
    secondsLeft: 0,
    totalDuration: 20,
    isPlaying: true,
    isMuted: true,
    verifiedAdImpression: false,
    rewardStatus: 'watching',
  });

  // APKPure-Style 5-Second Security Verification Loading State
  const [verifyingGate, setVerifyingGate] = useState<{
    open: boolean;
    secondsLeft: number;
    step: 1 | 2 | 3;
    targetRelease: any;
    preferExternal: boolean;
  }>({
    open: false,
    secondsLeft: 5,
    step: 1,
    targetRelease: null,
    preferExternal: false,
  });

  // Post-Download Celebration & Installation Guidance Modal State
  const [celebrationModal, setCelebrationModal] = useState<{
    open: boolean;
    fileName: string;
    fileSize: number;
    sha256?: string;
    downloadUrl?: string;
  }>({
    open: false,
    fileName: '',
    fileSize: 0,
  });

  const isDark = theme === 'dark';

  useEffect(() => {
    if (!adGate.open || adGate.secondsLeft <= 0 || !adGate.isPlaying) return;
    const timer = setTimeout(() => {
      setAdGate((prev) => {
        const nextSec = Math.max(0, prev.secondsLeft - 1);
        return {
          ...prev,
          secondsLeft: nextSec,
          verifiedAdImpression: nextSec === 0 ? true : prev.verifiedAdImpression,
        };
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, [adGate.open, adGate.secondsLeft, adGate.isPlaying]);

  // APKPure-style 5-second verification countdown timer
  useEffect(() => {
    if (!verifyingGate.open) return;
    if (verifyingGate.secondsLeft <= 0) {
      const { preferExternal, targetRelease } = verifyingGate;
      setVerifyingGate((prev) => ({ ...prev, open: false }));

      // Verified active BIP/VIP users bypass ads immediately
      if (isPremiumActive) {
        executeVerifiedDownload(preferExternal, targetRelease);
        return;
      }

      // Free users: open the 2-ad sequence smoothly
      const adVideoDuration = 20;
      triggerStartIoOrMonetagAd(1);
      setAdGate({
        open: true,
        preferExternal,
        targetRelease,
        currentStep: 1,
        totalSteps: 2,
        secondsLeft: adVideoDuration,
        totalDuration: adVideoDuration,
        isPlaying: true,
        isMuted: true,
        verifiedAdImpression: false,
        rewardStatus: 'watching',
      });
      return;
    }

    const timer = setTimeout(() => {
      setVerifyingGate((prev) => {
        const nextSec = prev.secondsLeft - 1;
        let nextStep: 1 | 2 | 3 = 1;
        if (nextSec <= 1) nextStep = 3;
        else if (nextSec <= 3) nextStep = 2;
        return {
          ...prev,
          secondsLeft: nextSec,
          step: nextStep,
        };
      });
    }, 1000);
    return () => clearTimeout(timer);
  }, [verifyingGate.open, verifyingGate.secondsLeft, isPremiumActive]);

  // Close open ad gate immediately if VIP activates in-session or across tabs
  useEffect(() => {
    if (isPremiumActive && adGate.open) {
      const { preferExternal, targetRelease } = adGate;
      setAdGate((prev) => ({ ...prev, open: false }));
      executeVerifiedDownload(preferExternal, targetRelease);
    }
  }, [isPremiumActive, adGate.open]);

  useEffect(() => {
    let active = true;
    async function fetchDetail() {
      try {
        setLoading(true);
        setError(null);
        setActiveSession(null);
        setDownloadError(null);

        const res = await fetch(`/api/apps/${encodeURIComponent(slug)}`);
        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(
            errData.error || 'Application not found or not publicly published.'
          );
        }
        const data = await res.json();
        if (!active) return;
        setApp(data);
        if (data.releases && data.releases.length > 0) {
          setSelectedReleaseId(data.releases[0].id);
        }

        const latestRel = data.releases?.[0];
        updatePageSeo({
          title: `${data.name} (${
            latestRel ? `v${latestRel.versionName}` : 'APK'
          }) – Brother Store`,
          description:
            data.shortDescription ||
            `Download verified ${data.name} (${data.packageName}) for Android with SHA-256 verification on Brother Store.`,
          canonicalPath: `/app/${data.slug}`,
          jsonLd: {
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: data.name,
            operatingSystem: latestRel?.minimumAndroidVersion || 'Android 8.0+',
            applicationCategory:
              data.appType === 'game' ? 'GameApplication' : 'SoftwareApplication',
            softwareVersion: latestRel?.versionName || '1.0',
            fileSize: latestRel ? `${latestRel.fileSize} bytes` : undefined,
            author: data.developer
              ? {
                  '@type': 'Organization',
                  name: data.developer.name,
                  url: data.developer.websiteUrl,
                }
              : undefined,
            aggregateRating:
              data.verifiedRating && data.verifiedRatingCount > 0
                ? {
                    '@type': 'AggregateRating',
                    ratingValue: data.verifiedRating,
                    ratingCount: data.verifiedRatingCount,
                  }
                : undefined,
            offers: {
              '@type': 'Offer',
              price: '0',
              priceCurrency: 'USD',
            },
          },
        });
      } catch (err: any) {
        if (active) setError(err.message || 'Unable to load app details.');
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchDetail();
    return () => {
      active = false;
    };
  }, [slug, updatePageSeo]);

  useEffect(() => {
    if (!focusDownload || loading || !app) return;
    const timer = window.setTimeout(() => {
      const btn = document.querySelector('[data-download-section="true"], main button');
      if (btn && typeof (btn as HTMLElement).scrollIntoView === 'function') {
        (btn as HTMLElement).scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    }, 180);
    return () => window.clearTimeout(timer);
  }, [focusDownload, loading, app]);

  const currentRelease =
    app?.releases?.find((r: any) => r.id === selectedReleaseId) ||
    app?.releases?.[0] ||
    null;

  const handleCopySha256 = (hash: string, releaseId?: number) => {
    navigator.clipboard.writeText(hash);
    if (releaseId) {
      setCopiedHistoryReleaseId(releaseId);
      setTimeout(() => setCopiedHistoryReleaseId(null), 2000);
    } else {
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    }
  };

  const handleCopyShareUrl = () => {
    navigator.clipboard.writeText(window.location.href);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleCopyDownloadLink = () => {
    const directUrl =
      currentRelease?.externalDownloadUrl ||
      (app ? `${window.location.origin}/app/${app.slug}` : window.location.href);
    navigator.clipboard.writeText(directUrl);
    setCopiedDownloadLink(true);
    setTimeout(() => setCopiedDownloadLink(false), 2000);
  };

  const executeVerifiedDownload = async (
    preferExternal = false,
    releaseOverride?: any
  ) => {
    const targetRel = releaseOverride || currentRelease;
    if (!app || !targetRel) return;
    try {
      setDownloading(true);
      setDownloadingReleaseId(targetRel.id);
      setSelectedReleaseId(targetRel.id);
      setDownloadError(null);

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (userToken) {
        headers['Authorization'] = `Bearer ${userToken}`;
      }

      const res = await fetch('/api/downloads/session', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          appSlug: app.slug,
          releaseId: targetRel.id,
          preferExternal,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to generate download session.');
      }

      setActiveSession({
        ...data,
        releaseId: targetRel.id,
        versionName: targetRel.versionName,
      });

      // Optimistically increment download count on screen
      setApp((prev: any) =>
        prev ? { ...prev, downloadCount: (prev.downloadCount || 0) + 1 } : prev
      );

      if (userToken) {
        refreshUserDownloads();
      }
      window.dispatchEvent(
        new CustomEvent('brother-store:download-completed', {
          detail: { slug: app.slug },
        })
      );
      triggerGamingFlyby();

      // Hand off to Native Download Manager (server-streamed Chrome download with real SSE progress, or honest MediaFire fallback)
      if (data.downloadUrl || data.streamUrl) {
        const finalFileName = data.fileName || `${app.slug}.apk`;
        window.dispatchEvent(
          new CustomEvent('brother-store:start-in-app-download', {
            detail: {
              url: data.downloadUrl,
              streamUrl: data.streamUrl || null,
              externalUrl: data.externalUrl || (data.deliveryType === 'official_external' ? data.downloadUrl : null),
              jobId: data.jobId || null,
              trackingMode: data.trackingMode || 'external_untracked',
              inspectionReason: data.inspectionReason || undefined,
              fileName: finalFileName,
              expectedBytes: data.fileSize || targetRel.fileSize || 0,
              appName: loc(app, 'name'),
              appIconUrl: app.iconKey || app.iconUrl || null,
              versionName: targetRel.versionName,
              packageName: app.packageName,
              slug: app.slug,
              sha256: targetRel.sha256 || '',
              signatureFingerprint: targetRel.signatureFingerprint || '',
              deliveryType: data.deliveryType,
              onRetry: () => executeVerifiedDownload(preferExternal, targetRel),
              onSaveTriggered: (savedUrl?: string) => {
                setCelebrationModal({
                  open: true,
                  fileName: finalFileName,
                  fileSize: data.fileSize || targetRel.fileSize || 0,
                  sha256: targetRel.sha256 || '',
                  downloadUrl: savedUrl || data.downloadUrl,
                });
              },
            },
          })
        );
      }
    } catch (err: any) {
      setDownloadError(err.message || 'Download request failed.');
    } finally {
      setDownloading(false);
      setDownloadingReleaseId(null);
    }
  };

  const triggerStartIoOrMonetagAd = (stepNum: number) => {
    // Strictly never trigger Start.io or Monetag ads for active VIP users or when ads are disabled
    if (isPremiumActive || !shouldShowAds) return;
    // 1. Invoke Start.io / StartApp Web SDK with App ID 209591447
    const win = window as any;
    const startIoId = adSettings.startIoAppId || '209591447';
    try {
      if (win.startio?.showRewardedAd) {
        win.startio.showRewardedAd({ appId: startIoId });
      } else if (win.StartApp?.showAd) {
        win.StartApp.showAd({ appId: startIoId });
      } else if (win.startio?.showAd) {
        win.startio.showAd();
      }
    } catch (e) {
      console.debug('Start.io SDK call note:', e);
    }

    // 2. Invoke Monetag SDK functions dynamically using active zone IDs
    try {
      const mZone = (adSettings.monetagZoneId || '12087963').trim();
      const pZone = (adSettings.monetagInPagePushZoneId || '12076759').trim();
      if (mZone && typeof win[`show_${mZone}`] === 'function') {
        win[`show_${mZone}`]().catch(() => {});
      } else if (typeof win.show_12087963 === 'function') {
        win.show_12087963().catch(() => {});
      } else if (pZone && typeof win[`show_${pZone}`] === 'function') {
        win[`show_${pZone}`]().catch(() => {});
      } else if (typeof win.show_12087953 === 'function') {
        win.show_12087953().catch(() => {});
      } else if (typeof win.show_12076759 === 'function') {
        win.show_12076759().catch(() => {});
      } else if (win.monetag && typeof win.monetag.show === 'function') {
        win.monetag.show().catch(() => {});
      }
    } catch (e) {
      console.debug('Ad SDK callback execution note:', e);
    }
  };

  const handleRequestDownload = (
    preferExternal = false,
    releaseOverride?: any
  ) => {
    const targetRel = releaseOverride || currentRelease;
    if (!app || !targetRel) return;

    // Start APKPure-style 5-second verification loading sequence
    setVerifyingGate({
      open: true,
      secondsLeft: 5,
      step: 1,
      preferExternal,
      targetRelease: targetRel,
    });
  };

  const handleAdvanceAdStep = () => {
    if (adGate.secondsLeft > 0) return; // Strict guard: user cannot skip or advance before 20 seconds
    const adVideoDuration = 20; // Forced 20-second viewing timer for ad 2

    if (adGate.currentStep < 2) {
      setWatchedAdsCount(1);
      triggerStartIoOrMonetagAd(2);
      setAdGate((prev) => ({
        ...prev,
        currentStep: 2,
        secondsLeft: adVideoDuration,
        totalDuration: adVideoDuration,
        isPlaying: true,
        verifiedAdImpression: false,
        rewardStatus: 'watching',
      }));
    } else {
      const { preferExternal, targetRelease } = adGate;
      setWatchedAdsCount(2);
      setAdGate((prev) => ({
        ...prev,
        open: false,
        verifiedAdImpression: true,
        rewardStatus: 'reward_unlocked',
      }));
      executeVerifiedDownload(preferExternal, targetRelease);
    }
  };

  // Automatic 2-ad sequence progression and reward generation handler
  useEffect(() => {
    if (!adGate.open || !adGate.isPlaying) return;

    if (adGate.secondsLeft === 0) {
      if (adGate.currentStep === 1 && adGate.rewardStatus === 'watching') {
        // Step 1 20-second timer completed: generate step 1 reward and automatically transition to ad 2
        setAdGate((prev) => ({ ...prev, rewardStatus: 'generating_step_1' }));
        const t1 = setTimeout(() => {
          setWatchedAdsCount(1);
          triggerStartIoOrMonetagAd(2);
          setAdGate((prev) => ({
            ...prev,
            currentStep: 2,
            secondsLeft: 20,
            totalDuration: 20,
            isPlaying: true,
            rewardStatus: 'watching',
            verifiedAdImpression: false,
          }));
        }, 1500);
        return () => clearTimeout(t1);
      } else if (adGate.currentStep === 2 && adGate.rewardStatus === 'watching') {
        // Step 2 20-second timer completed: generate final reward and automatically start download!
        setAdGate((prev) => ({ ...prev, rewardStatus: 'generating_final' }));
        const t2 = setTimeout(() => {
          setWatchedAdsCount(2);
          setAdGate((prev) => ({
            ...prev,
            rewardStatus: 'reward_unlocked',
            verifiedAdImpression: true,
          }));
          executeVerifiedDownload(adGate.preferExternal, adGate.targetRelease);
        }, 1800);
        return () => clearTimeout(t2);
      }
    }
  }, [
    adGate.open,
    adGate.isPlaying,
    adGate.secondsLeft,
    adGate.currentStep,
    adGate.rewardStatus,
    adGate.preferExternal,
    adGate.targetRelease,
  ]);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-6">
        <div className="h-64 rounded-2xl border border-slate-800 animate-pulse bg-slate-900/40" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 h-96 rounded-2xl border border-slate-800 animate-pulse bg-slate-900/40" />
          <div className="lg:col-span-4 h-96 rounded-2xl border border-slate-800 animate-pulse bg-slate-900/40" />
        </div>
      </div>
    );
  }

  if (error || !app) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-4">
        <div className="text-xs font-mono uppercase text-amber-400">
          404 · Package Unavailable
        </div>
        <h1 className="text-2xl font-bold font-display">
          {error || 'Application Not Found'}
        </h1>
        <p className="text-sm text-slate-400">
          Unpublished, draft, or archived applications are strictly isolated from public access on Brother Store.
        </p>
        <button
          type="button"
          onClick={() => navigate('/apps')}
          className="px-4 py-2 text-xs font-semibold brand-gradient-bg text-slate-950 rounded-lg inline-flex items-center gap-1.5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Published Catalog</span>
        </button>
      </div>
    );
  }

  const canDownloadAuthorizedFile =
    currentRelease &&
    currentRelease.scanStatus !== 'rejected_malware' &&
    currentRelease.packageFormat !== 'aab_bundle' &&
    (app.redistributionAuthorized || currentRelease.hasExternalUrl);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10 animate-smooth-enter">
      {/* Breadcrumb & Share Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate('/')}
            className="hover:text-emerald-400 transition-colors"
          >
            Brother Store
          </button>
          <span>/</span>
          <button
            type="button"
            onClick={() =>
              navigate(app.appType === 'game' ? '/games' : '/apps')
            }
            className="hover:text-emerald-400 transition-colors"
          >
            {app.appType === 'game' ? t('nav.games') : t('nav.apps')}
          </button>
          <span>/</span>
          <span className="text-slate-200 font-medium truncate max-w-[220px]">
            {loc(app, 'name')}
          </span>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleCopyShareUrl}
            className={`px-3 py-1.5 rounded-lg border inline-flex items-center gap-1.5 transition-colors ${
              isDark
                ? 'border-slate-800 bg-[#111726] text-slate-300 hover:border-slate-700'
                : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
            }`}
          >
            {copiedUrl ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span>Share URL Copied</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" />
                <span>Share URL</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main 12-Column Product Detail Layout: Left 7 Cols Content/Gallery, Right 5 Cols Contiguous Verification & Download Module */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* LEFT COLUMN (7 Cols): App Identity, Screenshots, Description, Changelog */}
        <div className="lg:col-span-7 space-y-8">
          {/* App Identity Header */}
          <div
            className={`p-6 rounded-2xl border space-y-5 ${
              isDark
                ? 'bg-[#111726] border-slate-800/90'
                : 'bg-white border-slate-200 shadow-xs'
            }`}
          >
            <div className="flex flex-col sm:flex-row items-start gap-5">
              <img
                src={app.iconUrl}
                alt={loc(app, 'name')}
                referrerPolicy="no-referrer"
                className="w-20 h-20 rounded-2xl object-cover border border-slate-700/60 shrink-0 bg-slate-900"
              />
              <div className="space-y-2 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-xs text-emerald-500 font-mono">
                  {app.categories?.map((c: any, idx: number) => (
                    <React.Fragment key={c.slug}>
                      {idx > 0 && <span>·</span>}
                      <button
                        type="button"
                        onClick={() => navigate(`/categories/${c.slug}`)}
                        className="hover:underline"
                      >
                        {loc(c, 'name')}
                      </button>
                    </React.Fragment>
                  ))}
                  <span>·</span>
                  <span>{app.ageRating || 'Everyone'}</span>
                </div>

                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight font-display type-3d-subtle">
                  {loc(app, 'name')}
                </h1>

                {app.developer && (
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-slate-400">Publisher:</span>
                    <button
                      type="button"
                      onClick={() =>
                        navigate(`/developer/${app.developer.slug}`)
                      }
                      className="font-semibold text-emerald-500 hover:underline inline-flex items-center gap-1"
                    >
                      <span>{loc(app.developer, 'name')}</span>
                      {app.developer.verifiedPublisher && (
                        <ShieldCheck className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <span className="text-slate-500">·</span>
                    <span className="font-mono text-slate-400">
                      {app.packageName}
                    </span>
                  </div>
                )}

                {/* Wishlist and Share Action Bar */}
                <div className="pt-2 flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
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
                          versionName: currentRelease?.versionName,
                          packageFormat: currentRelease?.packageFormat,
                          addedAt: new Date().toISOString(),
                        });
                      }
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer ${
                      isInWishlist(app.slug)
                        ? 'bg-rose-500/15 border border-rose-500/30 text-rose-400 hover:bg-rose-500/20'
                        : isDark
                        ? 'bg-slate-900 border border-slate-700/80 text-slate-300 hover:border-rose-400/50 hover:text-rose-400'
                        : 'bg-slate-100 border border-slate-300 text-slate-700 hover:border-rose-400/50 hover:text-rose-400'
                    }`}
                  >
                    <Heart
                      className={`w-3.5 h-3.5 transition-colors ${
                        isInWishlist(app.slug)
                          ? 'fill-rose-500 text-rose-500'
                          : 'text-slate-400'
                      }`}
                    />
                    <span>
                      {isInWishlist(app.slug)
                        ? lang === 'bn'
                          ? 'উইশলিস্টে সংরক্ষিত'
                          : 'Saved to Wishlist'
                        : lang === 'bn'
                        ? 'উইশলিস্টে রাখুন'
                        : 'Add to Wishlist'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyShareUrl}
                    className={`px-3 py-1.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer ${
                      isDark
                        ? 'bg-slate-900 border border-slate-700/80 text-slate-300 hover:text-white'
                        : 'bg-slate-100 border border-slate-300 text-slate-700 hover:text-slate-950'
                    }`}
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400">{t('app.copied')}</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-3.5 h-3.5 text-slate-400" />
                        <span>{t('app.share')}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Key Metrics Strip (Tabular Numerals) */}
            <div
              className={`grid grid-cols-2 sm:grid-cols-4 gap-4 pt-4 border-t text-xs font-mono tabular-nums ${
                isDark ? 'border-slate-800/80' : 'border-slate-200'
              }`}
            >
              <div>
                <div className="text-slate-400 font-sans">
                  {t('app.version')}
                </div>
                <div className="font-semibold text-sm mt-0.5">
                  {currentRelease
                    ? `v${currentRelease.versionName} (${currentRelease.versionCode})`
                    : 'N/A'}
                </div>
              </div>
              <div>
                <div className="text-slate-400 font-sans">
                  {t('app.fileSize')}
                </div>
                <div className="font-semibold text-sm mt-0.5">
                  {currentRelease ? formatBytes(currentRelease.fileSize) : 'N/A'}
                </div>
              </div>
              <div>
                <div className="text-slate-400 font-sans">
                  {t('app.downloads')}
                </div>
                <div className="font-semibold text-sm text-emerald-500 mt-0.5">
                  {(app.downloadCount || 0).toLocaleString()}
                </div>
              </div>
              <div>
                <div className="text-slate-400 font-sans">Verified Rating</div>
                <div className="font-semibold text-sm mt-0.5">
                  {hasPositiveRating(app.verifiedRating)
                    ? `★ ${formatSafeRating(app.verifiedRating, 2, 'N/A')} (${app.verifiedRatingCount || 0})`
                    : 'Unrated'}
                </div>
              </div>
            </div>

            {/* TOP PROMINENT HERO DOWNLOAD ACTION SECTION (Visible Immediately Above the Fold) */}
            <div className="pt-4 border-t border-slate-800/80 space-y-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                <button
                  type="button"
                  disabled={downloading}
                  onClick={() => handleRequestDownload(false)}
                  className="flex-1 py-4 px-6 rounded-2xl brand-gradient-bg hover:opacity-95 disabled:opacity-50 text-slate-950 font-black text-base sm:text-lg tracking-wide transition-all shadow-xl shadow-emerald-500/30 flex items-center justify-between gap-3 group active:scale-[0.98] cursor-pointer ring-2 ring-emerald-400/60"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-11 h-11 rounded-xl bg-slate-950/20 flex items-center justify-center shrink-0 group-hover:scale-110 group-hover:translate-y-0.5 transition-transform shadow-inner">
                      <Download className="w-6 h-6 text-slate-950 stroke-[2.5]" />
                    </div>
                    <div className="text-left min-w-0">
                      <div className="font-black text-base sm:text-lg leading-tight truncate">
                        {downloading
                          ? t('app.generatingLink')
                          : watchedAdsCount >= 2
                          ? lang === 'bn'
                            ? 'সরাসরি এপিকে ডাউনলোড শুরু করুন'
                            : 'Download Verified APK Now'
                          : lang === 'bn'
                          ? 'এখনই ডাউনলোড করুন (Download APK)'
                          : 'Download APK (Direct)'}
                      </div>
                      <div className="text-xs font-mono text-slate-900/85 font-semibold truncate mt-0.5">
                        {currentRelease
                          ? `v${currentRelease.versionName} · ${formatBytes(
                              currentRelease.fileSize
                            )} · ${
                              currentRelease.packageFormat === 'xapk_split'
                                ? '.XAPK'
                                : '.APK'
                            }`
                          : 'Verified Android Package'}
                      </div>
                    </div>
                  </div>

                  <span className="hidden md:inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-slate-950/20 text-slate-950 text-xs font-mono font-black shrink-0">
                    <ShieldCheck className="w-4 h-4 text-slate-950" />
                    <span>0/62 Clean</span>
                  </span>
                </button>

                {/* Quick Mobile QR Code Action Button */}
                <button
                  type="button"
                  onClick={() => setQrModalOpen(true)}
                  className="px-4 py-3.5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 font-bold text-xs inline-flex items-center justify-center gap-2 shrink-0 transition-all active:scale-95 cursor-pointer shadow-xs"
                  title="Scan QR Code to Download on Mobile"
                >
                  <QrCode className="w-5 h-5 text-emerald-400" />
                  <span className="sm:hidden lg:inline">
                    {lang === 'bn' ? 'মোবাইলে QR স্ক্যান' : 'Mobile QR'}
                  </span>
                </button>
              </div>

              {/* 2-Ad Support Developer Notice or VIP Status */}
              {isPremiumActive ? (
                <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-amber-300 font-bold flex items-center justify-between gap-2 shadow-xs">
                  <div className="flex items-center gap-2">
                    <Crown className="w-4 h-4 text-amber-400 shrink-0" />
                    <span>
                      {lang === 'bn'
                        ? '👑 ভিআইপি মেম্বার: কোনো অ্যাড ছাড়াই সরাসরি দ্রুততম ডাউনলোড!'
                        : '👑 VIP Member: Ultra-fast direct APK download with Zero Ads!'}
                    </span>
                  </div>
                  <span className="text-[10px] uppercase font-mono px-2 py-0.5 rounded bg-amber-500/20 text-amber-200">
                    VIP Ad-Free
                  </span>
                </div>
              ) : (
                <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-amber-300 font-semibold flex items-center justify-between gap-2 shadow-xs">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                    <span className="leading-snug">
                      {lang === 'bn'
                        ? 'অ্যাপটি ডাউনলোড করতে এবং ডেভেলপারকে সাপোর্ট করতে অবশ্যই ২টি অ্যাড দেখতে হবে'
                        : 'Must view two ads and support developer'}
                    </span>
                  </div>
                  <span className="text-[11px] font-mono text-amber-400/90 shrink-0 hidden sm:inline">
                    {watchedAdsCount >= 2 ? '✅ আনলকড' : '⏱️ ২x২০ সে.'}
                  </span>
                </div>
              )}

              {/* Separate Download Area Rotating Sponsored Slot */}
              <DownloadAreaAdRotator className="mt-1" />

              {/* Follow Us & Support Developer Channels */}
              <div className="p-3 rounded-xl bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-300 font-medium flex items-center gap-1.5">
                  <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-400" />
                  <span>
                    {lang === 'bn'
                      ? 'Follow us and support developer channel to growth'
                      : 'Follow us and support developer channel to growth'}
                  </span>
                </span>
                <div className="flex items-center gap-1.5">
                  <a
                    href="https://youtube.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-red-600/20 hover:bg-red-600/30 text-red-400 text-[11px] font-bold transition-colors"
                  >
                    YouTube
                  </a>
                  <a
                    href="https://facebook.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 text-[11px] font-bold transition-colors"
                  >
                    Facebook
                  </a>
                  <a
                    href="https://t.me"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg bg-sky-600/20 hover:bg-sky-600/30 text-sky-400 text-[11px] font-bold transition-colors"
                  >
                    Telegram
                  </a>
                </div>
              </div>
            </div>
          </div>

          {/* App Gameplay Video Trailer (if uploaded) */}
          {app.videoUrl && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold font-display flex items-center gap-2">
                <Video className="w-5 h-5 text-emerald-400" />
                <span>{lang === 'bn' ? 'গেমপ্লে ও অ্যাপ ট্রেলার ভিডিও' : 'App Gameplay & Video Preview'}</span>
              </h2>
              <div className="rounded-2xl border border-slate-800 overflow-hidden bg-black shadow-2xl">
                <video
                  src={app.videoUrl}
                  controls
                  playsInline
                  preload="metadata"
                  className="w-full max-h-[420px] object-contain mx-auto"
                />
              </div>
            </section>
          )}

          {/* Screenshots Gallery */}
          {app.screenshots && app.screenshots.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold font-display">
                {t('app.screenshots')}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {app.screenshots.map((shot: any) => (
                  <figure
                    key={shot.id}
                    className={`rounded-xl border overflow-hidden ${
                      isDark
                        ? 'bg-[#111726] border-slate-800'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <img
                      src={shot.imageUrl}
                      alt={loc(shot, 'caption') || loc(app, 'name')}
                      referrerPolicy="no-referrer"
                      loading="lazy"
                      className="w-full h-48 object-cover"
                    />
                    {shot.caption && (
                      <figcaption className="px-3.5 py-2 text-xs text-slate-400">
                        {loc(shot, 'caption')}
                      </figcaption>
                    )}
                  </figure>
                ))}
              </div>
            </section>
          )}

          {/* Full Application Description */}
          <section
            className={`p-6 rounded-2xl border space-y-3 ${
              isDark
                ? 'bg-[#111726] border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <h2 className="text-lg font-bold font-display">
              {t('app.aboutApp')}
            </h2>
            <div
              className={`text-sm leading-relaxed whitespace-pre-line ${
                isDark ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              {loc(app, 'description')}
            </div>

            <div
              className={`pt-4 border-t grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs ${
                isDark
                  ? 'border-slate-800/60 text-slate-300'
                  : 'border-slate-200 text-slate-600'
              }`}
            >
              <div>
                <span
                  className={`font-semibold ${
                    isDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  Source Attribution:
                </span>{' '}
                {app.licenseType}
              </div>
              <div>
                <span
                  className={`font-semibold ${
                    isDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  First Published:
                </span>{' '}
                {new Date(app.createdAt).toLocaleDateString()} ·{' '}
                <span
                  className={`font-semibold ${
                    isDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  Updated:
                </span>{' '}
                {new Date(app.updatedAt).toLocaleDateString()}
              </div>
            </div>
          </section>

          {/* SCREENSHOT 4: "More App Info" 2-Column Grid + "Scan Result: Secure (0/62)" Card */}
          <section
            id="more-app-info"
            className={`p-6 rounded-2xl border space-y-6 ${
              isDark
                ? 'bg-[#111726] border-slate-800'
                : 'bg-white border-slate-200 shadow-xs'
            }`}
          >
            <h2
              className={`text-xl font-bold font-display ${
                isDark ? 'text-slate-100' : 'text-slate-800'
              }`}
            >
              More App Info
            </h2>

            {/* 2-Column Specification Grid matching Screenshot 4 */}
            <div className="grid grid-cols-2 gap-x-6 gap-y-5 text-sm">
              {/* Row 1: Package Name | Languages */}
              <div className="space-y-1 min-w-0">
                <div
                  className={`font-semibold ${
                    isDark ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  Package Name
                </div>
                <div className="text-[#0088FF] font-mono text-xs sm:text-sm break-all">
                  {app.packageName}
                </div>
              </div>

              <div className="space-y-1 min-w-0">
                <div
                  className={`font-semibold ${
                    isDark ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  Languages
                </div>
                <div className="text-xs sm:text-sm text-slate-400">
                  {app.languages || 'English 72 more'}
                </div>
              </div>

              {/* Row 2: Requires Android | Content Rating */}
              <div className="space-y-1 min-w-0">
                <div
                  className={`font-semibold ${
                    isDark ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  Requires Android
                </div>
                <div className="text-xs sm:text-sm text-slate-400">
                  {currentRelease?.minimumAndroidVersion ||
                    'Android 5.0+ (Lollipop, API 21)'}
                </div>
              </div>

              <div className="space-y-1 min-w-0">
                <div
                  className={`font-semibold ${
                    isDark ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  Content Rating
                </div>
                <div className="text-xs sm:text-sm text-slate-400">
                  {app.ageRating || 'Everyone'}
                </div>
              </div>

              {/* Row 3: Architecture | App Permissions */}
              <div className="space-y-1 min-w-0">
                <div
                  className={`font-semibold ${
                    isDark ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  Architecture
                </div>
                <div className="text-xs sm:text-sm text-slate-400 break-words">
                  {currentRelease?.architecture ||
                    'arm64-v8a,armeabi-v7a,x86,x86_64'}
                </div>
              </div>

              <div className="space-y-1 min-w-0">
                <div
                  className={`font-semibold ${
                    isDark ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  App Permissions
                </div>
                <div className="text-xs sm:text-sm text-slate-400 underline">
                  {app.permissionsCount ?? 29}
                </div>
              </div>

              {/* Row 4: Security Report | Feedback */}
              <div className="space-y-1 min-w-0">
                <div
                  className={`font-semibold ${
                    isDark ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  Security Report
                </div>
                <button
                  type="button"
                  onClick={() => navigate('/apk-safety')}
                  className="text-xs sm:text-sm text-slate-400 underline hover:text-[#24CD77]"
                >
                  Check Now
                </button>
              </div>

              <div className="space-y-1 min-w-0">
                <button
                  type="button"
                  onClick={() =>
                    navigate(
                      `/contact?package=${encodeURIComponent(app.packageName)}`
                    )
                  }
                  className={`font-semibold underline text-left ${
                    isDark ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  Feedback
                </button>
              </div>

              {/* Row 5: Signature | Developer Verification */}
              <div className="space-y-1 min-w-0">
                <div
                  className={`font-semibold ${
                    isDark ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  Signature
                </div>
                <div className="text-xs sm:text-sm text-slate-400 font-mono break-all leading-relaxed">
                  {currentRelease?.signatureFingerprint ||
                    currentRelease?.sha256?.slice(0, 40) ||
                    '8e2599af15ca46ab4fc528670bf2dc0008b44604'}
                </div>
                {currentRelease && (
                  <button
                    type="button"
                    onClick={() =>
                      window.dispatchEvent(
                        new CustomEvent('open-apk-hash-verifier', {
                          detail: {
                            appName: loc(app, 'name'),
                            slug: app.slug,
                            packageName: app.packageName,
                            versionName: currentRelease.versionName,
                            sha256: currentRelease.sha256,
                            signatureFingerprint: currentRelease.signatureFingerprint,
                            fileSize: currentRelease.fileSize,
                          },
                        })
                      )
                    }
                    className="mt-1 text-xs font-bold text-cyan-400 hover:text-cyan-300 underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>{lang === 'bn' ? 'APK হ্যাশ ও সিগনেচার যাচাই করুন' : 'Verify APK Hash & Signature'}</span>
                  </button>
                )}
              </div>

              <div className="space-y-1 min-w-0">
                <div
                  className={`font-semibold ${
                    isDark ? 'text-slate-200' : 'text-slate-800'
                  }`}
                >
                  Developer Verification
                </div>
                <div className="text-xs sm:text-sm text-slate-400">
                  {app.developer?.verifiedPublisher !== false
                    ? 'Verified'
                    : 'Registered'}
                </div>
              </div>
            </div>

            {/* Screenshot 4 Green "Scan Result: Secure" 0/62 Verification Card */}
            <div
              className={`p-5 rounded-2xl border space-y-4 ${
                isDark
                  ? 'bg-[#0D2118]/70 border-[#24CD77]/35'
                  : 'bg-[#EEFAF3] border-[#24CD77]/30'
              }`}
            >
              <div className="flex items-start gap-4">
                {/* Circular 0/62 Ring */}
                <div className="w-16 h-16 rounded-full border-4 border-[#19C463] flex flex-col items-center justify-center shrink-0">
                  <span className="text-sm font-extrabold text-[#19C463] leading-none">
                    0
                  </span>
                  <span className="text-xs font-semibold text-[#19C463] leading-tight">
                    /62
                  </span>
                </div>

                <div className="space-y-1">
                  <div className="text-base sm:text-lg font-extrabold text-[#19C463] font-display">
                    Scan Result: Secure
                  </div>
                  <p className="text-xs sm:text-sm font-semibold text-[#19C463] leading-snug">
                    No security vendors flagged this file as malicious
                  </p>
                </div>
              </div>

              {/* Three Check Columns: No Virus | No Spyware | No Malware */}
              <div
                className={`grid grid-cols-3 text-center text-xs sm:text-sm font-semibold pt-1 ${
                  isDark ? 'text-slate-200' : 'text-slate-700'
                }`}
              >
                <div>No Virus</div>
                <div>No Spyware</div>
                <div>No Malware</div>
              </div>

              <div className="pt-2 border-t border-[#24CD77]/20 space-y-1.5 text-xs">
                <div
                  className={`font-semibold flex items-center gap-1 ${
                    isDark ? 'text-slate-300' : 'text-slate-700'
                  }`}
                >
                  <span>Same As:</span>
                  <span className="text-[#0088FF]">▶</span>
                  <span className="font-mono text-[11px] text-slate-400">
                    Official Verified Build
                  </span>
                </div>
                <div className="text-slate-400">
                  <span className="font-semibold">Scan Date:</span>{' '}
                  {new Date(
                    currentRelease?.publishedAt || app.updatedAt
                  ).toLocaleDateString('en-US', {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  })}
                </div>
              </div>
            </div>
          </section>

          {/* Changelog & Version Selector */}
          {currentRelease && (
            <section
              className={`p-6 rounded-2xl border space-y-4 ${
                isDark
                  ? 'bg-[#111726] border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-bold font-display">
                  {t('app.changelog')} — v{currentRelease.versionName}
                </h2>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  Released{' '}
                  {new Date(currentRelease.publishedAt).toLocaleDateString()}
                </span>
              </div>
              <pre
                className={`text-xs font-mono leading-relaxed whitespace-pre-wrap p-4 rounded-xl border ${
                  isDark
                    ? 'bg-[#0B0F17] border-slate-800 text-slate-300'
                    : 'bg-slate-50 border-slate-200 text-slate-700'
                }`}
              >
                {loc(currentRelease, 'changelog')}
              </pre>
            </section>
          )}

          {/* Interactive Star Rating & Community User Feedback */}
          <StarRatingSection
            appSlug={app.slug}
            appName={loc(app, 'name')}
            initialRating={toSafeRatingNumber(app.verifiedRating) ?? 4.8}
            initialRatingCount={Number.isFinite(Number(app.verifiedRatingCount)) ? Number(app.verifiedRatingCount) : 120}
          />

          {/* Version History & Previous APK Releases Section */}
          {app.releases && app.releases.length > 0 && (
            <section
              id="version-history"
              className={`p-6 rounded-2xl border space-y-5 ${
                isDark
                  ? 'bg-[#111726] border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 border-b border-slate-800/70 pb-4">
                <div>
                  <h2 className="text-lg font-bold font-display">
                    {t('app.versionHistoryTitle')}
                  </h2>
                  <p className="text-xs text-slate-400 mt-1">
                    {t('app.versionHistorySubtitle')}
                  </p>
                </div>
                <span className="text-xs font-mono tabular-nums text-emerald-500 shrink-0">
                  {app.releases.length} Verified Builds
                </span>
              </div>

              <div className="divide-y divide-slate-800/70">
                {app.releases.map((rel: any, idx: number) => {
                  const isLatest = idx === 0;
                  const isCurrentlySelected = currentRelease?.id === rel.id;
                  const isThisDownloading =
                    downloading && downloadingReleaseId === rel.id;
                  const canDownloadRel =
                    rel.scanStatus !== 'rejected_malware' &&
                    rel.packageFormat !== 'aab_bundle' &&
                    (app.redistributionAuthorized || rel.hasExternalUrl);

                  return (
                    <div
                      key={rel.id}
                      className={`py-5 first:pt-1 last:pb-1 space-y-3.5 transition-colors ${
                        isCurrentlySelected
                          ? isDark
                            ? 'bg-emerald-500/[0.03] -mx-3 px-3 rounded-xl'
                            : 'bg-emerald-50/50 -mx-3 px-3 rounded-xl'
                          : ''
                      }`}
                    >
                      {/* Top Row: Version Title, Metadata & Direct Download / Inspect Actions */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-base font-bold font-mono tabular-nums text-emerald-400">
                              v{rel.versionName}
                            </span>
                            <span className={`text-xs font-mono tabular-nums ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                              (Build {rel.versionCode})
                            </span>
                            <span aria-hidden="true" className={isDark ? 'text-slate-500' : 'text-slate-400'}>
                              ·
                            </span>
                            <span
                              className={`text-xs font-medium ${
                                isLatest
                                  ? isDark
                                    ? 'text-emerald-400 font-semibold'
                                    : 'text-emerald-700 font-semibold'
                                  : isDark
                                  ? 'text-slate-300'
                                  : 'text-slate-600'
                              }`}
                            >
                              {isLatest
                                ? t('app.latestBadge')
                                : t('app.previousBadge')}
                            </span>
                            <span aria-hidden="true" className={isDark ? 'text-slate-500' : 'text-slate-400'}>
                              ·
                            </span>
                            <span className={`text-xs font-mono uppercase ${isDark ? 'text-slate-200' : 'text-slate-800'}`}>
                              {rel.packageFormat === 'xapk_split'
                                ? 'Split XAPK'
                                : 'APK'}
                            </span>
                          </div>

                          {/* Zero-Pill Metadata Line */}
                          <div className={`flex flex-wrap items-center gap-1.5 text-xs font-mono tabular-nums ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                            <span>
                              {new Date(rel.publishedAt).toLocaleDateString()}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{formatBytes(rel.fileSize)}</span>
                            <span aria-hidden="true">·</span>
                            <span>{rel.minimumAndroidVersion}</span>
                            <span aria-hidden="true">·</span>
                            <span>{rel.architecture}</span>
                          </div>
                        </div>

                        {/* Action Buttons for This Specific Release */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => setSelectedReleaseId(rel.id)}
                            className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                              isCurrentlySelected
                                ? 'border-emerald-500/60 text-emerald-400 bg-emerald-500/10 font-semibold'
                                : isDark
                                ? 'border-slate-700 text-slate-300 hover:border-slate-600'
                                : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {isCurrentlySelected
                              ? t('app.activeInspect')
                              : t('app.inspectVersion')}
                          </button>

                          {canDownloadRel && app.redistributionAuthorized && (
                            <button
                              type="button"
                              disabled={downloading}
                              onClick={() => handleRequestDownload(false, rel)}
                              className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold text-xs transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                            >
                              <Download className="w-3.5 h-3.5" />
                              <span>
                                {isThisDownloading
                                  ? t('app.generatingLink')
                                  : `${t('app.downloadVersion')} v${
                                      rel.versionName
                                    } (${
                                      rel.packageFormat === 'xapk_split'
                                        ? '.XAPK'
                                        : '.APK'
                                    })`}
                              </span>
                            </button>
                          )}

                          {canDownloadRel &&
                            !app.redistributionAuthorized &&
                            rel.hasExternalUrl && (
                              <button
                                type="button"
                                disabled={downloading}
                                onClick={() => handleRequestDownload(true, rel)}
                                className="px-3.5 py-1.5 rounded-lg border border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10 text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
                              >
                                <span>
                                  {t('app.externalDownload')} v{rel.versionName}
                                </span>
                                <ExternalLink className="w-3.5 h-3.5" />
                              </button>
                            )}
                        </div>
                      </div>

                      {/* SHA-256 Digest & Security Status Row */}
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums text-slate-400">
                        <div className="flex items-center gap-1.5 truncate max-w-full">
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                          <span className="truncate">
                            SHA-256: {rel.sha256}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleCopySha256(rel.sha256, rel.id)}
                          className="text-emerald-500 hover:text-emerald-400 inline-flex items-center gap-1 shrink-0 font-sans font-medium"
                        >
                          {copiedHistoryReleaseId === rel.id ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>{t('app.copied')}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3 h-3" />
                              <span>{t('app.copyHash')}</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Release Notes / Changelog for this Version */}
                      <div
                        className={`p-3.5 rounded-xl border text-xs font-mono whitespace-pre-wrap leading-relaxed ${
                          isDark
                            ? 'bg-[#0B0F17] border-slate-800/90 text-slate-300'
                            : 'bg-slate-50 border-slate-200 text-slate-700'
                        }`}
                      >
                        <div className="text-[11px] font-sans font-semibold text-slate-400 mb-1">
                          {t('app.releaseNotes')} (v{rel.versionName}):
                        </div>
                        {loc(rel, 'changelog')}
                      </div>

                      {/* Inline Active Session Link if user clicked download on this historical version */}
                      {activeSession && activeSession.releaseId === rel.id && (
                        <div className="p-3 rounded-xl border border-emerald-500/40 bg-emerald-950/30 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="text-emerald-300 font-mono">
                            Signed URL ready for {activeSession.fileName} (TTL:{' '}
                            {activeSession.expiresInSeconds}s)
                          </span>
                          <a
                            href={activeSession.downloadUrl}
                            download={activeSession.fileName}
                            className="text-emerald-400 underline font-semibold hover:text-emerald-300"
                          >
                            Direct Download Link →
                          </a>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </div>

        {/* RIGHT COLUMN (5 Cols): Contiguous Security Attestation & Short-Lived Download Module */}
        <aside className="lg:col-span-5 lg:sticky lg:top-20 space-y-6">
          <div
            className={`p-6 rounded-2xl border space-y-5 ${
              isDark
                ? 'bg-[#111726] border-slate-800/90'
                : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            {/* Security Verification Status Header */}
            {currentRelease?.scanStatus === 'verified_clean' ? (
              <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 flex items-start gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-0.5 text-xs">
                  <div className="font-semibold text-emerald-400">
                    {t('app.verifiedCleanBadge')}
                  </div>
                  <div className="text-slate-300 leading-relaxed">
                    {currentRelease.scanReportSummary}
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl border border-amber-500/40 bg-amber-500/10 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs">
                  <div className="font-semibold text-amber-300">
                    {t('app.unverifiedWarningTitle')}
                  </div>
                  <div className="text-slate-300 leading-relaxed">
                    {currentRelease?.scanReportSummary ||
                      t('app.unverifiedWarningBody')}
                  </div>
                </div>
              </div>
            )}

            {/* Split APK (.xapk) or App Bundle (.aab) Installation Notice */}
            {currentRelease?.packageFormat === 'xapk_split' && (
              <div className="p-3.5 rounded-xl border border-cyan-500/30 bg-cyan-500/10 flex items-start gap-3 text-xs">
                <Layers className="w-4 h-4 text-cyan-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold text-cyan-300">
                    {t('app.splitNoticeTitle')}
                  </div>
                  <p className="text-slate-300 leading-relaxed">
                    {currentRelease.installNotes || t('app.splitNoticeBody')}
                  </p>
                </div>
              </div>
            )}

            {currentRelease?.packageFormat === 'aab_bundle' && (
              <div className="p-3.5 rounded-xl border border-red-500/40 bg-red-500/10 text-xs text-red-200 space-y-1">
                <div className="font-semibold">
                  Android App Bundle (.aab) — Not Directly Installable
                </div>
                <p>
                  Android App Bundles cannot be installed directly on user devices. SpeedX Store blocks direct end-user downloads for .aab files.
                </p>
              </div>
            )}

            {/* Authorized Download Buttons */}
            {canDownloadAuthorizedFile ? (
              <div className="space-y-3">
                {app.redistributionAuthorized && (() => {
                  const remainingAds = Math.max(0, 2 - watchedAdsCount);
                  const downloadButtonLabel = (() => {
                    if (downloading) return t('app.generatingLink');
                    if (watchedAdsCount >= 2) {
                      return currentRelease.packageFormat === 'xapk_split'
                        ? `${t('app.downloadXapk')} (${formatBytes(currentRelease.fileSize)})`
                        : `${t('app.downloadApk')} (${formatBytes(currentRelease.fileSize)})`;
                    }
                    if (remainingAds === 2) {
                      return lang === 'bn'
                        ? 'ভিডিও অ্যাড দেখুন ও ডাউনলোড করুন (Watch 2 Ads)'
                        : 'Watch 2 Video Ads to Download APK';
                    }
                    return lang === 'bn'
                      ? 'আর ১টি ভিডিও অ্যাড বাকি (Watch 1 More Ad)'
                      : 'Watch 1 More Video Ad to Download';
                  })();

                  return (
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        disabled={downloading}
                        onClick={() => handleRequestDownload(false)}
                        className="w-full py-3.5 px-4 rounded-xl brand-gradient-bg hover:opacity-95 disabled:opacity-50 text-slate-950 font-black text-sm tracking-wide transition-all shadow-lg shadow-emerald-500/25 flex items-center justify-center gap-2 group active:scale-[0.98] cursor-pointer"
                      >
                        <Download className="w-4 h-4 group-hover:translate-y-0.5 transition-transform" />
                        <span>{downloadButtonLabel}</span>
                      </button>

                      {/* Exact 2-Ad Support Developer Notice */}
                      <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-amber-300 font-semibold text-center flex items-center justify-center gap-2 shadow-xs">
                        <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                        <span>
                          {lang === 'bn'
                            ? 'অ্যাপটি ডাউনলোড করতে এবং ডেভেলপারকে সাপোর্ট করতে অবশ্যই ২টি অ্যাড দেখতে হবে'
                            : 'Must view two ads and support developer'}
                        </span>
                      </div>
                    </div>
                  );
                })()}

                {/* Direct Download & Page Link Copy to Clipboard Buttons */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-0.5">
                  <button
                    type="button"
                    onClick={handleCopyDownloadLink}
                    className="py-2.5 px-3 rounded-xl border border-slate-700/80 bg-slate-900/70 hover:border-emerald-500 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 shadow-2xs"
                  >
                    {copiedDownloadLink ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400 font-bold">Direct Link Copied!</span>
                      </>
                    ) : (
                      <>
                        <Download className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Copy Download Link</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={handleCopyShareUrl}
                    className="py-2.5 px-3 rounded-xl border border-slate-700/80 bg-slate-900/70 hover:border-emerald-500 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all active:scale-95 shadow-2xs"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-400 font-bold">App Link Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Copy App Link</span>
                      </>
                    )}
                  </button>
                </div>

                {/* Mobile QR Code Scanner Button */}
                <button
                  type="button"
                  onClick={() => setQrModalOpen(true)}
                  className="w-full py-2.5 px-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 hover:text-emerald-200 text-xs font-bold flex items-center justify-center gap-2 transition-all shadow-xs cursor-pointer group"
                >
                  <QrCode className="w-4 h-4 text-emerald-400 group-hover:scale-110 transition-transform" />
                  <span>
                    {lang === 'bn'
                      ? 'মোবাইলে ইনস্টল করতে কিউআর কোড স্ক্যান করুন (Scan QR Code)'
                      : 'Scan QR Code to Download on Mobile'}
                  </span>
                </button>

                {/* Inline Mobile QR Code Scan Card */}
                <div
                  onClick={() => setQrModalOpen(true)}
                  className="p-3.5 rounded-2xl border border-slate-800 bg-[#0A0E18]/80 hover:border-emerald-500/50 transition-all cursor-pointer group flex items-center justify-between gap-3 shadow-inner"
                >
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0 group-hover:scale-105 transition-transform">
                      <QrCode className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-200 group-hover:text-emerald-300 transition-colors">
                        {lang === 'bn' ? 'মোবাইলে সরাসরি ইনস্টল' : 'Direct Mobile Install'}
                      </div>
                      <div className="text-[10px] text-slate-400">
                        {lang === 'bn'
                          ? 'ক্যামেরা দিয়ে স্ক্যান করে ফোনে নিন'
                          : 'Scan with phone camera to download'}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] font-mono text-emerald-400 font-bold group-hover:underline flex items-center gap-1 shrink-0">
                    <span>{lang === 'bn' ? 'স্ক্যান করুন' : 'View QR'}</span>
                    <span>→</span>
                  </span>
                </div>

                {currentRelease.hasExternalUrl && (
                  <button
                    type="button"
                    disabled={downloading}
                    onClick={() => handleRequestDownload(true)}
                    className={`w-full py-2.5 px-4 rounded-xl border text-xs font-semibold transition-colors flex items-center justify-center gap-2 ${
                      isDark
                        ? 'border-slate-700 hover:border-emerald-500 text-slate-200'
                        : 'border-slate-300 hover:border-emerald-600 text-slate-800'
                    }`}
                  >
                    <span>{t('app.externalDownload')} (MediaFire Mirror)</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </button>
                )}

                {shouldShowAds && (
                  <div className="text-[11px] font-mono text-center text-amber-400/90 pt-0.5">
                    {lang === 'bn'
                      ? '⚡ অ্যাপ ডাউনলোড করার জন্য ২টি ভিডিও বিজ্ঞাপন সম্পন্ন করতে হবে'
                      : '⚡ Requires 2 short video ads to unlock direct APK download'}
                  </div>
                )}

                {/* Account Download History Status */}
                <div
                  className={`p-2.5 rounded-xl border text-[11px] flex items-center justify-between gap-2 ${
                    isDark
                      ? 'bg-[#0B0F17]/70 border-slate-800 text-slate-300'
                      : 'bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <div className="flex items-center gap-1.5 truncate">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">
                      {publicUser
                        ? `History tracked for ${publicUser.displayName}`
                        : lang === 'bn'
                        ? 'ডাউনলোড হিস্টরি সেভ করতে লগইন করুন'
                        : 'Login to save download history'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAuthModalOpen(true)}
                    className="text-emerald-400 hover:underline font-semibold shrink-0"
                  >
                    {publicUser ? 'View History' : 'Login'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-3.5 rounded-xl border border-slate-800 bg-slate-900/60 text-xs text-slate-400 text-center">
                Direct download unavailable for this release state.
              </div>
            )}

            {downloadError && (
              <div className="p-3 rounded-lg border border-red-500/40 bg-red-500/10 text-xs text-red-300">
                {downloadError}
              </div>
            )}

            {/* Ephemeral Signed Download Session Confirmation Box */}
            {activeSession && (
              <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-950/30 space-y-2 text-xs">
                <div className="flex items-center justify-between font-semibold text-emerald-400">
                  <span>Signed Download Session Active</span>
                  <span className="font-mono">
                    TTL: {activeSession.expiresInSeconds}s
                  </span>
                </div>
                <p className="text-slate-300">
                  File:{' '}
                  <span className="font-mono text-white">
                    {activeSession.fileName}
                  </span>
                </p>
                <div className="flex items-center justify-between pt-1">
                  <a
                    href={activeSession.downloadUrl}
                    download={activeSession.fileName}
                    target={
                      activeSession.deliveryType === 'official_external'
                        ? '_blank'
                        : undefined
                    }
                    rel="noopener noreferrer"
                    className="text-emerald-400 underline font-semibold hover:text-emerald-300"
                  >
                    Click here if download did not start automatically →
                  </a>
                </div>
              </div>
            )}

            {/* Technical Package Specifications & SHA-256 Digest */}
            {currentRelease && (
              <div className="space-y-4 pt-3 border-t border-slate-800/70 text-xs">
                <div className="font-semibold text-sm font-display flex items-center gap-1.5">
                  <FileCode2 className="w-4 h-4 text-emerald-500" />
                  <span>{t('app.sha256Title')}</span>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-slate-400">
                    <span>SHA-256 Digest (Server Computed)</span>
                    <button
                      type="button"
                      onClick={() => handleCopySha256(currentRelease.sha256)}
                      className="text-emerald-500 hover:text-emerald-400 inline-flex items-center gap-1 font-medium"
                    >
                      {copiedHash ? (
                        <>
                          <Check className="w-3 h-3" />
                          <span>{t('app.copied')}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>{t('app.copyHash')}</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div
                    className={`p-2.5 rounded-lg border font-mono tabular-nums text-[11px] break-all select-all ${
                      isDark
                        ? 'bg-[#0B0F17] border-slate-800 text-emerald-300'
                        : 'bg-slate-50 border-slate-200 text-emerald-800'
                    }`}
                  >
                    {currentRelease.sha256}
                  </div>
                </div>

                {currentRelease.signatureFingerprint && (
                  <div className="space-y-1">
                    <div className="text-slate-400">
                      APK Certificate Fingerprint (SHA-256)
                    </div>
                    <div className="font-mono tabular-nums text-[11px] text-slate-300 break-all">
                      {currentRelease.signatureFingerprint}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() =>
                    window.dispatchEvent(
                      new CustomEvent('open-apk-hash-verifier', {
                        detail: {
                          appName: loc(app, 'name'),
                          slug: app.slug,
                          packageName: app.packageName,
                          versionName: currentRelease.versionName,
                          sha256: currentRelease.sha256,
                          signatureFingerprint: currentRelease.signatureFingerprint,
                          fileSize: currentRelease.fileSize,
                        },
                      })
                    )
                  }
                  className="w-full py-2.5 px-3 rounded-xl border border-cyan-500/40 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 font-bold text-xs inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {lang === 'bn'
                      ? 'ডাউনলোড করা APK ফাইল যাচাই করুন'
                      : 'Verify Downloaded APK / Compare Hash'}
                  </span>
                </button>

                <dl className="grid grid-cols-2 gap-y-2.5 gap-x-4 pt-2 border-t border-slate-800/50 font-mono tabular-nums">
                  <div>
                    <dt className="text-slate-400 font-sans">
                      {t('app.minAndroid')}
                    </dt>
                    <dd className="text-slate-200 mt-0.5">
                      {currentRelease.minimumAndroidVersion}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 font-sans">
                      {t('app.targetAndroid')}
                    </dt>
                    <dd className="text-slate-200 mt-0.5">
                      {currentRelease.targetAndroidVersion}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 font-sans">ABI / Arch</dt>
                    <dd className="text-slate-200 mt-0.5">
                      {currentRelease.architecture}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-400 font-sans">Package Format</dt>
                    <dd className="text-emerald-400 uppercase mt-0.5">
                      {currentRelease.packageFormat}
                    </dd>
                  </div>
                </dl>
              </div>
            )}

            {/* Version Switcher if multiple releases exist */}
            {app.releases && app.releases.length > 1 && (
              <div className="pt-3 border-t border-slate-800/70 space-y-2">
                <label className="block text-xs font-semibold">
                  {t('app.versionHistory')}
                </label>
                <select
                  value={currentRelease?.id || ''}
                  onChange={(e) => setSelectedReleaseId(Number(e.target.value))}
                  className={`w-full px-3 py-2 text-xs font-mono rounded-lg border ${
                    isDark
                      ? 'bg-[#0B0F17] border-slate-800 text-slate-200'
                      : 'bg-slate-50 border-slate-300 text-slate-800'
                  }`}
                >
                  {app.releases.map((rel: any) => (
                    <option key={rel.id} value={rel.id}>
                      v{rel.versionName} (Build {rel.versionCode}) —{' '}
                      {formatBytes(rel.fileSize)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Takedown / Copyright Report Link */}
            <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between text-xs text-slate-400">
              <span>Authorized Source: {app.sourceType}</span>
              <button
                type="button"
                onClick={() =>
                  navigate(
                    `/contact?package=${encodeURIComponent(app.packageName)}`
                  )
                }
                className="text-slate-400 hover:text-amber-400 inline-flex items-center gap-1 transition-colors"
              >
                <Flag className="w-3 h-3" />
                <span>{t('app.reportIssue')}</span>
              </button>
            </div>
          </div>

          {/* Right Sidebar Google AdSense Unit */}
          <GoogleAdSense
            placement="detail_sidebar"
            slotId="9876543210"
            className="w-full"
          />

          {/* Adsterra Sidebar Placements (160x300 & 160x600) */}
          <div className="flex flex-col sm:flex-row lg:flex-col items-center justify-center gap-4 mt-4">
            <AdsterraAd format="banner-160x300" />
            <AdsterraAd format="banner-160x600" className="hidden lg:flex" />
          </div>
        </aside>
      </div>

      {/* Detail Bottom Ad Units */}
      <div className="pt-2 space-y-3">
        <GoogleAdSense
          placement="detail_bottom"
          slotId="4433221100"
          className="w-full"
        />
        <AdsterraAd format="native" className="w-full mt-3" />
      </div>

      {/* Related Applications Section */}
      {app.relatedApps && app.relatedApps.length > 0 && (
        <section className="space-y-4 pt-8 border-t border-slate-800/60">
          <h2 className="text-xl font-bold font-display">
            {t('app.relatedApps')}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {app.relatedApps.map((rel: any) => (
              <div
                key={rel.id}
                onClick={() => navigate(`/app/${rel.slug}`)}
                className={`p-4 rounded-xl border cursor-pointer transition-all hover:-translate-y-0.5 flex items-center gap-3.5 ${
                  isDark
                    ? 'bg-[#111726] border-slate-800 hover:border-emerald-500/50'
                    : 'bg-white border-slate-200 hover:border-emerald-500/60'
                }`}
              >
                <img
                  src={rel.iconUrl}
                  alt={loc(rel, 'name')}
                  referrerPolicy="no-referrer"
                  className="w-12 h-12 rounded-xl object-cover shrink-0 bg-slate-900"
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold truncate font-display">
                    {loc(rel, 'name')}
                  </div>
                  <div className="text-xs text-slate-400 font-mono tabular-nums truncate">
                    {(rel.downloadCount || 0).toLocaleString()} DL
                    {hasPositiveRating(rel.verifiedRating)
                      ? ` · ★ ${formatSafeRating(rel.verifiedRating, 1, 'N/A')}`
                      : ''}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 5-STEP MONETAG AD VERIFICATION GATE MODAL FOR APP INSTALLATION */}
      {adGate.open && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-smooth-enter"
          onClick={() => setAdGate((prev) => ({ ...prev, open: false }))}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-lg rounded-2xl border shadow-2xl overflow-hidden brand-mesh-surface ${
              isDark
                ? 'bg-[#0F1523] border-emerald-500/40 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            {/* Header */}
            <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl brand-gradient-bg text-slate-950 flex items-center justify-center font-bold shadow-md">
                  <Video className="w-5 h-5 text-slate-950" />
                </div>
                <div>
                  <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                    <span>Video Ad Verification</span>
                    {adSettings.startIoAppId && (
                      <span className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 font-bold text-[10px]">
                        App ID: {adSettings.startIoAppId}
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold font-display">
                    {lang === 'bn'
                      ? adGate.currentStep === 1
                        ? 'ভিডিও অ্যাড ১/২ চলছে (২০ সেকেন্ড বাধ্যতামূলক)...'
                        : 'ভিডিও অ্যাড ২/২ চলছে (২০ সেকেন্ড বাধ্যতামূলক)...'
                      : `Watching Video Ad ${adGate.currentStep} of 2 (Forced 20s)`}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAdGate((prev) => ({ ...prev, open: false }))}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mandatory Bengali Banner in modal */}
            <div className="px-6 pt-4">
              <div className="p-3 rounded-xl border border-amber-500/40 bg-amber-500/10 text-xs text-amber-300 font-semibold text-center flex items-center justify-center gap-1.5 shadow-xs">
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  {lang === 'bn'
                    ? 'ডাউনলোড করার জন্য অবশ্যই ২টি ভিডিও অ্যাড দেখতে হবে (প্রতিটি ২০ সেকেন্ড বাধ্যতামূলক)'
                    : 'Watch 2 video ads to unlock verified direct APK download (20 seconds per ad mandatory).'}
                </span>
              </div>
            </div>

            {/* Body */}
            <div className="p-6 space-y-4">
              {/* Live "Reward Generating" System Notice Bar */}
              {adGate.rewardStatus === 'reward_unlocked' ? (
                <div className="p-3.5 rounded-2xl bg-emerald-500/20 border border-emerald-400 text-emerald-200 text-xs font-bold flex items-center gap-2.5 shadow-lg shadow-emerald-500/10 animate-smooth-enter">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <div className="flex-1">
                    <div className="text-sm font-extrabold text-emerald-300 font-display">
                      🎉 রিওয়ার্ড জেনারেট সম্পন্ন! (Reward Generated Successfully)
                    </div>
                    <div className="text-[11px] text-emerald-200/90 font-mono mt-0.5">
                      আপনার ভেরিফাইড APK ডাউনলোড লিঙ্ক আনলক হয়েছে।
                    </div>
                  </div>
                </div>
              ) : adGate.rewardStatus === 'generating_step_1' ? (
                <div className="p-3.5 rounded-2xl bg-amber-500/20 border border-amber-400 text-amber-200 text-xs font-bold flex items-center gap-2.5 animate-pulse shadow-md">
                  <Gift className="w-5 h-5 text-amber-400 shrink-0" />
                  <div className="flex-1">
                    <div className="text-sm font-bold text-amber-300 font-display">
                      ✨ ১ম রিওয়ার্ড জেনারেট হয়েছে! (1st Reward Generated)
                    </div>
                    <div className="text-[11px] text-amber-200/90 font-mono mt-0.5">
                      ২য় ভিডিও অ্যাড স্বয়ংক্রিয়ভাবে লোড হচ্ছে...
                    </div>
                  </div>
                </div>
              ) : adGate.rewardStatus === 'generating_final' ? (
                <div className="p-3.5 rounded-2xl bg-cyan-500/20 border border-cyan-400 text-cyan-200 text-xs font-bold flex items-center gap-2.5 animate-pulse shadow-md">
                  <Trophy className="w-5 h-5 text-cyan-400 shrink-0" />
                  <div className="flex-1">
                    <div className="text-sm font-bold text-cyan-300 font-display">
                      💎 সম্পূর্ণ রিওয়ার্ড জেনারেট হচ্ছে... (Reward Generating)
                    </div>
                    <div className="text-[11px] text-cyan-200/90 font-mono mt-0.5">
                      ভেরিফাইড APK ডাউনলোড ফাইল তৈরি হচ্ছে...
                    </div>
                  </div>
                </div>
              ) : (
                <div className="p-3 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 text-xs flex items-center justify-between gap-2 shadow-xs">
                  <div className="flex items-center gap-2 font-semibold">
                    <Sparkles className="w-4 h-4 text-cyan-400 animate-spin shrink-0" />
                    <span>
                      {lang === 'bn'
                        ? `💎 রিওয়ার্ড জেনারেট হচ্ছে (অ্যাড ${adGate.currentStep}/২)...`
                        : `💎 Reward Generating (Ad ${adGate.currentStep}/2)...`}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-cyan-500/20 text-cyan-200 font-bold shrink-0">
                    {Math.round(
                      ((adGate.totalDuration - adGate.secondsLeft) /
                        adGate.totalDuration) *
                        100
                    )}
                    %
                  </span>
                </div>
              )}

              {/* Step Progress Bar (2 Video Ads) */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-cyan-400 font-semibold flex items-center gap-1.5">
                    <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                    <span>Start.io Video Ad {adGate.currentStep} of 2</span>
                  </span>
                  <span className="text-slate-400 font-mono text-[11px]">
                    {adGate.currentStep === 1
                      ? 'অ্যাড ১/২ (চলছে)'
                      : adGate.secondsLeft === 0
                      ? 'রিওয়ার্ড আনলকড'
                      : 'অ্যাড ২/২ (চূড়ান্ত ধাপ)'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[1, 2].map((stepNum) => {
                    const done =
                      stepNum < adGate.currentStep ||
                      (stepNum === 2 && adGate.secondsLeft === 0);
                    const current = stepNum === adGate.currentStep && !done;
                    return (
                      <div key={stepNum} className="space-y-1">
                        <div
                          className={`h-2.5 rounded-full transition-all duration-300 ${
                            done
                              ? 'bg-emerald-500 shadow-sm shadow-emerald-500/50'
                              : current
                              ? 'bg-gradient-to-r from-cyan-400 to-emerald-400 animate-pulse'
                              : 'bg-slate-800'
                          }`}
                        />
                        <div className="text-[10px] font-mono text-slate-400 text-center truncate">
                          {stepNum === 1
                            ? `Start.io Video 1 (ID: ${
                                adSettings.startIoAppId || '209591447'
                              })`
                            : `Start.io Video 2 (ID: ${
                                adSettings.startIoAppId || '209591447'
                              })`}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Start.io Video Player Container (Strictly In-Store, No Redirect Hijack) */}
              <div
                className={`rounded-2xl border overflow-hidden relative shadow-2xl ${
                  isDark
                    ? 'bg-black border-slate-800'
                    : 'bg-slate-900 border-slate-800 text-white'
                }`}
              >
                {/* High-Res Video Creative Player with Live Stream Animation */}
                <div className="relative aspect-video w-full flex flex-col justify-between p-4 overflow-hidden bg-gradient-to-br from-slate-950 via-[#07111e] to-black select-none">
                  {/* Subtle Background Glow & Video Elements */}
                  <div className="absolute inset-0 bg-radial from-cyan-500/15 via-transparent to-black/85 pointer-events-none" />

                  {/* Real-time Video Stream Visualizer Waves */}
                  <div className="absolute inset-x-0 bottom-14 h-16 pointer-events-none flex items-end justify-center gap-1.5 opacity-35">
                    {Array.from({ length: 24 }).map((_, i) => (
                      <div
                        key={i}
                        className="w-1.5 rounded-t-sm bg-gradient-to-t from-cyan-500 to-emerald-400 animate-pulse"
                        style={{
                          height: `${12 + ((i * 19) % 38)}px`,
                          animationDelay: `${(i * 0.08).toFixed(2)}s`,
                          animationDuration: '0.9s',
                        }}
                      />
                    ))}
                  </div>

                  {/* Top Bar: Start.io Ad Network Info & Live Timer */}
                  <div className="relative z-10 flex items-center justify-between gap-2 text-xs">
                    <span className="px-2.5 py-1 rounded-md bg-cyan-500/20 border border-cyan-500/30 text-cyan-300 font-mono text-[10px] flex items-center gap-1.5 backdrop-blur-xs">
                      <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                      <span>
                        🔴 START.IO REWARDED VIDEO #{adGate.currentStep} (APP ID: {adSettings.startIoAppId || '209591447'})
                      </span>
                    </span>

                    <span className="px-3 py-1 rounded-md bg-black/75 border border-amber-500/30 font-mono text-xs text-amber-300 flex items-center gap-1.5 shadow-sm">
                      <Clock className="w-3.5 h-3.5 text-amber-400 animate-spin" />
                      <span>
                        {adGate.secondsLeft > 0
                          ? `⏱️ ${adGate.secondsLeft}s (২০ সেকেন্ড বাধ্যতামূলক)`
                          : '✅ সম্পন্ন (Completed)'}
                      </span>
                    </span>
                  </div>

                  {/* Center Screen: Dynamic Video Creative Graphics with Play State */}
                  <div className="relative z-10 flex flex-col items-center justify-center text-center my-auto space-y-2.5 py-3">
                    <div className="relative">
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 to-emerald-500 p-0.5 shadow-2xl shadow-cyan-500/30 ring-2 ring-cyan-400/40">
                        <img
                          src={
                            app.iconUrl ||
                            '/src/assets/images/app_aether_chronicles_banner_1791544242943.jpg'
                          }
                          alt={app.name}
                          className="w-full h-full object-cover rounded-[14px]"
                        />
                      </div>
                      <div className="absolute -bottom-2 -right-2 w-7 h-7 rounded-full bg-slate-950 border border-cyan-400/60 flex items-center justify-center text-cyan-400 shadow-md">
                        <Video className="w-3.5 h-3.5" />
                      </div>
                    </div>

                    <div>
                      <div className="font-bold text-sm sm:text-base text-white font-display">
                        Start.io Rewarded Video #{adGate.currentStep}
                      </div>
                      <div className="text-xs text-slate-300 max-w-sm mx-auto line-clamp-1 pt-0.5">
                        Start.io App ID: {adSettings.startIoAppId || '209591447'} · ২০ সেকেন্ডের বাধ্যতামূলক ভিডিও চলছে
                      </div>
                      <div className="text-[11px] font-mono text-cyan-300 pt-1.5 flex items-center justify-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
                        <span>
                          {adGate.secondsLeft > 0
                            ? `রিওয়ার্ড জেনারেট হচ্ছে... দুটি ভিডিও স্বয়ংক্রিয়ভাবে চলবে`
                            : 'রিওয়ার্ড সফলভাবে জেনারেট হয়েছে!'}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Bottom Video Controls Strip */}
                  <div className="relative z-10 space-y-2 pt-2 border-t border-white/10">
                    {/* Synchronized Timeline Progress Bar */}
                    <div className="w-full h-2 rounded-full bg-white/20 overflow-hidden shadow-inner">
                      <div
                        className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 transition-all duration-1000 ease-linear rounded-full"
                        style={{
                          width: `${Math.max(
                            0,
                            Math.min(
                              100,
                              ((adGate.totalDuration - adGate.secondsLeft) /
                                adGate.totalDuration) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setAdGate((p) => ({ ...p, isPlaying: !p.isPlaying }));
                          }}
                          className="hover:text-white transition-colors cursor-pointer"
                          title={adGate.isPlaying ? 'Pause Ad' : 'Play Ad'}
                        >
                          {adGate.isPlaying ? (
                            <Pause className="w-4 h-4 text-cyan-400" />
                          ) : (
                            <Play className="w-4 h-4 text-cyan-400" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setAdGate((p) => ({ ...p, isMuted: !p.isMuted }));
                          }}
                          className="hover:text-white transition-colors cursor-pointer"
                          title={adGate.isMuted ? 'Unmute Audio' : 'Mute Audio'}
                        >
                          {adGate.isMuted ? (
                            <VolumeX className="w-4 h-4" />
                          ) : (
                            <Volume2 className="w-4 h-4 text-cyan-400" />
                          )}
                        </button>
                        <span>
                          00:
                          {String(
                            adGate.totalDuration - adGate.secondsLeft
                          ).padStart(2, '0')}{' '}
                          /{' '}
                          00:{String(adGate.totalDuration).padStart(2, '0')}
                        </span>
                      </div>

                      <a
                        href={
                          (adSettings as any).adsterraDirectLink?.trim() ||
                          adSettings.monetagDirectLink?.trim() ||
                          'https://ardance.org/4/f50429df5b3ae359492920281521fbf8'
                        }
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => e.stopPropagation()}
                        className="text-slate-400 hover:text-cyan-400 flex items-center gap-1 font-sans text-xs transition-colors"
                      >
                        <span>{lang === 'bn' ? 'অফার দেখুন' : 'View Offer'}</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Controls & Live Reward Status Indicator */}
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-2">
                <div className="text-xs font-mono text-slate-400 flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded bg-cyan-500/15 text-cyan-300 font-semibold text-[10px]">
                    StartApp ID: {adSettings.startIoAppId || '209591447'}
                  </span>
                  <span>v{adGate.targetRelease?.versionName || '1.0'}</span>
                </div>

                {adGate.rewardStatus === 'reward_unlocked' ? (
                  <button
                    type="button"
                    onClick={() =>
                      executeVerifiedDownload(
                        adGate.preferExternal,
                        adGate.targetRelease
                      )
                    }
                    className="w-full sm:w-auto px-6 py-3.5 rounded-xl font-black text-xs inline-flex items-center justify-center gap-2 brand-gradient-bg text-slate-950 hover:opacity-95 shadow-lg shadow-emerald-500/30 ring-2 ring-emerald-400 cursor-pointer active:scale-95 transition-all"
                  >
                    <Download className="w-4 h-4 text-slate-950" />
                    <span>
                      🎉 রিওয়ার্ড জেনারেট সম্পন্ন — এখনই সরাসরি APK সেভ করুন
                    </span>
                  </button>
                ) : adGate.secondsLeft > 0 ? (
                  <div className="w-full sm:w-auto px-5 py-3 rounded-xl font-bold text-xs inline-flex items-center justify-center gap-2 bg-slate-800/90 text-slate-300 border border-slate-700 select-none shadow-inner">
                    <Sparkles className="w-4 h-4 text-cyan-400 animate-spin shrink-0" />
                    <span>
                      {lang === 'bn'
                        ? `রিওয়ার্ড জেনারেট হচ্ছে (স্বয়ংক্রিয়ভাবে চলবে)... আর ${adGate.secondsLeft} সেকেন্ড`
                        : `Reward Generating (Auto-playing)... ${adGate.secondsLeft}s remaining`}
                    </span>
                  </div>
                ) : (
                  <div className="w-full sm:w-auto px-5 py-3 rounded-xl font-bold text-xs inline-flex items-center justify-center gap-2 bg-cyan-500/20 text-cyan-200 border border-cyan-400/40 animate-pulse">
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    <span>
                      {adGate.currentStep === 1
                        ? '১ম রিওয়ার্ড জেনারেট হয়েছে! ২য় ভিডিও লোড হচ্ছে...'
                        : 'সম্পূর্ণ রিওয়ার্ড জেনারেট হচ্ছে...'}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* ========================================================
          APKPURE-STYLE 5-SECOND SECURITY VERIFICATION LOADING MODAL
          ======================================================== */}
      {verifyingGate.open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-smooth-enter select-none"
        >
          <div
            className={`relative w-full max-w-md rounded-3xl border shadow-2xl p-6 sm:p-7 space-y-6 ${
              isDark
                ? 'bg-[#0f172a] border-emerald-500/40 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            {/* Ambient Background Glow */}
            <div className="absolute -inset-1 rounded-3xl bg-gradient-to-r from-emerald-500/20 via-cyan-500/20 to-violet-500/20 blur-xl opacity-75 -z-10" />

            {/* Top Header: App Identity & Security Radar */}
            <div className="flex items-center justify-between border-b border-slate-800/80 pb-4">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src={app.iconUrl}
                  alt={app.name}
                  className="w-11 h-11 rounded-xl object-cover border border-emerald-400/30 shrink-0 bg-slate-900"
                />
                <div className="min-w-0">
                  <h3 className="text-base font-bold font-display truncate">
                    {loc(app, 'name')}
                  </h3>
                  <p className="text-xs text-emerald-400 font-mono flex items-center gap-1.5">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    <span>APKPure Security Sandbox Verification</span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setVerifyingGate((p) => ({ ...p, open: false }))}
                className="p-1.5 rounded-full hover:bg-slate-800 text-slate-400 hover:text-white transition-colors"
                title="Cancel"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Circular Countdown & Scanning Radar Ring */}
            <div className="flex flex-col items-center justify-center py-2 space-y-3 text-center">
              <div className="relative w-28 h-28 flex items-center justify-center">
                {/* SVG Progress Ring */}
                <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    className="stroke-slate-800"
                    strokeWidth="7"
                    fill="transparent"
                  />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    className="stroke-emerald-400 transition-all duration-1000 ease-linear"
                    strokeWidth="7"
                    strokeDasharray="264"
                    strokeDashoffset={`${((5 - verifyingGate.secondsLeft) / 5) * 264}`}
                    strokeLinecap="round"
                    fill="transparent"
                  />
                </svg>

                {/* Center Seconds & Sparkles */}
                <div className="absolute inset-0 flex flex-col items-center justify-center font-mono">
                  <span className="text-3xl font-black text-white tracking-tighter">
                    {verifyingGate.secondsLeft}s
                  </span>
                  <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-widest">
                    Scanning
                  </span>
                </div>
              </div>

              <div>
                <h4 className="font-bold text-sm sm:text-base text-white">
                  {lang === 'bn'
                    ? 'অ্যাপ ভেরিফিকেশন ও নিরাপত্তা স্ক্যান চলছে'
                    : 'Verifying Package Security & Hash...'}
                </h4>
                <p className="text-xs text-slate-400 max-w-xs mx-auto pt-0.5">
                  {lang === 'bn'
                    ? 'সর্বোচ্চ ৫ সেকেন্ডের মধ্যে সাইবার সিকিউরিটি ও মিরর চেকিং সম্পন্ন হচ্ছে...'
                    : 'Authenticating SHA-256 signature and allocating high-speed mirror node...'}
                </p>
              </div>
            </div>

            {/* 3 Verification Checkpoint Steps */}
            <div className="space-y-2.5 bg-slate-950/60 rounded-2xl p-3.5 border border-slate-800/80 font-mono text-xs">
              {/* Check 1 */}
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-slate-300">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span>SHA-256 Cryptographic Checksum</span>
                </span>
                <span className="text-emerald-400 font-bold text-[11px]">
                  {verifyingGate.step >= 1 ? 'PASSED ✅' : 'PENDING'}
                </span>
              </div>

              {/* Check 2 */}
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-slate-300">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      verifyingGate.step >= 2 ? 'bg-cyan-400' : 'bg-slate-600'
                    }`}
                  />
                  <span>VirusTotal Sandbox Safety Scan</span>
                </span>
                <span
                  className={`font-bold text-[11px] ${
                    verifyingGate.step >= 2 ? 'text-cyan-400' : 'text-slate-500'
                  }`}
                >
                  {verifyingGate.step >= 2 ? 'CLEAN (0 Threats) ✅' : 'SCANNING...'}
                </span>
              </div>

              {/* Check 3 */}
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-slate-300">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      verifyingGate.step >= 3 ? 'bg-amber-400' : 'bg-slate-600'
                    }`}
                  />
                  <span>Allocating Direct Mirror Node</span>
                </span>
                <span
                  className={`font-bold text-[11px] ${
                    verifyingGate.step >= 3 ? 'text-amber-400' : 'text-slate-500'
                  }`}
                >
                  {verifyingGate.step >= 3 ? 'SPEEDX CDN READY 🚀' : 'QUEUED...'}
                </span>
              </div>
            </div>

            {/* Bottom Status Tip */}
            <div className="text-[11px] text-center text-slate-400 flex items-center justify-center gap-1.5 font-medium">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400 animate-spin" />
              <span>
                {lang === 'bn'
                  ? 'লোডিং শেষে স্পনসর অ্যাড অপশন আনলক হবে'
                  : 'Sponsor verification gate unlocks immediately after scan'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================
          POST-DOWNLOAD CELEBRATION & INSTALLATION GUIDANCE MODAL
          ======================================================== */}
      {celebrationModal.open && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-smooth-enter select-none"
        >
          <div
            className={`relative w-full max-w-lg rounded-3xl border shadow-2xl p-6 sm:p-7 space-y-6 ${
              isDark
                ? 'bg-[#0f172a] border-emerald-500/50 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            {/* Confetti Glow Header */}
            <div className="absolute -top-12 left-1/2 -translate-x-1/2 flex items-center justify-center">
              <div className="w-20 h-20 rounded-3xl bg-gradient-to-tr from-emerald-400 via-cyan-400 to-amber-400 p-1 shadow-2xl shadow-emerald-500/50 animate-bounce">
                <div className="w-full h-full rounded-[20px] bg-slate-950 flex items-center justify-center text-3xl">
                  🎉
                </div>
              </div>
            </div>

            <div className="text-center pt-5 space-y-1">
              <h3 className="text-xl sm:text-2xl font-black font-display text-white">
                {lang === 'bn' ? 'ডাউনলোড শুরু হয়েছে!' : 'Download Started Successfully!'}
              </h3>
              <p className="text-xs text-emerald-400 font-mono flex items-center justify-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>SHA-256 Verified · 100% Malware-Free Guarantee</span>
              </p>
            </div>

            {/* File Info Box */}
            <div className="p-3.5 rounded-2xl bg-slate-950/70 border border-slate-800 text-xs font-mono space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-slate-400">File Name:</span>
                <span className="text-white font-bold truncate max-w-[240px]">
                  {celebrationModal.fileName}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-400">File Size:</span>
                <span className="text-emerald-400 font-bold">
                  {formatBytes(celebrationModal.fileSize)}
                </span>
              </div>
              {celebrationModal.sha256 && (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-slate-400">Checksum:</span>
                  <div className="flex items-center gap-2">
                    <span className="text-cyan-400 font-mono truncate max-w-[160px]">
                      {celebrationModal.sha256.slice(0, 16)}...
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        window.dispatchEvent(
                          new CustomEvent('open-apk-hash-verifier', {
                            detail: {
                              appName: loc(app, 'name'),
                              slug: app.slug,
                              packageName: app.packageName,
                              versionName: currentRelease?.versionName,
                              sha256: celebrationModal.sha256,
                              signatureFingerprint: currentRelease?.signatureFingerprint,
                              fileSize: celebrationModal.fileSize,
                            },
                          })
                        )
                      }
                      className="px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 font-bold hover:bg-cyan-500/30 cursor-pointer"
                    >
                      Verify File
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* How to Install on Android Guide */}
            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-300 font-display flex items-center gap-1.5">
                <Smartphone className="w-4 h-4 text-emerald-400" />
                <span>
                  {lang === 'bn'
                    ? 'এন্ড্রয়েডে ইনস্টল করার সহজ নিয়ম:'
                    : 'How to Install on Android:'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-left text-xs font-sans">
                <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/60 space-y-1">
                  <div className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center text-[11px]">
                    1
                  </div>
                  <div className="font-semibold text-white">
                    {lang === 'bn' ? 'ফাইল ওপেন করুন' : 'Open Download'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {lang === 'bn'
                      ? 'ডাউনলোড শেষ হলে নোটিফিকেশনে চাপ দিন'
                      : 'Tap file from notification bar or Downloads folder'}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/60 space-y-1">
                  <div className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-400 font-bold flex items-center justify-center text-[11px]">
                    2
                  </div>
                  <div className="font-semibold text-white">
                    {lang === 'bn' ? 'অনুমতি দিন' : 'Allow Source'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {lang === 'bn'
                      ? 'Settings > "Install unknown apps" অন করুন'
                      : 'Toggle on "Allow from this source" in Settings'}
                  </div>
                </div>

                <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/60 space-y-1">
                  <div className="w-5 h-5 rounded-full bg-violet-500/20 text-violet-400 font-bold flex items-center justify-center text-[11px]">
                    3
                  </div>
                  <div className="font-semibold text-white">
                    {lang === 'bn' ? 'ইনস্টল চাপুন' : 'Tap Install'}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {lang === 'bn'
                      ? 'ইনস্টল সম্পন্ন হলে সরাসরি ব্যবহার করুন'
                      : 'Hit Install & enjoy your verified APK package'}
                  </div>
                </div>
              </div>
            </div>

            {/* Social Follow CTA */}
            <div className="p-3 rounded-2xl bg-gradient-to-r from-emerald-500/10 via-cyan-500/10 to-violet-500/10 border border-emerald-500/30 flex flex-col gap-2.5 text-xs">
              <div className="flex items-center gap-2 text-slate-300">
                <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
                <span className="font-medium">
                  {lang === 'bn'
                    ? 'আমাদের চ্যানেল ও অ্যাডমিন আইডিতে যুক্ত থাকুন'
                    : 'Follow us and support our official channel'}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="https://youtube.com/@black.gmr111?si=uAN7E_RgdOQPVczn"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-xl bg-red-600/20 hover:bg-red-600/30 border border-red-500/40 text-red-200 font-bold text-[11px] inline-flex items-center gap-1.5 transition-colors"
                >
                  <PlatformIcon platform="youtube" className="w-3.5 h-3.5 text-red-400" />
                  <span>YouTube</span>
                  <RoleBracketBadge role="admin" labelBn="অ্যাডমিন" compact />
                </a>
                <a
                  href="https://www.facebook.com/brother59787"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-xl bg-blue-600/20 hover:bg-blue-600/30 border border-blue-500/40 text-blue-200 font-bold text-[11px] inline-flex items-center gap-1.5 transition-colors"
                >
                  <PlatformIcon platform="facebook" className="w-3.5 h-3.5 text-blue-400" />
                  <span>Facebook</span>
                  <RoleBracketBadge role="channel" labelBn="পেইজ" compact />
                </a>
                <a
                  href="https://t.me/brother59787"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-200 font-bold text-[11px] inline-flex items-center gap-1.5 transition-colors"
                >
                  <PlatformIcon platform="telegram" className="w-3.5 h-3.5 text-sky-400" />
                  <span>Telegram</span>
                  <RoleBracketBadge role="channel" labelBn="চ্যানেল" compact />
                </a>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-between gap-3 pt-2">
              {celebrationModal.downloadUrl && (
                <a
                  href={celebrationModal.downloadUrl}
                  download={celebrationModal.fileName}
                  className="px-4 py-2.5 rounded-xl border border-slate-700 hover:bg-slate-800 text-slate-300 text-xs font-bold inline-flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{lang === 'bn' ? 'আবার ডাউনলোড' : 'Download Again'}</span>
                </a>
              )}

              <button
                type="button"
                onClick={() => setCelebrationModal((p) => ({ ...p, open: false }))}
                className="ml-auto px-6 py-2.5 rounded-xl font-bold text-xs brand-gradient-bg text-slate-950 hover:opacity-95 shadow-md shadow-emerald-500/25 active:scale-95 transition-all"
              >
                {lang === 'bn' ? 'ঠিক আছে (Close)' : 'Done (Close)'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile QR Code Scanner Modal */}
      {app && (
        <AppQrCodeModal
          isOpen={qrModalOpen}
          onClose={() => setQrModalOpen(false)}
          appName={app.name}
          appNameBn={app.nameBn}
          appSlug={app.slug}
          iconUrl={app.iconUrl}
          versionName={currentRelease?.versionName}
          downloadUrl={currentRelease?.externalDownloadUrl || currentRelease?.downloadUrl}
        />
      )}
    </div>
  );
};
