import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RotateCcw,
  Image as ImageIcon,
  Square,
  X,
} from 'lucide-react';
import { FeaturedAppCard } from './FeaturedAppCard.tsx';
import {
  isTemporaryBlobUrl,
  isLocalFilesystemPath,
  normalizeAppImageUrl,
  resolveAppBannerUrl,
  resolveAppIconUrl,
} from '../utils/imageUrl.ts';
import { persistAppToCloudAndLocal } from '../services/appPersistence.ts';

interface FeaturedSpotlightEditorProps {
  apps: any[];
  adminFetch: (url: string, init?: RequestInit) => Promise<Response>;
  isDark?: boolean;
  onSaved?: () => void;
}

export const FeaturedSpotlightEditor: React.FC<FeaturedSpotlightEditorProps> = ({
  apps,
  adminFetch,
  isDark = true,
  onSaved,
}) => {
  const [selectedSlug, setSelectedSlug] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingTarget, setUploadingTarget] = useState<'logo' | 'banner' | null>(null);
  const [feedback, setFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  const selectedApp = apps.find((a) => a.slug === selectedSlug) || null;

  useEffect(() => {
    let active = true;
    async function loadSpotlight() {
      try {
        setLoading(true);
        const res = await fetch('/api/featured-spotlight');
        if (!res.ok) return;
        const data = await res.json();
        if (!active) return;
        if (data?.spotlight?.appSlug) {
          setSelectedSlug(data.spotlight.appSlug);
          setTitle(data.spotlight.title || '');
          setDescription(data.spotlight.description || '');
          setLogoUrl(data.spotlight.logoUrl || '');
          setBannerUrl(
            data.spotlight.bannerUrl || data.spotlight.thumbnailUrl || ''
          );
        } else if (apps.length > 0) {
          const initial = apps.find((a) => a.isFeatured) || apps[0];
          setSelectedSlug(initial.slug);
          setTitle(initial.name || '');
          setDescription(initial.shortDescription || '');
          setLogoUrl(resolveAppIconUrl(initial) || '');
          setBannerUrl(resolveAppBannerUrl(initial) || '');
        }
      } catch {
        // Keep form usable even if spotlight endpoint has not been configured yet
      } finally {
        if (active) setLoading(false);
      }
    }
    loadSpotlight();
    return () => {
      active = false;
    };
  }, [apps.length]);

  const handleSelectApp = (slug: string) => {
    setSelectedSlug(slug);
    setFeedback(null);
    const match = apps.find((a) => a.slug === slug);
    if (match) {
      setTitle(match.name || '');
      setDescription(match.shortDescription || '');
      setLogoUrl(resolveAppIconUrl(match) || '');
      setBannerUrl(resolveAppBannerUrl(match) || '');
    }
  };

  const handleUploadAsset = async (file: File, target: 'logo' | 'banner') => {
    try {
      setUploadingTarget(target);
      setFeedback(null);
      const dataBase64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await adminFetch('/api/admin/upload-media', {
        method: 'POST',
        body: JSON.stringify({
          filename: file.name,
          dataBase64,
          mediaType: 'image',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(
          data.error ||
            `Failed to upload ${target === 'logo' ? 'logo' : 'banner'}.`
        );
      }

      if (target === 'logo') {
        setLogoUrl(data.url);
        setFeedback({
          type: 'success',
          text: `Logo uploaded (${data.filename}). Click Save Featured App to apply.`,
        });
      } else {
        setBannerUrl(data.url);
        setFeedback({
          type: 'success',
          text: `Banner uploaded (${data.filename}). Click Save Featured App to apply.`,
        });
      }
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.message || `Failed to upload ${target}.`,
      });
    } finally {
      setUploadingTarget(null);
    }
  };

  const handleSave = async () => {
    setFeedback(null);
    if (!selectedSlug) {
      setFeedback({
        type: 'error',
        text: 'Please choose a featured app first.',
      });
      return;
    }

    const trimmedLogo = logoUrl.trim();
    const trimmedBanner = bannerUrl.trim();

    if (isTemporaryBlobUrl(trimmedLogo) || isLocalFilesystemPath(trimmedLogo)) {
      setFeedback({
        type: 'error',
        text: 'Featured Logo cannot use a temporary blob: or local file path. Please upload the logo image or paste a permanent HTTPS / storage URL.',
      });
      return;
    }

    if (isTemporaryBlobUrl(trimmedBanner) || isLocalFilesystemPath(trimmedBanner)) {
      setFeedback({
        type: 'error',
        text: 'Featured Banner cannot use a temporary blob: or local file path. Please upload the banner image or paste a permanent HTTPS / storage URL.',
      });
      return;
    }

    try {
      setSaving(true);
      const res = await adminFetch('/api/admin/featured-spotlight', {
        method: 'PUT',
        body: JSON.stringify({
          appId: selectedApp?.id ?? null,
          appSlug: selectedSlug,
          title: title.trim() || selectedApp?.name || selectedSlug,
          description:
            description.trim() || selectedApp?.shortDescription || '',
          logoUrl: trimmedLogo,
          bannerUrl: trimmedBanner,
          thumbnailUrl: trimmedBanner,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save featured app.');

      // Best-effort Firestore sync so cloud-backed views stay consistent
      if (selectedApp) {
        const finalLogo = trimmedLogo || resolveAppIconUrl(selectedApp) || undefined;
        const finalBanner =
          trimmedBanner || resolveAppBannerUrl(selectedApp) || undefined;
        const cloudRes = await persistAppToCloudAndLocal({
          ...selectedApp,
          name: title.trim() || selectedApp.name,
          shortDescription:
            description.trim() || selectedApp.shortDescription || '',
          iconUrl: finalLogo,
          iconKey: finalLogo || selectedApp.iconKey,
          bannerUrl: finalBanner,
          bannerKey: finalBanner || selectedApp.bannerKey,
          isFeatured: true,
          status: selectedApp.status || 'published',
        });
        const cloudNote = cloudRes.cloudSynced
          ? ' · Firestore synced'
          : ' · Saved to server database (Firestore sync requires Google admin login)';
        setFeedback({
          type: 'success',
          text: `Saved Featured App "${data.spotlight?.title || title}" with separate Logo & Banner${cloudNote}`,
        });
      } else {
        setFeedback({
          type: 'success',
          text: `Saved Featured App "${data.spotlight?.title || title}" with separate Logo & Banner.`,
        });
      }

      window.dispatchEvent(new CustomEvent('brother-store:refresh-apps'));
      onSaved?.();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.message || 'Unable to save featured spotlight.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleClearOverride = async () => {
    try {
      setSaving(true);
      setFeedback(null);
      const res = await adminFetch('/api/admin/featured-spotlight', {
        method: 'PUT',
        body: JSON.stringify({ appSlug: '' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reset spotlight.');
      window.dispatchEvent(new CustomEvent('brother-store:refresh-apps'));
      setFeedback({
        type: 'success',
        text: 'Cleared manual spotlight override. Homepage now shows default featured releases.',
      });
      onSaved?.();
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.message || 'Failed to clear override.',
      });
    } finally {
      setSaving(false);
    }
  };

  const inputClass = `w-full px-3 py-2 rounded-lg border text-xs ${
    isDark
      ? 'bg-[#0B0F17] border-slate-700 text-slate-100 placeholder:text-slate-400'
      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-500'
  }`;

  const mutedText = isDark ? 'text-slate-300' : 'text-slate-600';
  const labelText = isDark ? 'text-slate-100' : 'text-slate-900';
  const sectionCard = isDark
    ? 'bg-[#0B1020] border-slate-700/80'
    : 'bg-slate-50 border-slate-200';

  const safeLogoPreview = normalizeAppImageUrl(logoUrl);
  const safeBannerPreview = normalizeAppImageUrl(bannerUrl);

  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 space-y-4 ${
        isDark
          ? 'bg-[#111726] border-violet-500/35 text-slate-100'
          : 'bg-white border-indigo-200 text-slate-900 shadow-sm'
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-violet-500/20 border border-violet-400/40 flex items-center justify-center text-cyan-300">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h3 className={`text-sm font-bold ${labelText}`}>
              Homepage Featured App Spotlight (Logo &amp; Banner আলাদা)
            </h3>
            <p className={`text-[11px] ${mutedText}`}>
              Choose the featured app and upload the square <strong>Logo</strong> and wide <strong>Banner</strong> separately, then preview before saving.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClearOverride}
          disabled={saving || Boolean(uploadingTarget)}
          className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-medium inline-flex items-center gap-1 cursor-pointer disabled:opacity-50 ${
            isDark
              ? 'border-slate-600 text-slate-200 hover:bg-slate-800 hover:text-white'
              : 'border-slate-300 text-slate-700 hover:bg-slate-100 hover:text-slate-950'
          }`}
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset Default</span>
        </button>
      </div>

      {loading ? (
        <div className={`flex items-center gap-2 text-xs py-4 ${mutedText}`}>
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading featured spotlight settings...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {/* Controls */}
          <div className="space-y-3 text-xs">
            <div>
              <label className={`block font-semibold mb-1 ${labelText}`}>
                Featured App
              </label>
              <select
                value={selectedSlug}
                onChange={(e) => handleSelectApp(e.target.value)}
                className={inputClass}
              >
                <option value="">-- Choose an app --</option>
                {apps.map((a) => (
                  <option key={a.id || a.slug} value={a.slug}>
                    {a.name} ({a.status || 'published'})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className={`block font-semibold mb-1 ${labelText}`}>
                  Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Free Fire Windows"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={`block font-semibold mb-1 ${labelText}`}>
                  Description
                </label>
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Shown below the app name"
                  className={inputClass}
                />
              </div>
            </div>

            {/* 1. SEPARATE FEATURED LOGO / APP ICON SECTION */}
            <div className={`p-3 rounded-xl border space-y-2 ${sectionCard}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Square className="w-3.5 h-3.5 text-cyan-400" />
                  <span className={`font-bold text-xs ${labelText}`}>
                    1. Featured Logo / Icon (ছোট লোগো)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {logoUrl && (
                    <button
                      type="button"
                      onClick={() => setLogoUrl('')}
                      className={`p-1 rounded-md border text-[10px] cursor-pointer ${
                        isDark
                          ? 'border-slate-600 text-slate-300 hover:text-white hover:bg-slate-800'
                          : 'border-slate-300 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                      }`}
                      title="Clear logo URL"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  <label className="cursor-pointer px-2.5 py-1 rounded-lg bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 hover:bg-cyan-500/30 font-bold text-[11px] inline-flex items-center gap-1">
                    {uploadingTarget === 'logo' ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Upload className="w-3 h-3" />
                    )}
                    <span>
                      {uploadingTarget === 'logo' ? 'Uploading...' : 'Upload Logo'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={Boolean(uploadingTarget)}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadAsset(file, 'logo');
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div
                  className={`w-12 h-12 rounded-xl border shrink-0 overflow-hidden flex items-center justify-center p-1 ${
                    isDark
                      ? 'bg-[#070B16] border-cyan-500/40'
                      : 'bg-white border-slate-300'
                  }`}
                >
                  {safeLogoPreview ? (
                    <img
                      src={safeLogoPreview}
                      alt="Logo preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain rounded-lg"
                    />
                  ) : (
                    <Square className="w-5 h-5 text-slate-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <input
                    type="text"
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    placeholder="Square logo URL (/api/media/... or https://...)"
                    className={`${inputClass} font-mono`}
                  />
                  <div className={`text-[10px] ${mutedText}`}>
                    Recommended: square icon (1:1, e.g. 512×512 PNG/WebP).
                  </div>
                </div>
              </div>
            </div>

            {/* 2. SEPARATE FEATURED BANNER / COVER SECTION */}
            <div className={`p-3 rounded-xl border space-y-2 ${sectionCard}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <ImageIcon className="w-3.5 h-3.5 text-violet-400" />
                  <span className={`font-bold text-xs ${labelText}`}>
                    2. Featured Banner / Cover (বড় ব্যানার)
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  {bannerUrl && (
                    <button
                      type="button"
                      onClick={() => setBannerUrl('')}
                      className={`p-1 rounded-md border text-[10px] cursor-pointer ${
                        isDark
                          ? 'border-slate-600 text-slate-300 hover:text-white hover:bg-slate-800'
                          : 'border-slate-300 text-slate-600 hover:text-slate-900 hover:bg-slate-200'
                      }`}
                      title="Clear banner URL"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                  <label className="cursor-pointer px-2.5 py-1 rounded-lg bg-violet-500/20 border border-violet-400/50 text-violet-200 hover:bg-violet-500/30 font-bold text-[11px] inline-flex items-center gap-1">
                    {uploadingTarget === 'banner' ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Upload className="w-3 h-3" />
                    )}
                    <span>
                      {uploadingTarget === 'banner' ? 'Uploading...' : 'Upload Banner'}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={Boolean(uploadingTarget)}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleUploadAsset(file, 'banner');
                        e.target.value = '';
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                <div
                  className={`w-20 h-12 rounded-xl border shrink-0 overflow-hidden flex items-center justify-center ${
                    isDark
                      ? 'bg-[#070B16] border-violet-500/40'
                      : 'bg-white border-slate-300'
                  }`}
                >
                  {safeBannerPreview ? (
                    <img
                      src={safeBannerPreview}
                      alt="Banner preview"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ImageIcon className="w-5 h-5 text-slate-400" />
                  )}
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <input
                    type="text"
                    value={bannerUrl}
                    onChange={(e) => setBannerUrl(e.target.value)}
                    placeholder="Wide banner URL (/api/media/... or https://...)"
                    className={`${inputClass} font-mono`}
                  />
                  <div className={`text-[10px] ${mutedText}`}>
                    Recommended: landscape image (16:9, e.g. 1280×720 JPG/WebP).
                  </div>
                </div>
              </div>
            </div>

            {feedback && (
              <div
                className={`p-2.5 rounded-lg border text-[11px] flex items-start gap-2 ${
                  feedback.type === 'success'
                    ? isDark
                      ? 'bg-emerald-500/15 border-emerald-400/40 text-emerald-200'
                      : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                    : isDark
                    ? 'bg-rose-500/15 border-rose-400/40 text-rose-200'
                    : 'bg-rose-50 border-rose-300 text-rose-800'
                }`}
              >
                {feedback.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                )}
                <span>{feedback.text}</span>
              </div>
            )}

            <button
              type="button"
              onClick={handleSave}
              disabled={saving || Boolean(uploadingTarget)}
              className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {saving ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <CheckCircle2 className="w-3.5 h-3.5" />
              )}
              <span>{saving ? 'Saving...' : 'Save Featured App'}</span>
            </button>
          </div>

          {/* Live Preview */}
          <div className="space-y-1.5">
            <div className={`text-[11px] font-mono uppercase tracking-wider font-semibold ${isDark ? 'text-cyan-300' : 'text-indigo-700'}`}>
              Live Homepage Card Preview
            </div>
            <FeaturedAppCard
              id={selectedApp?.id || 'preview'}
              slug={selectedSlug}
              name={title || selectedApp?.name || 'Featured App'}
              description={
                description ||
                selectedApp?.shortDescription ||
                'Add a short description to display below the app name.'
              }
              bannerUrl={bannerUrl || resolveAppBannerUrl(selectedApp)}
              iconUrl={logoUrl || resolveAppIconUrl(selectedApp) || null}
              badgeLabel="Featured"
              ctaLabel="Download APK"
              previewMode
            />
          </div>
        </div>
      )}
    </div>
  );
};
