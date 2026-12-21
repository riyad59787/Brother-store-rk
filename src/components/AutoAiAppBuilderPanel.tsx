import React, { useEffect, useRef, useState } from 'react';
import {
  Sparkles,
  Loader2,
  Globe,
  AlertTriangle,
  CheckCircle2,
  Link2,
  ShieldCheck,
  Image as ImageIcon,
  Upload,
  CloudDownload,
  Plus,
  Trash2,
  Save,
  Send,
  History,
  Info,
  X,
  RefreshCw,
} from 'lucide-react';
import { persistAppToCloudAndLocal } from '../services/appPersistence.ts';
import { isTemporaryBlobUrl } from '../utils/imageUrl.ts';

interface CategoryOption {
  id: number;
  name: string;
  slug?: string;
}

interface DeveloperOption {
  id: number;
  name: string;
}

interface VersionRow {
  versionName: string;
  releaseDate: string;
  fileSize: string;
  fileSizeBytes: number | null;
  changelog: string;
  minimumRequirements: string;
  manualDownloadUrl: string;
}

interface ExtractedPayload {
  sourceUrl: string;
  versionHistoryUrl: string | null;
  appName: string | null;
  packageName: string | null;
  iconUrl: string | null;
  shortDescription: string | null;
  fullDescription: string | null;
  features: string[];
  category: string | null;
  appType: 'app' | 'game';
  developerName: string | null;
  latestVersion: string | null;
  versionHistory: Array<{
    versionName: string;
    releaseDate: string | null;
    fileSize: string | null;
    fileSizeBytes: number | null;
    changelog: string | null;
    minimumRequirements: string | null;
  }>;
  fileSize: string | null;
  fileSizeMb: number | null;
  releaseDate: string | null;
  lastUpdatedDate: string | null;
  operatingSystem: string | null;
  minimumRequirements: string | null;
  screenshots: string[];
  changelog: string | null;
  missingFields: string[];
  aiModel: string;
  fetchedAt: string;
  notes: string[];
}

interface AutoAiAppBuilderPanelProps {
  adminFetch: (url: string, options?: RequestInit) => Promise<Response>;
  categories: CategoryOption[];
  developers: DeveloperOption[];
  isDark: boolean;
  onSaved: (app: any, status: 'draft' | 'published') => void;
}

const FETCH_STEPS = [
  'Validating URL and fetching app details page',
  'Checking same-origin version history page',
  'Organizing verified facts with Gemini AI',
  'Preparing editable preview',
];

