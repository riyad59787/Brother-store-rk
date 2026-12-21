import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { FeaturedAppCard } from './FeaturedAppCard.tsx';
import {
  isTemporaryBlobUrl,
  isLocalFilesystemPath,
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
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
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
          setThumbnailUrl(data.spotlight.thumbnailUrl || '');
        } else if (apps.length > 0) {
          const initial = apps.find((a) => a.isFeatured) || apps[0];
          setSelectedSlug(initial.slug);
          setTitle(initial.name || '');
          setDescription(initial.shortDescription || '');
          setThumbnailUrl(resolveAppBannerUrl(initial) || '');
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
      setThumbnailUrl(resolveAppBannerUrl(match) || '');
    }
  };

  const handleUploadThumbnail = async (file: File) => {
    try {
      setUploading(true);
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
      if (!res.ok) throw new Error(data.error || 'Thumbnail upload failed.');

      setThumbnailUrl(data.url);
      setFeedback({
        type: 'success',
        text: `Thumbnail uploaded persistently (${data.filename}). Click Save Featured App to apply.`,
      });
    } catch (err: any) {
      setFeedback({
        type: 'error',
        text: err.message || 'Failed to upload thumbnail.',
      });
    } finally {
      setUploading(false);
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

    const trimmedThumb = thumbnailUrl.trim();
    if (isTemporaryBlobUrl(trimmedThumb) || isLocalFilesystemPath(trimmedThumb)) {
      setFeedback({
        type: 'error',
        text: 'Temporary blob: or local file paths cannot be saved. Please upload the image file or paste a permanent HTTPS / storage URL.',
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
          thumbnailUrl: trimmedThumb,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save featured app.');

      // Best-effort Firestore sync so cloud-backed views stay consistent
      if (selectedApp) {
        const cloudRes = await persistAppToCloudAndLocal({
          ...selectedApp,
          name: title.trim() || selectedApp.name,
          shortDescription:
            description.trim() || selectedApp.shortDescription || '',
          bannerUrl: trimmedThumb || resolveAppBannerUrl(selectedApp) || undefined,
          bannerKey: trimmedThumb || selectedApp.bannerKey || undefined,
          iconUrl: resolveAppIconUrl(selectedApp) || trimmedThumb || undefined,
          isFeatured: true,
          status: selectedApp.status || 'published',
        });
        const cloudNote = cloudRes.cloudSynced
          ? ' · Firestore synced'
          : ' · Saved to server database (Firestore sync requires Google admin login)';
        setFeedback({
          type: 'success',
          text: `Saved Featured App "${data.spotlight?.title || title}"${cloudNote}`,
        });
      } else {
        setFeedback({
          type: 'success',
          text: `Saved Featured App "${data.spotlight?.title || title}".`,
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
      ? 'bg-[#0B0F17] border-slate-700 text-slate-100 placeholder:text-slate-500'
      : 'bg-white border-slate-300 text-slate-900 placeholder:text-slate-400'
  }`;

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
            <h3 className="text-sm font-bold">
              Homepage Featured App Spotlight
            </h3>
            <p className="text-[11px] text-slate-400">
              Select the featured app, upload a persistent thumbnail, and preview the homepage card before saving.
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={handleClearOverride}
          disabled={saving}
          className="px-2.5 py-1.5 rounded-lg border border-slate-700 text-[11px] text-slate-300 hover:text-white inline-flex items-center gap-1 cursor-pointer disabled:opacity-50"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset Default</span>
        </button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-xs text-slate-400 py-4">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Loading featured spotlight settings...</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {/* Controls */}
          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold mb-1">Featured App</label>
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

            <div>
              <label className="block font-semibold mb-1">Title</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Free Fire Windows"
                className={inputClass}
              />
            </div>

            <div>
              <label className="block font-semibold mb-1">Description</label>
              <textarea
                rows={2}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Short description shown directly below the app name"
                className={inputClass}
              />
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1">
                <label className="font-semibold">
                  Featured Thumbnail URL (persistent storage)
                </label>
                <label className="cursor-pointer px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/30 font-bold text-[11px] inline-flex items-center gap-1">
                  {uploading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Upload className="w-3 h-3" />
                  )}
                  <span>{uploading ? 'Uploading...' : 'Upload Image'}</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    disabled={uploading}
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleUploadThumbnail(file);
                      e.target.value = '';
                    }}
                  />
                </label>
              </div>
              <input
                type="text"
                value={thumbnailUrl}
                onChange={(e) => setThumbnailUrl(e.target.value)}
                placeholder="/api/media/... or https://..."
                className={`${inputClass} font-mono`}
              />
            </div>

            {feedback && (
              <div
                className={`p-2.5 rounded-lg border text-[11px] flex items-start gap-2 ${
                  feedback.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/35 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/35 text-rose-300'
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
              disabled={saving || uploading}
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
            <div className="text-[11px] font-mono uppercase tracking-wider text-cyan-400">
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
              bannerUrl={thumbnailUrl || resolveAppBannerUrl(selectedApp)}
              iconUrl={
                resolveAppIconUrl(selectedApp) ||
                thumbnailUrl ||
                null
              }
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