function isAlreadyStoredUrl(url: string): boolean {
  const trimmed = url.trim();
  return (
    trimmed.startsWith('/api/media/') ||
    trimmed.startsWith('/images/') ||
    trimmed.includes('amazonaws.com') ||
    trimmed.includes('firebasestorage.googleapis.com')
  );
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

function parseFileSizeMb(text: string): string {
  const match = text.match(/(\d+(?:\.\d+)?)\s*(gb|mb|kb)/i);
  if (!match) return '';
  const num = Number(match[1]);
  if (!Number.isFinite(num) || num <= 0) return '';
  const unit = match[2].toLowerCase();
  if (unit === 'gb') return (num * 1024).toFixed(1);
  if (unit === 'kb') return Math.max(0.1, num / 1024).toFixed(2);
  return num.toFixed(1);
}

function parseFileSizeBytes(text: string): number | null {
  const match = text.match(/(\d+(?:\.\d+)?)\s*(gb|mb|kb|bytes?)/i);
  if (!match) return null;
  const num = Number(match[1]);
  if (!Number.isFinite(num) || num <= 0) return null;
  const unit = match[2].toLowerCase();
  if (unit === 'gb') return Math.round(num * 1024 * 1024 * 1024);
  if (unit === 'mb') return Math.round(num * 1024 * 1024);
  if (unit === 'kb') return Math.round(num * 1024);
  return Math.round(num);
}

function matchCategoryId(
  extractedCategory: string | null,
  categories: CategoryOption[]
): number {
  if (!categories.length) return 1;
  if (!extractedCategory) return categories[0].id;
  const needle = extractedCategory.toLowerCase();
  const exact = categories.find(
    (c) =>
      c.name.toLowerCase() === needle ||
      (c.slug && c.slug.toLowerCase() === needle)
  );
  if (exact) return exact.id;
  const partial = categories.find(
    (c) =>
      needle.includes(c.name.toLowerCase()) ||
      c.name.toLowerCase().includes(needle)
  );
  return partial ? partial.id : categories[0].id;
}

function matchDeveloperId(
  extractedDev: string | null,
  developers: DeveloperOption[]
): number {
  if (!developers.length) return 1;
  if (!extractedDev) return developers[0].id;
  const needle = extractedDev.toLowerCase();
  const match = developers.find(
    (d) =>
      d.name.toLowerCase() === needle ||
      needle.includes(d.name.toLowerCase()) ||
      d.name.toLowerCase().includes(needle)
  );
  return match ? match.id : developers[0].id;
}

export const AutoAiAppBuilderPanel: React.FC<AutoAiAppBuilderPanelProps> = ({
  adminFetch,
  categories,
  developers,
  isDark,
  onSaved,
}) => {
  const [sourceUrl, setSourceUrl] = useState('');
  const [isFetching, setIsFetching] = useState(false);
  const [fetchStepIndex, setFetchStepIndex] = useState(0);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [extractedMeta, setExtractedMeta] = useState<{
    sourceUrl: string;
    versionHistoryUrl: string | null;
    fetchedAt: string;
    aiModel: string;
    missingFields: string[];
    notes: string[];
    categoryHint: string | null;
  } | null>(null);

  // Track draft ID saved ONLY within this session so re-saving updates that draft
  // without ever touching existing catalog records.
  const [sessionAppId, setSessionAppId] = useState<number | null>(null);
  const [sessionSavedStatus, setSessionSavedStatus] = useState<
    'draft' | 'published' | null
  >(null);

  // Editable App Details
  const [appName, setAppName] = useState('');
  const [packageName, setPackageName] = useState('');
  const [appType, setAppType] = useState<'app' | 'game'>('app');
  const [categoryId, setCategoryId] = useState<number>(categories[0]?.id || 1);
  const [categoryLabel, setCategoryLabel] = useState('');
  const [developerId, setDeveloperId] = useState<number>(developers[0]?.id || 1);
  const [developerName, setDeveloperName] = useState('');
  const [shortDescription, setShortDescription] = useState('');
  const [fullDescription, setFullDescription] = useState('');
  const [features, setFeatures] = useState<string[]>([]);
  const [newFeatureText, setNewFeatureText] = useState('');
  const [latestVersion, setLatestVersion] = useState('');
  const [fileSizeText, setFileSizeText] = useState('');
  const [fileSizeMb, setFileSizeMb] = useState('');
  const [releaseDate, setReleaseDate] = useState('');
  const [lastUpdatedDate, setLastUpdatedDate] = useState('');
  const [operatingSystem, setOperatingSystem] = useState('');
  const [minimumRequirements, setMinimumRequirements] = useState('');
  const [changelog, setChangelog] = useState('');
  const [isFeatured, setIsFeatured] = useState(false);

  // Media fields
  const [iconUrl, setIconUrl] = useState('');
  const [bannerUrl, setBannerUrl] = useState('');
  const [screenshots, setScreenshots] = useState<string[]>([]);
  const [newScreenshotUrl, setNewScreenshotUrl] = useState('');
  const [importingKey, setImportingKey] = useState<string | null>(null);
  const [isImportingAll, setIsImportingAll] = useState(false);
  const [isUploadingIcon, setIsUploadingIcon] = useState(false);
  const [isUploadingShot, setIsUploadingShot] = useState(false);

  // Manual download links — NEVER auto-filled or overwritten on re-fetch
  const [mainDownloadUrl, setMainDownloadUrl] = useState('');
  const [versionHistory, setVersionHistory] = useState<VersionRow[]>([]);

  // Feedback state
  const [isSaving, setIsSaving] = useState(false);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(true);

  const stepTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (stepTimerRef.current) window.clearInterval(stepTimerRef.current);
    };
  }, []);

  const surfaceClass = isDark
    ? 'bg-[#0D1320]/95 border-slate-800 text-slate-100'
    : 'bg-white border-slate-200 text-slate-900 shadow-sm';
  const innerCardClass = isDark
    ? 'bg-[#111726] border-slate-800/90 text-slate-100'
    : 'bg-slate-50 border-slate-200 text-slate-900';
  const labelClass = isDark
    ? 'block text-xs font-semibold text-slate-200 mb-1.5'
    : 'block text-xs font-semibold text-slate-800 mb-1.5';
  const subtleTextClass = isDark ? 'text-slate-400' : 'text-slate-600';
  const inputClass = isDark
    ? 'w-full rounded-xl border border-slate-700 bg-[#0A0F1B] px-3 py-2 text-sm text-slate-100 placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20'
    : 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-500/20';

  const handleAutoFetch = async () => {
    const trimmed = sourceUrl.trim();
    if (!trimmed) {
      setFetchError('Please enter an app details page URL before fetching.');
      return;
    }

    setFetchError(null);
    setActionError(null);
    setActionMessage(null);
    setIsFetching(true);
    setFetchStepIndex(0);

    if (stepTimerRef.current) window.clearInterval(stepTimerRef.current);
    stepTimerRef.current = window.setInterval(() => {
      setFetchStepIndex((prev) => (prev < FETCH_STEPS.length - 1 ? prev + 1 : prev));
    }, 2200);

    try {
      const res = await adminFetch('/api/admin/auto-ai-app-builder/extract', {
        method: 'POST',
        body: JSON.stringify({ url: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(
          data?.error ||
            'Could not extract app details from this URL. Try another page or enter details manually.'
        );
      }

      const ex: ExtractedPayload = data.extracted;
      setFetchStepIndex(FETCH_STEPS.length - 1);
      setShowEditor(true);

      // Populate extracted metadata without touching mainDownloadUrl
      setAppName(ex.appName || '');
      setPackageName(ex.packageName || '');
      setAppType(ex.appType === 'game' ? 'game' : 'app');
      setCategoryLabel(ex.category || '');
      setCategoryId(matchCategoryId(ex.category, categories));
      setDeveloperName(ex.developerName || '');
      setDeveloperId(matchDeveloperId(ex.developerName, developers));
      setShortDescription(ex.shortDescription || '');
      setFullDescription(ex.fullDescription || '');
      setFeatures(Array.isArray(ex.features) ? ex.features : []);
      setLatestVersion(ex.latestVersion || '');
      setFileSizeText(ex.fileSize || '');
      setFileSizeMb(
        ex.fileSizeMb && ex.fileSizeMb > 0
          ? String(ex.fileSizeMb)
          : ex.fileSize
          ? parseFileSizeMb(ex.fileSize)
          : ''
      );
      setReleaseDate(ex.releaseDate || '');
      setLastUpdatedDate(ex.lastUpdatedDate || '');
      setOperatingSystem(ex.operatingSystem || '');
      setMinimumRequirements(ex.minimumRequirements || '');
      setChangelog(ex.changelog || '');
      setIconUrl(ex.iconUrl && !isTemporaryBlobUrl(ex.iconUrl) ? ex.iconUrl : '');
      const cleanShots = Array.isArray(ex.screenshots)
        ? ex.screenshots.filter((s) => s && !isTemporaryBlobUrl(s))
        : [];
      setScreenshots(cleanShots);
      setBannerUrl(cleanShots[0] || ex.iconUrl || '');

      // Preserve any manual download links already entered by version name
      setVersionHistory((prevRows) => {
        const manualLinkMap = new Map<string, string>();
        const customRowsWithLinks: VersionRow[] = [];

        prevRows.forEach((row) => {
          const key = row.versionName.trim().toLowerCase();
          if (row.manualDownloadUrl.trim() && key) {
            manualLinkMap.set(key, row.manualDownloadUrl.trim());
          }
        });

        const incomingRows: VersionRow[] = Array.isArray(ex.versionHistory)
          ? ex.versionHistory
              .filter((v) => v && v.versionName && v.versionName.trim())
              .map((v) => {
                const vKey = v.versionName.trim().toLowerCase();
                return {
                  versionName: v.versionName.trim(),
                  releaseDate: v.releaseDate || '',
                  fileSize: v.fileSize || '',
                  fileSizeBytes: v.fileSizeBytes || null,
                  changelog: v.changelog || '',
                  minimumRequirements: v.minimumRequirements || '',
                  manualDownloadUrl: manualLinkMap.get(vKey) || '',
                };
              })
          : [];

        const incomingKeys = new Set(
          incomingRows.map((r) => r.versionName.trim().toLowerCase())
        );

        prevRows.forEach((row) => {
          const key = row.versionName.trim().toLowerCase();
          if (row.manualDownloadUrl.trim() && key && !incomingKeys.has(key)) {
            customRowsWithLinks.push(row);
          }
        });

        return [...incomingRows, ...customRowsWithLinks];
      });

      setExtractedMeta({
        sourceUrl: ex.sourceUrl,
        versionHistoryUrl: ex.versionHistoryUrl,
        fetchedAt: ex.fetchedAt,
        aiModel: ex.aiModel,
        missingFields: Array.isArray(ex.missingFields) ? ex.missingFields : [],
        notes: Array.isArray(ex.notes) ? ex.notes : [],
        categoryHint: ex.category,
      });

      setActionMessage(
        'App details extracted successfully. Review the fields below, import images if needed, and enter your manual download link(s).'
      );
    } catch (err: any) {
      setFetchError(
        err?.message ||
          'Unable to fetch app details. You can try another URL or enter the details manually below.'
      );
    } finally {
      if (stepTimerRef.current) {
        window.clearInterval(stepTimerRef.current);
        stepTimerRef.current = null;
      }
      setIsFetching(false);
    }
  };

  const handleImportSingleImage = async (
    targetUrl: string,
    key: string,
    onDone: (storedUrl: string) => void
  ) => {
    const clean = targetUrl.trim();
    if (!clean) return;
    if (isTemporaryBlobUrl(clean)) {
      setActionError('Temporary blob: URLs cannot be imported. Please upload an image file.');
      return;
    }
    if (isAlreadyStoredUrl(clean)) {
      setActionMessage('This image is already saved in persistent storage.');
      return;
    }

    setImportingKey(key);
    setActionError(null);
    try {
      const res = await adminFetch('/api/admin/auto-ai-app-builder/import-image', {
        method: 'POST',
        body: JSON.stringify({ imageUrl: clean }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.url) {
        throw new Error(data?.error || 'Could not import this image.');
      }
      onDone(data.url);
      setActionMessage('Image imported and saved to persistent storage.');
    } catch (err: any) {
      setActionError(err?.message || 'Failed to import image.');
    } finally {
      setImportingKey(null);
    }
  };

  const handleImportAllImages = async () => {
    setIsImportingAll(true);
    setActionError(null);
    let importedCount = 0;
    const failures: string[] = [];

    try {
      if (iconUrl.trim() && !isAlreadyStoredUrl(iconUrl) && !isTemporaryBlobUrl(iconUrl)) {
        try {
          const res = await adminFetch('/api/admin/auto-ai-app-builder/import-image', {
            method: 'POST',
            body: JSON.stringify({ imageUrl: iconUrl.trim() }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data?.url) {
            setIconUrl(data.url);
            if (!bannerUrl || bannerUrl === iconUrl) setBannerUrl(data.url);
            importedCount += 1;
          } else {
            failures.push('App icon');
          }
        } catch {
          failures.push('App icon');
        }
      }

      const nextShots = [...screenshots];
      for (let i = 0; i < nextShots.length; i++) {
        const shot = nextShots[i];
        if (!shot || isAlreadyStoredUrl(shot) || isTemporaryBlobUrl(shot)) continue;
        try {
          const res = await adminFetch('/api/admin/auto-ai-app-builder/import-image', {
            method: 'POST',
            body: JSON.stringify({ imageUrl: shot.trim() }),
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data?.url) {
            if (bannerUrl === shot) setBannerUrl(data.url);
            nextShots[i] = data.url;
            importedCount += 1;
          } else {
            failures.push(`Screenshot ${i + 1}`);
          }
        } catch {
          failures.push(`Screenshot ${i + 1}`);
        }
      }
      setScreenshots(nextShots);

      if (failures.length > 0) {
        setActionError(
          `Imported ${importedCount} image(s). Could not import: ${failures.join(', ')}. You can upload replacement files manually.`
        );
      } else if (importedCount > 0) {
        setActionMessage(`Imported ${importedCount} image(s) into persistent storage.`);
      } else {
        setActionMessage('All images are already in persistent storage.');
      }
    } finally {
      setIsImportingAll(false);
    }
  };

  const uploadLocalImageFile = async (
    file: File,
    onDone: (storedUrl: string) => void,
    setLoading: (val: boolean) => void
  ) => {
    setLoading(true);
    setActionError(null);
    try {
      const dataUrl = await readFileAsDataUrl(file);
      const res = await adminFetch('/api/admin/upload-media', {
        method: 'POST',
        body: JSON.stringify({
          filename: file.name,
          dataBase64: dataUrl,
          mediaType: file.type || 'image/png',
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.url) {
        throw new Error(data?.error || 'Image upload failed.');
      }
      onDone(data.url);
      setActionMessage('Image uploaded to persistent storage.');
    } catch (err: any) {
      setActionError(err?.message || 'Failed to upload image file.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddFeature = () => {
    const clean = newFeatureText.trim();
    if (!clean) return;
    setFeatures((prev) => [...prev, clean]);
    setNewFeatureText('');
  };

  const handleAddScreenshotUrl = () => {
    const clean = newScreenshotUrl.trim();
    if (!clean) return;
    if (isTemporaryBlobUrl(clean)) {
      setActionError('Temporary blob: URLs cannot be saved. Please upload a file or enter a direct image URL.');
      return;
    }
    if (!clean.startsWith('https://') && !clean.startsWith('http://') && !clean.startsWith('/')) {
      setActionError('Screenshot URL must start with https://, http://, or /.');
      return;
    }
    setScreenshots((prev) => [...prev, clean]);
    if (!bannerUrl) setBannerUrl(clean);
    setNewScreenshotUrl('');
    setActionError(null);
  };

  const handleAddVersionRow = () => {
    setVersionHistory((prev) => [
      ...prev,
      {
        versionName: '',
        releaseDate: '',
        fileSize: '',
        fileSizeBytes: null,
        changelog: '',
        minimumRequirements: '',
        manualDownloadUrl: '',
      },
    ]);
  };

  const updateVersionRow = (index: number, patch: Partial<VersionRow>) => {
    setVersionHistory((prev) =>
      prev.map((row, idx) => {
        if (idx !== index) return row;
        const next = { ...row, ...patch };
        if (patch.fileSize !== undefined) {
          next.fileSizeBytes = parseFileSizeBytes(patch.fileSize);
        }
        return next;
      })
    );
  };

  const handleResetBuilder = () => {
    setSessionAppId(null);
    setSessionSavedStatus(null);
    setSourceUrl('');
    setExtractedMeta(null);
    setFetchError(null);
    setActionError(null);
    setActionMessage(null);
    setAppName('');
    setPackageName('');
    setAppType('app');
    setCategoryId(categories[0]?.id || 1);
    setCategoryLabel('');
    setDeveloperId(developers[0]?.id || 1);
    setDeveloperName('');
    setShortDescription('');
    setFullDescription('');
    setFeatures([]);
    setLatestVersion('');
    setFileSizeText('');
    setFileSizeMb('');
    setReleaseDate('');
    setLastUpdatedDate('');
    setOperatingSystem('');
    setMinimumRequirements('');
    setChangelog('');
    setIsFeatured(false);
    setIconUrl('');
    setBannerUrl('');
    setScreenshots([]);
    setMainDownloadUrl('');
    setVersionHistory([]);
  };

  const handleSave = async (targetStatus: 'draft' | 'published') => {
    setActionError(null);
    setActionMessage(null);

    if (!appName.trim()) {
      setActionError('App Name is required before saving.');
      return;
    }

    if (
      mainDownloadUrl.trim() &&
      !mainDownloadUrl.trim().startsWith('https://') &&
      !mainDownloadUrl.trim().startsWith('http://')
    ) {
      setActionError('Main Download Link must start with https:// or http://.');
      return;
    }

    if (isTemporaryBlobUrl(iconUrl) || isTemporaryBlobUrl(bannerUrl)) {
      setActionError('Temporary blob: URLs cannot be saved. Please upload or import images first.');
      return;
    }

    for (let i = 0; i < versionHistory.length; i++) {
      const vUrl = versionHistory[i].manualDownloadUrl.trim();
      if (vUrl && !vUrl.startsWith('https://') && !vUrl.startsWith('http://')) {
        setActionError(
          `Download link for version "${versionHistory[i].versionName || `#${i + 1}`}" must start with https:// or http://.`
        );
        return;
      }
    }

    setIsSaving(true);
    try {
      const numericFileSizeMb =
        Number(fileSizeMb) > 0
          ? Number(fileSizeMb)
          : fileSizeText
          ? Number(parseFileSizeMb(fileSizeText)) || undefined
          : undefined;

      const cleanShots = screenshots
        .map((s) => s.trim())
        .filter((s) => s && !isTemporaryBlobUrl(s));

      const res = await adminFetch('/api/admin/auto-ai-app-builder/save', {
        method: 'POST',
        body: JSON.stringify({
          existingAppId: sessionAppId || undefined,
          status: targetStatus,
          name: appName.trim(),
          packageName: packageName.trim(),
          appType,
          categoryIds: [categoryId],
          developerId,
          developerName: developerName.trim(),
          shortDescription: shortDescription.trim(),
          fullDescription: fullDescription.trim(),
          features: features.map((f) => f.trim()).filter(Boolean),
          latestVersion: latestVersion.trim() || '1.0.0',
          fileSizeMb: numericFileSizeMb,
          releaseDate: releaseDate.trim(),
          lastUpdatedDate: lastUpdatedDate.trim(),
          operatingSystem: operatingSystem.trim(),
          minimumRequirements: minimumRequirements.trim(),
          changelog: changelog.trim(),
          iconUrl: iconUrl.trim(),
          bannerUrl: bannerUrl.trim() || cleanShots[0] || iconUrl.trim(),
          screenshotUrls: cleanShots,
          downloadUrl: mainDownloadUrl.trim(),
          isFeatured,
          versionHistory: versionHistory
            .filter((v) => v.versionName.trim())
            .map((v) => ({
              versionName: v.versionName.trim(),
              releaseDate: v.releaseDate.trim() || null,
              fileSize: v.fileSize.trim() || null,
              fileSizeBytes: v.fileSizeBytes,
              changelog: v.changelog.trim() || null,
              minimumRequirements: v.minimumRequirements.trim() || null,
              manualDownloadUrl: v.manualDownloadUrl.trim(),
            })),
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.app) {
        throw new Error(data?.error || 'Failed to save app record.');
      }

      const savedApp = data.app;
      setSessionAppId(savedApp.id);
      setSessionSavedStatus(targetStatus);

      // Best-effort Firestore sync so published/draft records persist across redeploys
      try {
        await persistAppToCloudAndLocal({
          ...savedApp,
          iconUrl: iconUrl.trim() || savedApp.iconKey,
          bannerUrl: bannerUrl.trim() || savedApp.bannerKey || savedApp.iconKey,
          downloadUrl: mainDownloadUrl.trim() || undefined,
          versionName: latestVersion.trim() || '1.0.0',
          fileSizeMb: numericFileSizeMb,
          redistributionAuthorized: true,
        });
      } catch (syncErr) {
        console.warn('Firestore mirror warning:', syncErr);
      }

      window.dispatchEvent(new CustomEvent('brother-store:refresh-apps'));
      onSaved(savedApp, targetStatus);

      const extraCount = Array.isArray(data.createdVersions)
        ? data.createdVersions.length
        : 0;
      setActionMessage(
        targetStatus === 'published'
          ? `Published "${savedApp.name}" successfully${extraCount > 0 ? ` with ${extraCount} version history record(s)` : ''}.`
          : `Saved "${savedApp.name}" as a draft${extraCount > 0 ? ` with ${extraCount} version history record(s)` : ''}. You can continue editing or publish anytime.`
      );
    } catch (err: any) {
      setActionError(err?.message || 'Failed to save app.');
    } finally {
      setIsSaving(false);
    }
  };

  const hasRemoteImages =
    (iconUrl.trim() && !isAlreadyStoredUrl(iconUrl) && !isTemporaryBlobUrl(iconUrl)) ||
    screenshots.some((s) => s.trim() && !isAlreadyStoredUrl(s) && !isTemporaryBlobUrl(s));

  return (
    <div className="space-y-6">
      {/* Header & URL Extractor Card */}
      <div className={`rounded-2xl border p-5 sm:p-6 ${surfaceClass}`}>
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-5">
          <div>
            <div className="inline-flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-1">
              <Sparkles className="w-4 h-4" />
              <span>Auto AI App Builder</span>
            </div>
            <h2
              className={`text-xl font-black tracking-tight ${
                isDark ? 'text-white' : 'text-slate-900'
              }`}
            >
              Auto AI App Details Builder
            </h2>
            <p className={`text-xs sm:text-sm mt-1 max-w-2xl ${subtleTextClass}`}>
              Paste an <strong className={isDark ? 'text-slate-200' : 'text-slate-800'}>app details page URL</strong> (not a download link). Gemini AI extracts verified details for that specific app and prepares an editable preview. Download links are always entered manually by you.
            </p>
          </div>
          <button
            type="button"
            onClick={handleResetBuilder}
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold border transition-colors shrink-0 cursor-pointer ${
              isDark
                ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                : 'border-slate-300 text-slate-700 hover:bg-slate-100'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>New Blank Form</span>
          </button>
        </div>

        {/* URL Input + Fetch Button */}
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Globe
              className={`w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 ${subtleTextClass}`}
            />
            <input
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://example.com/apps/my-app-details-page"
              className={`${inputClass} pl-10 py-2.5`}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !isFetching) {
                  e.preventDefault();
                  handleAutoFetch();
                }
              }}
            />
          </div>
          <button
            type="button"
            disabled={isFetching}
            onClick={handleAutoFetch}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 text-slate-950 font-bold text-sm transition-colors shrink-0 cursor-pointer"
          >
            {isFetching ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Fetching Details...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                <span>Auto Fetch Details</span>
              </>
            )}
          </button>
        </div>

        <div className={`mt-2.5 flex items-center gap-2 text-xs ${subtleTextClass}`}>
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
          <span>
            Re-fetching details refreshes app info only — your manually entered download links are always preserved.
          </span>
        </div>

        {/* Loading Progress Indicator */}
        {isFetching && (
          <div
            className={`mt-4 rounded-xl border p-4 ${
              isDark
                ? 'bg-[#111726] border-emerald-500/30'
                : 'bg-emerald-50/70 border-emerald-200'
            }`}
          >
            <div className="flex items-center justify-between gap-3 mb-2">
              <span
                className={`text-xs font-bold ${
                  isDark ? 'text-emerald-300' : 'text-emerald-800'
                }`}
              >
                {FETCH_STEPS[fetchStepIndex]}...
              </span>
              <span className={`text-xs font-semibold ${subtleTextClass}`}>
                Step {fetchStepIndex + 1} of {FETCH_STEPS.length}
              </span>
            </div>
            <div
              className={`h-2 rounded-full overflow-hidden ${
                isDark ? 'bg-slate-800' : 'bg-emerald-100'
              }`}
            >
              <div
                className="h-full bg-emerald-500 transition-all duration-500 rounded-full"
                style={{
                  width: `${((fetchStepIndex + 1) / FETCH_STEPS.length) * 100}%`,
                }}
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2 mt-3">
              {FETCH_STEPS.map((label, idx) => (
                <div
                  key={label}
                  className={`flex items-center gap-1.5 text-[11px] font-medium ${
                    idx < fetchStepIndex
                      ? isDark
                        ? 'text-emerald-400'
                        : 'text-emerald-700'
                      : idx === fetchStepIndex
                      ? isDark
                        ? 'text-white'
                        : 'text-slate-900'
                      : subtleTextClass
                  }`}
                >
                  {idx < fetchStepIndex ? (
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  ) : idx === fetchStepIndex ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0 text-emerald-500" />
                  ) : (
                    <span className="w-3.5 h-3.5 rounded-full border border-current opacity-40 shrink-0" />
                  )}
                  <span className="truncate">{label}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Fetch Error Alert */}
        {fetchError && (
          <div
            className={`mt-4 rounded-xl border p-4 flex items-start gap-3 ${
              isDark
                ? 'border-red-500/40 bg-red-500/10 text-red-200'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5 text-red-500" />
            <div className="flex-1 text-xs sm:text-sm">
              <p className="font-bold">Could not auto-fetch details from that URL</p>
              <p className="mt-0.5 opacity-90">{fetchError}</p>
              <p className="mt-1.5 text-xs opacity-80">
                Try another app details page URL, or enter the details manually in the editable form below.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFetchError(null)}
              className="opacity-70 hover:opacity-100 cursor-pointer"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Extracted Meta & Missing Fields Summary */}
        {extractedMeta && (
          <div className={`mt-4 rounded-xl border p-4 space-y-2.5 ${innerCardClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 font-bold text-emerald-500">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Details extracted</span>
                </span>
                <span className={subtleTextClass}>•</span>
                <span className={subtleTextClass}>
                  Source:{' '}
                  <span className={isDark ? 'text-slate-200' : 'text-slate-800'}>
                    {extractedMeta.sourceUrl}
                  </span>
                </span>
                {extractedMeta.versionHistoryUrl && (
                  <>
                    <span className={subtleTextClass}>•</span>
                    <span className={subtleTextClass}>
                      Version history page checked
                    </span>
                  </>
                )}
              </div>
              <span className={`text-[11px] ${subtleTextClass}`}>
                Fetched {new Date(extractedMeta.fetchedAt).toLocaleTimeString()}
              </span>
            </div>

            {extractedMeta.missingFields.length > 0 && (
              <div
                className={`rounded-lg border px-3 py-2 text-xs ${
                  isDark
                    ? 'border-amber-500/30 bg-amber-500/10 text-amber-200'
                    : 'border-amber-200 bg-amber-50 text-amber-900'
                }`}
              >
                <div className="font-bold flex items-center gap-1.5">
                  <Info className="w-3.5 h-3.5 shrink-0 text-amber-500" />
                  <span>
                    Missing fields on source page (not invented — fill manually if needed):
                  </span>
                </div>
                <p className="mt-1 opacity-90">
                  {extractedMeta.missingFields.join(', ')}
                </p>
              </div>
            )}

            {extractedMeta.notes.length > 0 && (
              <ul className={`text-xs space-y-1 list-disc pl-5 ${subtleTextClass}`}>
                {extractedMeta.notes.map((note, idx) => (
                  <li key={idx}>{note}</li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      {/* Action Status Messages */}
      {actionMessage && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3 ${
            isDark
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-emerald-200 bg-emerald-50 text-emerald-900'
          }`}
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-500" />
            {actionMessage}
          </span>
          <button
            type="button"
            onClick={() => setActionMessage(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {actionError && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs sm:text-sm flex items-center justify-between gap-3 ${
            isDark
              ? 'border-red-500/40 bg-red-500/10 text-red-200'
              : 'border-red-200 bg-red-50 text-red-900'
          }`}
        >
          <span className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
            {actionError}
          </span>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Editable App Details Preview */}
      {showEditor && (
        <div className="space-y-6">
          {/* Core Identity & Descriptions */}
          <div className={`rounded-2xl border p-5 sm:p-6 space-y-5 ${surfaceClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 border-slate-500/20">
              <h3
                className={`text-base font-bold ${
                  isDark ? 'text-white' : 'text-slate-900'
                }`}
              >
                Editable App Details Preview
              </h3>
              {sessionAppId && (
                <span
                  className={`text-xs font-semibold px-2.5 py-1 rounded-lg border ${
                    sessionSavedStatus === 'published'
                      ? isDark
                        ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300'
                        : 'border-emerald-300 bg-emerald-50 text-emerald-800'
                      : isDark
                      ? 'border-cyan-500/40 bg-cyan-500/10 text-cyan-300'
                      : 'border-cyan-300 bg-cyan-50 text-cyan-800'
                  }`}
                >
                  Session {sessionSavedStatus === 'published' ? 'Published' : 'Draft'} #{sessionAppId}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className={labelClass}>App Name *</label>
                <input
                  type="text"
                  value={appName}
                  onChange={(e) => setAppName(e.target.value)}
                  placeholder="Enter app name"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Package Name</label>
                <input
                  type="text"
                  value={packageName}
                  onChange={(e) => setPackageName(e.target.value)}
                  placeholder="com.example.app"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>App Type</label>
                <select
                  value={appType}
                  onChange={(e) => setAppType(e.target.value === 'game' ? 'game' : 'app')}
                  className={inputClass}
                >
                  <option value="app">App</option>
                  <option value="game">Game</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>
                  Category{' '}
                  {categoryLabel && (
                    <span className={`font-normal ${subtleTextClass}`}>
                      (extracted: {categoryLabel})
                    </span>
                  )}
                </label>
                <select
                  value={categoryId}
                  onChange={(e) => setCategoryId(Number(e.target.value))}
                  className={inputClass}
                >
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Store Developer Entry</label>
                <select
                  value={developerId}
                  onChange={(e) => setDeveloperId(Number(e.target.value))}
                  className={inputClass}
                >
                  {developers.map((dev) => (
                    <option key={dev.id} value={dev.id}>
                      {dev.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>Extracted Developer Name</label>
                <input
                  type="text"
                  value={developerName}
                  onChange={(e) => setDeveloperName(e.target.value)}
                  placeholder="Publisher / Developer"
                  className={inputClass}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className={labelClass}>Latest Version</label>
                <input
                  type="text"
                  value={latestVersion}
                  onChange={(e) => setLatestVersion(e.target.value)}
                  placeholder="e.g. 2.4.1"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>File Size (display text)</label>
                <input
                  type="text"
                  value={fileSizeText}
                  onChange={(e) => {
                    setFileSizeText(e.target.value);
                    const parsed = parseFileSizeMb(e.target.value);
                    if (parsed) setFileSizeMb(parsed);
                  }}
                  placeholder="e.g. 48.5 MB"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>File Size (MB numeric)</label>
                <input
                  type="number"
                  step="0.1"
                  min="0"
                  value={fileSizeMb}
                  onChange={(e) => setFileSizeMb(e.target.value)}
                  placeholder="e.g. 48.5"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Release Date</label>
                <input
                  type="text"
                  value={releaseDate}
                  onChange={(e) => setReleaseDate(e.target.value)}
                  placeholder="e.g. 2025-02-10"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Last Updated Date</label>
                <input
                  type="text"
                  value={lastUpdatedDate}
                  onChange={(e) => setLastUpdatedDate(e.target.value)}
                  placeholder="e.g. 2026-12-01"
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>Operating System</label>
                <input
                  type="text"
                  value={operatingSystem}
                  onChange={(e) => setOperatingSystem(e.target.value)}
                  placeholder="e.g. Android, Windows"
                  className={inputClass}
                />
              </div>
            </div>

            <div>
              <label className={labelClass}>Minimum Requirements</label>
              <input
                type="text"
                value={minimumRequirements}
                onChange={(e) => setMinimumRequirements(e.target.value)}
                placeholder="e.g. Android 8.0 or higher"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Short Description</label>
              <input
                type="text"
                value={shortDescription}
                onChange={(e) => setShortDescription(e.target.value)}
                placeholder="Brief one-sentence overview of this app"
                className={inputClass}
              />
            </div>

            <div>
              <label className={labelClass}>Full Description</label>
              <textarea
                rows={5}
                value={fullDescription}
                onChange={(e) => setFullDescription(e.target.value)}
                placeholder="Original, clear description based strictly on verified app facts..."
                className={`${inputClass} resize-y`}
              />
            </div>

            {/* Features list */}
            <div>
              <label className={labelClass}>Features</label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={newFeatureText}
                  onChange={(e) => setNewFeatureText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddFeature();
                    }
                  }}
                  placeholder="Add a feature bullet..."
                  className={inputClass}
                />
                <button
                  type="button"
                  onClick={handleAddFeature}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                    isDark
                      ? 'border-slate-700 text-slate-100 hover:bg-slate-800'
                      : 'border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
              {features.length > 0 ? (
                <div className="space-y-1.5">
                  {features.map((feat, idx) => (
                    <div
                      key={`${idx}-${feat.slice(0, 12)}`}
                      className={`flex items-center gap-2 rounded-xl border px-3 py-1.5 ${innerCardClass}`}
                    >
                      <input
                        type="text"
                        value={feat}
                        onChange={(e) =>
                          setFeatures((prev) =>
                            prev.map((item, i) => (i === idx ? e.target.value : item))
                          )
                        }
                        className="flex-1 bg-transparent text-sm focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setFeatures((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="text-red-400 hover:text-red-300 cursor-pointer"
                        aria-label="Remove feature"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={`text-xs ${subtleTextClass}`}>No features listed yet.</p>
              )}
            </div>

            <div>
              <label className={labelClass}>Changelog (Latest Version)</label>
              <textarea
                rows={3}
                value={changelog}
                onChange={(e) => setChangelog(e.target.value)}
                placeholder="What's new in this version..."
                className={`${inputClass} resize-y`}
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="rounded border-slate-500 text-emerald-500 focus:ring-emerald-500"
              />
              <span>Mark as Featured App</span>
            </label>
          </div>

          {/* Images: App Icon & Screenshots */}
          <div className={`rounded-2xl border p-5 sm:p-6 space-y-5 ${surfaceClass}`}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 border-slate-500/20">
              <div className="flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-cyan-400" />
                <h3
                  className={`text-base font-bold ${
                    isDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  App Icon & Screenshots
                </h3>
              </div>
              {hasRemoteImages && (
                <button
                  type="button"
                  disabled={isImportingAll}
                  onClick={handleImportAllImages}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-60 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  {isImportingAll ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <CloudDownload className="w-3.5 h-3.5" />
                  )}
                  <span>Import All Remote Images</span>
                </button>
              )}
            </div>

            {/* App Icon */}
            <div className={`rounded-xl border p-4 ${innerCardClass}`}>
              <label className={labelClass}>App Icon</label>
              <div className="flex flex-col sm:flex-row gap-4 items-start">
                <div
                  className={`w-20 h-20 rounded-2xl border overflow-hidden shrink-0 flex items-center justify-center ${
                    isDark
                      ? 'border-slate-700 bg-[#0A0F1B]'
                      : 'border-slate-300 bg-white'
                  }`}
                >
                  {iconUrl ? (
                    <img
                      src={iconUrl}
                      alt="App icon preview"
                      className="w-full h-full object-contain p-1"
                    />
                  ) : (
                    <ImageIcon className={`w-7 h-7 opacity-40 ${subtleTextClass}`} />
                  )}
                </div>
                <div className="flex-1 w-full space-y-2.5">
                  <input
                    type="text"
                    value={iconUrl}
                    onChange={(e) => setIconUrl(e.target.value)}
                    placeholder="https://... or /api/media/..."
                    className={inputClass}
                  />
                  <div className="flex flex-wrap gap-2">
                    <label
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                        isDark
                          ? 'border-slate-700 text-slate-100 hover:bg-slate-800'
                          : 'border-slate-300 text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      {isUploadingIcon ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Upload className="w-3.5 h-3.5" />
                      )}
                      <span>Upload Replacement</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = '';
                          if (file) {
                            uploadLocalImageFile(
                              file,
                              (stored) => setIconUrl(stored),
                              setIsUploadingIcon
                            );
                          }
                        }}
                      />
                    </label>
                    {iconUrl && !isAlreadyStoredUrl(iconUrl) && !isTemporaryBlobUrl(iconUrl) && (
                      <button
                        type="button"
                        disabled={importingKey === 'icon'}
                        onClick={() =>
                          handleImportSingleImage(iconUrl, 'icon', (stored) => {
                            setIconUrl(stored);
                            if (!bannerUrl || bannerUrl === iconUrl) setBannerUrl(stored);
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 hover:bg-cyan-500/25 text-xs font-bold cursor-pointer"
                      >
                        {importingKey === 'icon' ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <CloudDownload className="w-3.5 h-3.5" />
                        )}
                        <span>Import to Storage</span>
                      </button>
                    )}
                    {iconUrl && (
                      <button
                        type="button"
                        onClick={() => setIconUrl('')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border border-red-500/30 text-red-400 hover:bg-red-500/10 text-xs font-bold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Clear</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Banner URL */}
            <div>
              <label className={labelClass}>Featured Banner / Thumbnail URL (optional)</label>
              <input
                type="text"
                value={bannerUrl}
                onChange={(e) => setBannerUrl(e.target.value)}
                placeholder="Defaults to first screenshot or app icon"
                className={inputClass}
              />
            </div>

            {/* Screenshots */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label className="text-xs font-semibold">
                  Screenshots ({screenshots.length})
                </label>
                <label
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    isDark
                      ? 'border-slate-700 text-slate-100 hover:bg-slate-800'
                      : 'border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  {isUploadingShot ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Upload className="w-3.5 h-3.5" />
                  )}
                  <span>Upload Screenshot</span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = '';
                      if (file) {
                        uploadLocalImageFile(
                          file,
                          (stored) => {
                            setScreenshots((prev) => [...prev, stored]);
                            if (!bannerUrl) setBannerUrl(stored);
                          },
                          setIsUploadingShot
                        );
                      }
                    }}
                  />
                </label>
              </div>

              <div className="flex gap-2">
                <input
                  type="url"
                  value={newScreenshotUrl}
                  onChange={(e) => setNewScreenshotUrl(e.target.value)}
                  placeholder="Add screenshot image URL..."
                  className={inputClass}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddScreenshotUrl();
                    }
                  }}
                />
                <button
                  type="button"
                  onClick={handleAddScreenshotUrl}
                  className={`px-3.5 py-2 rounded-xl border text-xs font-bold inline-flex items-center gap-1 shrink-0 cursor-pointer ${
                    isDark
                      ? 'border-slate-700 text-slate-100 hover:bg-slate-800'
                      : 'border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>

              {screenshots.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {screenshots.map((shot, idx) => (
                    <div
                      key={`${idx}-${shot.slice(0, 18)}`}
                      className={`rounded-xl border overflow-hidden ${innerCardClass}`}
                    >
                      <div className="aspect-video bg-slate-900/60 overflow-hidden">
                        <img
                          src={shot}
                          alt={`Screenshot ${idx + 1}`}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <div className="p-2.5 space-y-2">
                        <p className={`text-[11px] truncate ${subtleTextClass}`}>
                          {shot}
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          <button
                            type="button"
                            onClick={() => setBannerUrl(shot)}
                            className={`px-2 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                              bannerUrl === shot
                                ? 'bg-emerald-500 text-slate-950 border-emerald-500'
                                : isDark
                                ? 'border-slate-700 text-slate-200 hover:bg-slate-800'
                                : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            {bannerUrl === shot ? 'Banner' : 'Set Banner'}
                          </button>
                          {!isAlreadyStoredUrl(shot) && !isTemporaryBlobUrl(shot) && (
                            <button
                              type="button"
                              disabled={importingKey === `shot-${idx}`}
                              onClick={() =>
                                handleImportSingleImage(
                                  shot,
                                  `shot-${idx}`,
                                  (stored) => {
                                    setScreenshots((prev) =>
                                      prev.map((s, i) => (i === idx ? stored : s))
                                    );
                                    if (bannerUrl === shot) setBannerUrl(stored);
                                  }
                                )
                              }
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-400 text-[11px] font-bold cursor-pointer"
                            >
                              {importingKey === `shot-${idx}` ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <CloudDownload className="w-3 h-3" />
                              )}
                              <span>Import</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() =>
                              setScreenshots((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 text-[11px] font-bold ml-auto cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Remove</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={`text-xs ${subtleTextClass}`}>
                  No screenshots extracted yet. You can upload or paste screenshot URLs above.
                </p>
              )}
            </div>
          </div>

          {/* Manual Download Link & Version History */}
          <div className={`rounded-2xl border p-5 sm:p-6 space-y-5 ${surfaceClass}`}>
            <div className="border-b pb-3 border-slate-500/20">
              <div className="flex items-center gap-2">
                <Link2 className="w-4 h-4 text-emerald-400" />
                <h3
                  className={`text-base font-bold ${
                    isDark ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  Manual Download Link & Version History
                </h3>
              </div>
              <p className={`text-xs mt-1 ${subtleTextClass}`}>
                AI never fetches, generates, copies, or auto-fills download links. Enter your verified download links manually below.
              </p>
            </div>

            <div>
              <label className={labelClass}>
                Main Download Link (Manual Only — Never Auto-Filled)
              </label>
              <input
                type="url"
                value={mainDownloadUrl}
                onChange={(e) => setMainDownloadUrl(e.target.value)}
                placeholder="https://your-verified-host.com/app-file.apk"
                className={inputClass}
              />
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="inline-flex items-center gap-1.5 text-xs font-bold">
                  <History className="w-4 h-4 text-cyan-400" />
                  <span>Version History ({versionHistory.length})</span>
                </div>
                <button
                  type="button"
                  onClick={handleAddVersionRow}
                  className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer ${
                    isDark
                      ? 'border-slate-700 text-slate-100 hover:bg-slate-800'
                      : 'border-slate-300 text-slate-800 hover:bg-slate-100'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Version</span>
                </button>
              </div>

              {versionHistory.length > 0 ? (
                <div className="space-y-3">
                  {versionHistory.map((row, idx) => (
                    <div
                      key={idx}
                      className={`rounded-xl border p-4 space-y-3 ${innerCardClass}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-emerald-500">
                          Version Entry #{idx + 1}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setVersionHistory((prev) =>
                              prev.filter((_, i) => i !== idx)
                            )
                          }
                          className="inline-flex items-center gap-1 text-xs font-semibold text-red-400 hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Remove</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className={labelClass}>Version Name</label>
                          <input
                            type="text"
                            value={row.versionName}
                            onChange={(e) =>
                              updateVersionRow(idx, { versionName: e.target.value })
                            }
                            placeholder="e.g. 2.4.0"
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Release Date</label>
                          <input
                            type="text"
                            value={row.releaseDate}
                            onChange={(e) =>
                              updateVersionRow(idx, { releaseDate: e.target.value })
                            }
                            placeholder="e.g. 2026-10-12"
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>File Size</label>
                          <input
                            type="text"
                            value={row.fileSize}
                            onChange={(e) =>
                              updateVersionRow(idx, { fileSize: e.target.value })
                            }
                            placeholder="e.g. 46.2 MB"
                            className={inputClass}
                          />
                        </div>
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className={labelClass}>Minimum Requirements</label>
                          <input
                            type="text"
                            value={row.minimumRequirements}
                            onChange={(e) =>
                              updateVersionRow(idx, {
                                minimumRequirements: e.target.value,
                              })
                            }
                            placeholder="Optional"
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>
                            Manual Download Link (Optional)
                          </label>
                          <input
                            type="url"
                            value={row.manualDownloadUrl}
                            onChange={(e) =>
                              updateVersionRow(idx, {
                                manualDownloadUrl: e.target.value,
                              })
                            }
                            placeholder="https://..."
                            className={inputClass}
                          />
                        </div>
                      </div>
                      <div>
                        <label className={labelClass}>Changelog</label>
                        <input
                          type="text"
                          value={row.changelog}
                          onChange={(e) =>
                            updateVersionRow(idx, { changelog: e.target.value })
                          }
                          placeholder="Release notes for this version"
                          className={inputClass}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={`text-xs ${subtleTextClass}`}>
                  No additional version history records yet. Fetch a details page or add a version manually.
                </p>
              )}
            </div>
          </div>

          {/* Save Draft / Publish Bar */}
          <div
            className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 ${surfaceClass}`}
          >
            <div className={`text-xs ${subtleTextClass}`}>
              {sessionAppId
                ? `Saving updates session record #${sessionAppId} without affecting other apps.`
                : 'Creates a new record in your store database without modifying existing apps.'}
            </div>
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleSave('draft')}
                className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border font-bold text-sm transition-colors cursor-pointer disabled:opacity-60 ${
                  isDark
                    ? 'border-cyan-500/50 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
                    : 'border-cyan-600 bg-cyan-50 text-cyan-900 hover:bg-cyan-100'
                }`}
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>Save Draft</span>
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={() => handleSave('published')}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition-colors cursor-pointer disabled:opacity-60"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
                <span>Publish</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
