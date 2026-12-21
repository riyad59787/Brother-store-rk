import React, { useState, useEffect, useCallback } from 'react';
import {
  Lock,
  LogOut,
  Plus,
  Upload,
  Eye,
  EyeOff,
  CheckCircle2,
  HardDrive,
  Activity,
  RefreshCw,
  ShieldAlert,
  FolderPlus,
  X,
  Trash2,
  GitBranch,
  ExternalLink,
  Image as ImageIcon,
  Link as LinkIcon,
  FileText,
  Search,
  Pencil,
  ArrowUpDown,
  Sparkles,
  Download,
  FileCode2,
  Copy,
  Check,
  Video,
  Film,
  Loader2,
  Star,
  MessageSquare,
  Send,
  CreditCard,
  Coins,
  Wallet,
  Smartphone,
  Clock,
  Mic,
  MicOff,
  Gift,
  Ticket,
} from 'lucide-react';
import { useApp, RotationAdItem } from '../context/AppContext.tsx';
import { formatBytes } from '../i18n/translations.ts';
import { FeaturedSpotlightEditor } from '../components/FeaturedSpotlightEditor.tsx';
import { AutoAiAppBuilderPanel } from '../components/AutoAiAppBuilderPanel.tsx';
import {
  DEFAULT_CATALOG_BANNER,
  isTemporaryBlobUrl,
  isLocalFilesystemPath,
  normalizeAppImageUrl,
} from '../utils/imageUrl.ts';
import {
  MethodEditorCard,
  PaymentMethodItem,
} from '../components/MethodEditorCard.tsx';
import {
  persistAppToCloudAndLocal,
  getLocalBackupApps,
  fetchCloudPublishedApps,
  removeAppFromPersistence,
} from '../services/appPersistence.ts';

export const AdminDashboardPage: React.FC = () => {
  const {
    theme,
    adminProfile,
    authLoading,
    authError,
    signInAdmin,
    signInAdminWithCredentials,
    signOutAdmin,
    adminFetch,
    adSettings,
    refreshAdSettings,
    simulateAdBlock,
    setSimulateAdBlock,
    updatePageSeo,
    navigate,
  } = useApp();

  const isDark = theme === 'dark';

  const [activeTab, setActiveTab] = useState<
    | 'apps'
    | 'ai_builder'
    | 'ads'
    | 'publish_html'
    | 'overview'
    | 'uploads'
    | 'takedowns'
    | 'reviews'
    | 'vip_payments'
    | 'bip_users'
    | 'pro_promo_inbox'
  >('apps');
  const [copiedPublishHtml, setCopiedPublishHtml] = useState<boolean>(false);

  // Reviews Management State
  const [adminReviews, setAdminReviews] = useState<any[]>([]);
  const [loadingReviews, setLoadingReviews] = useState<boolean>(false);
  const [replyingReviewId, setReplyingReviewId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState<string>('');
  const [submittingReply, setSubmittingReply] = useState<boolean>(false);

  // VIP Requests & Payment Methods Management State
  const [vipRequests, setVipRequests] = useState<any[]>([]);
  const [loadingVipRequests, setLoadingVipRequests] = useState<boolean>(false);
  const [vipActionLoading, setVipActionLoading] = useState<string | null>(null);
  const [selectedVipIds, setSelectedVipIds] = useState<string[]>([]);
  const [bulkVipApproving, setBulkVipApproving] = useState<boolean>(false);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodItem[]>([]);
  const [loadingMethods, setLoadingMethods] = useState<boolean>(false);
  const [isAddingMethod, setIsAddingMethod] = useState<boolean>(false);

  // Promo Codes & User Pro Support Messaging State
  const [promoCodes, setPromoCodes] = useState<any[]>([]);
  const [loadingPromos, setLoadingPromos] = useState<boolean>(false);
  const [creatingPromo, setCreatingPromo] = useState<boolean>(false);
  const [promoForm, setPromoForm] = useState({
    code: '',
    tierId: 'pro' as 'basic' | 'pro' | 'elite',
    maxUses: 1,
    quantity: 1,
    expiresInDays: '',
    assignedToEmail: '',
    note: '',
  });
  const [promoStatusFilter, setPromoStatusFilter] = useState<'all' | 'active' | 'used' | 'expired'>('all');
  const [selectedPromoCodes, setSelectedPromoCodes] = useState<string[]>([]);
  const [bulkPromoLoading, setBulkPromoLoading] = useState<boolean>(false);
  const [copiedPromoCode, setCopiedPromoCode] = useState<string | null>(null);
  const [supportThreads, setSupportThreads] = useState<any[]>([]);
  const [loadingThreads, setLoadingThreads] = useState<boolean>(false);
  const [selectedThreadId, setSelectedThreadId] = useState<string | null>(null);
  const [adminMsgText, setAdminMsgText] = useState<string>('');
  const [adminMsgPromoCode, setAdminMsgPromoCode] = useState<string>('');
  const [adminMsgImageUrl, setAdminMsgImageUrl] = useState<string | null>(null);
  const [adminMsgVoiceUrl, setAdminMsgVoiceUrl] = useState<string | null>(null);
  const [isAdminRecording, setIsAdminRecording] = useState<boolean>(false);
  const [adminRecordSec, setAdminRecordSec] = useState<number>(0);
  const [sendingAdminMsg, setSendingAdminMsg] = useState<boolean>(false);
  const adminRecorderRef = React.useRef<MediaRecorder | null>(null);
  const adminAudioChunksRef = React.useRef<Blob[]>([]);
  const adminRecordTimerRef = React.useRef<number | null>(null);
  const vipLoadedRef = React.useRef<boolean>(false);
  const methodsLoadedRef = React.useRef<boolean>(false);
  const promosLoadedRef = React.useRef<boolean>(false);
  const threadsLoadedRef = React.useRef<boolean>(false);
  const dashboardLoadedRef = React.useRef<boolean>(false);

  const [authConfig, setAuthConfig] = useState<{
    googleOAuthEnabled: boolean;
    serverPasswordConfigured: boolean;
    gitCmsStatus?: any;
  } | null>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [dashboardData, setDashboardData] = useState<any | null>(null);
  const [loadingData, setLoadingData] = useState<boolean>(false);
  const [syncingCms, setSyncingCms] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Persistence Backup, Trash Recovery & VIP Users Management State
  const [trashOpen, setTrashOpen] = useState<boolean>(false);
  const [trashItems, setTrashItems] = useState<any[]>([]);
  const [loadingTrash, setLoadingTrash] = useState<boolean>(false);
  const [backupBusy, setBackupBusy] = useState<boolean>(false);
  const backupFileInputRef = React.useRef<HTMLInputElement | null>(null);
  const [vipUsers, setVipUsers] = useState<any[]>([]);
  const [loadingVipUsers, setLoadingVipUsers] = useState<boolean>(false);
  const [vipUserActionKey, setVipUserActionKey] = useState<string | null>(null);
  const [newVipEmail, setNewVipEmail] = useState<string>('');
  const [newVipPlan, setNewVipPlan] = useState<'7d' | '30d' | '365d'>('30d');

  // Inline Delete Confirmation State (avoids window.confirm)
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  // Data Grid Search, Status Filter & Sort State
  const [gridSearch, setGridSearch] = useState<string>('');
  const [gridStatusFilter, setGridStatusFilter] = useState<
    'all' | 'published' | 'draft' | 'unpublished'
  >('all');
  const [gridSortBy, setGridSortBy] = useState<
    'updatedAt' | 'name' | 'downloads' | 'status'
  >('updatedAt');

  // App Editor Form State
  const [editingAppId, setEditingAppId] = useState<number | null>(null);
  const [showAppForm, setShowAppForm] = useState<boolean>(false);
  const [packageManuallyEdited, setPackageManuallyEdited] =
    useState<boolean>(false);
  const [appForm, setAppForm] = useState({
    name: '',
    nameBn: '',
    packageName: 'com.speedx.newapp',
    developerId: 1,
    appType: 'app' as 'app' | 'game',
    versionName: '1.0.0',
    minimumAndroidVersion: 'Android 5.0+ (Lollipop, API 21)',
    architecture: 'arm64-v8a,armeabi-v7a,x86,x86_64',
    fileSizeMb: 24.5,
    languages: 'English 72 more',
    ageRating: 'Everyone',
    permissionsCount: 29,
    signatureFingerprint: '8e2599af15ca46ab4fc528670bf2dc0008b44604',
    changelog: 'Initial release with MediaFire download link.',
    downloadUrl: '',
    shortDescription: '',
    shortDescriptionBn: '',
    description: '',
    descriptionBn: '',
    iconKey: DEFAULT_CATALOG_BANNER,
    screenshotUrls: [
      DEFAULT_CATALOG_BANNER,
    ] as string[],
    videoUrl: '',
    status: 'published' as 'draft' | 'published' | 'unpublished' | 'archived',
    sourceType: 'mediafire_external',
    redistributionAuthorized: true,
    licenseType: 'Authorized Redistribution',
    isFeatured: false,
    categoryIds: [1] as number[],
  });

  const [uploadingMedia, setUploadingMedia] = useState<string | null>(null);

  // Preview Modal State
  const [previewApp, setPreviewApp] = useState<any | null>(null);

  // Category Modal State
  const [showCatModal, setShowCatModal] = useState(false);
  const [catForm, setCatForm] = useState({
    name: '',
    nameBn: '',
    description: '',
    categoryType: 'app' as 'app' | 'game',
  });

  // Upload & Release Manager State
  const [uploadAppId, setUploadAppId] = useState<number>(1);
  const [versionName, setVersionName] = useState('2.5.0');
  const [versionCode, setVersionCode] = useState(20500);
  const [minAndroid, setMinAndroid] = useState('Android 9.0 (API 28)');
  const [changelog, setChangelog] = useState(
    'v2.5.0 Release Notes:\n- Security hardening and performance improvements\n- Updated targetSdkVersion to Android 15 (API 35)'
  );
  const [changelogBn, setChangelogBn] = useState(
    'সংস্করণ ২.৫.০ আপডেট:\n- নিরাপত্তা এবং পারফরম্যান্স উন্নয়ন'
  );
  const [externalDownloadUrl, setExternalDownloadUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number>(0);
  const [uploadStage, setUploadStage] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadResult, setUploadResult] = useState<any | null>(null);

  // Adsterra & Video Ad Manager State
  const [savingAds, setSavingAds] = useState<boolean>(false);
  const [adForm, setAdForm] = useState({
    enabled: adSettings.enabled,
    antiAdBlockEnabled: adSettings.antiAdBlockEnabled ?? true,
    providerName: adSettings.providerName || 'Adsterra & Start.io Video Ads',
    adsterraId: adSettings.adsterraId || '6189778',
    monetagZoneId: adSettings.monetagZoneId || '',
    monetagDirectLink: adSettings.monetagDirectLink || '',
    monetagInPagePushZoneId: adSettings.monetagInPagePushZoneId || '',
    customHeadScript: adSettings.customHeadScript || '',
    googleAdSenseClientId: adSettings.googleAdSenseClientId || 'ca-pub-0000000000000000',
    googleAdSenseSlotMarketplace: adSettings.googleAdSenseSlotMarketplace || '1234567890',
    googleAdSenseSlotDetail: adSettings.googleAdSenseSlotDetail || '9876543210',
    startIoAppId: adSettings.startIoAppId || '209591447',
    startIoVideoAdZoneId: adSettings.startIoVideoAdZoneId || '',
    startIoEnabled: adSettings.startIoEnabled ?? true,
    requiredAdsPerDownload: adSettings.requiredAdsPerDownload ?? 2,
    adCountdownSeconds: adSettings.adCountdownSeconds ?? 20,
    popupEnabled: adSettings.popupEnabled ?? true,
    popupIntervalSeconds: adSettings.popupIntervalSeconds ?? 45,
    bannerAdTitle:
      adSettings.bannerAdTitle ||
      'Brother Store Gaming Boost & Sponsored Video Partner',
    bannerAdSubtitle:
      adSettings.bannerAdSubtitle ||
      '২০ সেকেন্ডের ২টি স্পনসর ভিডিও অ্যাড সম্পন্ন করে সরাসরি হাই-স্পিড APK ডাউনলোড আনলক করুন।',
    bannerAdCtaText: adSettings.bannerAdCtaText || 'Visit Sponsor Offer',
    topAdsEnabled: adSettings.topAdsEnabled ?? true,
    topAdsLimit: Math.min(3, Math.max(1, Number(adSettings.topAdsLimit ?? 3))),
    downloadAdsEnabled: adSettings.downloadAdsEnabled ?? true,
    downloadAdsIntervalSeconds: Math.min(
      8,
      Math.max(5, Number(adSettings.downloadAdsIntervalSeconds ?? 6))
    ),
    rotationAds: Array.isArray(adSettings.rotationAds)
      ? adSettings.rotationAds
      : ([] as RotationAdItem[]),
  });
  const [newRotAd, setNewRotAd] = useState<Omit<RotationAdItem, 'id'>>({
    title: '',
    subtitle: '',
    ctaText: 'Learn More',
    targetUrl: 'https://',
    imageUrl: '',
    placement: 'top',
    providerLabel: 'Sponsored',
    enabled: true,
    order: 1,
  });
  const [previewRotIdx, setPreviewRotIdx] = useState(0);
  const [releaseLinkDrafts, setReleaseLinkDrafts] = useState<Record<number, string>>({});
  const [releaseLinkStatus, setReleaseLinkStatus] = useState<
    Record<number, { busy?: boolean; message?: string; ok?: boolean }>
  >({});

  useEffect(() => {
    updatePageSeo({
      title: 'Admin Console – Brother Store',
      description: 'Protected Brother Store administrative console.',
      canonicalPath: '/admin',
      noindex: true,
    });
  }, [updatePageSeo]);

  useEffect(() => {
    fetch('/api/admin/auth/config')
      .then((r) => r.json())
      .then((cfg) => setAuthConfig(cfg))
      .catch(() => {});
  }, []);

  const loadDashboard = useCallback(async () => {
    if (!adminProfile) return;
    try {
      if (!dashboardLoadedRef.current) {
        setLoadingData(true);
      }
      setDataError(null);
      const res = await adminFetch('/api/admin/dashboard');
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load dashboard');
      }
      dashboardLoadedRef.current = true;
      setDashboardData(data);
      if (data.adSettings) {
        setAdForm({
          enabled: Boolean(data.adSettings.enabled),
          antiAdBlockEnabled:
            data.adSettings.antiAdBlockEnabled !== undefined
              ? Boolean(data.adSettings.antiAdBlockEnabled)
              : true,
          providerName: data.adSettings.providerName || 'Adsterra & Start.io Video Ads',
          adsterraId: data.adSettings.adsterraId || '6189778',
          monetagZoneId: data.adSettings.monetagZoneId || '',
          monetagDirectLink: data.adSettings.monetagDirectLink || '',
          monetagInPagePushZoneId:
            data.adSettings.monetagInPagePushZoneId || '',
          customHeadScript: data.adSettings.customHeadScript || '',
          googleAdSenseClientId:
            data.adSettings.googleAdSenseClientId || 'ca-pub-0000000000000000',
          googleAdSenseSlotMarketplace:
            data.adSettings.googleAdSenseSlotMarketplace || '1234567890',
          googleAdSenseSlotDetail:
            data.adSettings.googleAdSenseSlotDetail || '9876543210',
          startIoAppId: data.adSettings.startIoAppId || '',
          startIoVideoAdZoneId: data.adSettings.startIoVideoAdZoneId || '',
          startIoEnabled: data.adSettings.startIoEnabled !== undefined ? Boolean(data.adSettings.startIoEnabled) : true,
          requiredAdsPerDownload:
            data.adSettings.requiredAdsPerDownload ?? 2,
          adCountdownSeconds: data.adSettings.adCountdownSeconds ?? 20,
          popupEnabled: Boolean(data.adSettings.popupEnabled),
          popupIntervalSeconds: data.adSettings.popupIntervalSeconds ?? 45,
          bannerAdTitle: data.adSettings.bannerAdTitle || '',
          bannerAdSubtitle: data.adSettings.bannerAdSubtitle || '',
          bannerAdCtaText: data.adSettings.bannerAdCtaText || '',
          topAdsEnabled:
            data.adSettings.topAdsEnabled !== undefined
              ? Boolean(data.adSettings.topAdsEnabled)
              : true,
          topAdsLimit: Math.min(
            3,
            Math.max(1, Number(data.adSettings.topAdsLimit ?? 3))
          ),
          downloadAdsEnabled:
            data.adSettings.downloadAdsEnabled !== undefined
              ? Boolean(data.adSettings.downloadAdsEnabled)
              : true,
          downloadAdsIntervalSeconds: Math.min(
            8,
            Math.max(5, Number(data.adSettings.downloadAdsIntervalSeconds ?? 6))
          ),
          rotationAds: Array.isArray(data.adSettings.rotationAds)
            ? data.adSettings.rotationAds
            : [],
        });
      }
      if (data.apps && data.apps.length > 0) {
        setUploadAppId((prev) => (prev === 1 ? data.apps[0].id : prev));
      }
    } catch (err: any) {
      setDataError(err.message || 'Dashboard request failed.');
    } finally {
      setLoadingData(false);
    }
  }, [adminProfile, adminFetch]);

  const loadTrashItems = useCallback(async () => {
    if (!adminProfile) return;
    try {
      setLoadingTrash(true);
      const res = await adminFetch('/api/admin/apps/trash');
      const data = await res.json().catch(() => ({}));
      if (res.ok && Array.isArray(data.items)) {
        setTrashItems(data.items);
      }
    } catch {
      // ignore transient error
    } finally {
      setLoadingTrash(false);
    }
  }, [adminProfile, adminFetch]);

  const handleRestoreTrashedApp = async (appId: number) => {
    try {
      setDataError(null);
      const res = await adminFetch(`/api/admin/apps/trash/${appId}/restore`, {
        method: 'POST',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to restore app');
      setStatusMessage(`Restored "${data.app?.name || appId}" from Trash.`);
      await Promise.all([loadTrashItems(), loadDashboard()]);
    } catch (err: any) {
      setDataError(err.message);
    }
  };

  const handlePurgeTrashedApp = async (appId: number) => {
    try {
      setDataError(null);
      const res = await adminFetch(`/api/admin/apps/trash/${appId}`, {
        method: 'DELETE',
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to delete app forever');
      setStatusMessage(`Permanently removed "${data.app?.name || appId}" from Trash.`);
      await Promise.all([loadTrashItems(), loadDashboard()]);
    } catch (err: any) {
      setDataError(err.message);
    }
  };

  const handleExportBackup = async () => {
    try {
      setBackupBusy(true);
      setDataError(null);
      const res = await adminFetch('/api/admin/backup/export');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Backup export failed');
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `brother-store-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setStatusMessage(
        `Exported backup successfully (${data.counts?.apps ?? 0} apps, ${data.counts?.releases ?? 0} releases).`
      );
    } catch (err: any) {
      setDataError(err.message);
    } finally {
      setBackupBusy(false);
    }
  };

  const handleImportBackupFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setBackupBusy(true);
      setDataError(null);
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await adminFetch('/api/admin/backup/import', {
        method: 'POST',
        body: JSON.stringify(parsed),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Backup import failed');
      setStatusMessage(
        `Backup merged safely: +${data.addedApps || 0} new apps, ${data.updatedApps || 0} updated apps, +${data.addedReleases || 0} releases.`
      );
      await loadDashboard();
    } catch (err: any) {
      setDataError(err.message || 'Invalid backup JSON file.');
    } finally {
      setBackupBusy(false);
    }
  };

  const loadVipUsers = useCallback(async () => {
    if (!adminProfile) return;
    try {
      setLoadingVipUsers(true);
      const res = await adminFetch('/api/admin/users');
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to load users');
      setVipUsers(Array.isArray(data.users) ? data.users : []);
    } catch (err: any) {
      setDataError(err.message);
    } finally {
      setLoadingVipUsers(false);
    }
  }, [adminProfile, adminFetch]);

  const handleAdminVipAction = async (
    email: string,
    action: 'activate' | 'deactivate',
    plan: '7d' | '30d' | '365d' = '30d'
  ) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      setDataError('Please enter a valid user email address.');
      return;
    }
    try {
      setVipUserActionKey(`${cleanEmail}:${action}`);
      setDataError(null);
      const res = await adminFetch('/api/admin/users/premium', {
        method: 'PATCH',
        body: JSON.stringify({ email: cleanEmail, action, plan }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to update VIP status');
      setStatusMessage(
        action === 'activate'
          ? `Activated VIP (${plan}) for ${cleanEmail}. Ads are now disabled for this account.`
          : `Deactivated VIP for ${cleanEmail}. Standard ads are restored.`
      );
      setNewVipEmail('');
      await loadVipUsers();
    } catch (err: any) {
      setDataError(err.message);
    } finally {
      setVipUserActionKey(null);
    }
  };

  useEffect(() => {
    if (activeTab === 'bip_users' && adminProfile) {
      loadVipUsers();
    }
  }, [activeTab, adminProfile, loadVipUsers]);

  const handleSaveAdSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setSavingAds(true);
      setStatusMessage(null);
      setDataError(null);
      const res = await adminFetch('/api/admin/ads/config', {
        method: 'PUT',
        body: JSON.stringify(adForm),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save Monetag ad settings.');
      }
      setStatusMessage(
        `Saved Monetag Ad Configuration (${adForm.requiredAdsPerDownload} ads per app install · Popup ${
          adForm.popupEnabled ? 'Enabled' : 'Disabled'
        }).`
      );
      await refreshAdSettings();
      await loadDashboard();
    } catch (err: any) {
      setDataError(err.message || 'Failed to save ad settings.');
    } finally {
      setSavingAds(false);
    }
  };

  const loadAdminReviews = async () => {
    try {
      setLoadingReviews(true);
      const res = await adminFetch('/api/admin/reviews');
      if (res.ok) {
        const data = await res.json();
        setAdminReviews(data.reviews || []);
      }
    } catch (err: any) {
      console.error('Failed loading reviews:', err);
    } finally {
      setLoadingReviews(false);
    }
  };

  const handleSendReply = async (reviewId: string) => {
    if (!replyText.trim()) return;
    setSubmittingReply(true);
    try {
      const res = await adminFetch(`/api/admin/reviews/${reviewId}/reply`, {
        method: 'POST',
        body: JSON.stringify({ reply: replyText.trim() }),
      });
      if (res.ok) {
        setReplyingReviewId(null);
        setReplyText('');
        await loadAdminReviews();
        setStatusMessage('Admin reply submitted successfully!');
      }
    } finally {
      setSubmittingReply(false);
    }
  };

  const handleDeleteReview = async (reviewId: string) => {
    try {
      const res = await adminFetch(`/api/admin/reviews/${reviewId}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setAdminReviews((prev) => prev.filter((r) => r.id !== reviewId));
        setStatusMessage('Review deleted successfully.');
      }
    } catch (err: any) {
      console.error(err);
    }
  };

  const loadVipRequests = useCallback(async () => {
    try {
      if (!vipLoadedRef.current) {
        setLoadingVipRequests(true);
      }
      const res = await adminFetch('/api/admin/vip/requests');
      if (res.ok) {
        const data = await res.json();
        vipLoadedRef.current = true;
        setVipRequests(data.requests || []);
      }
    } catch (e) {
      console.error('Failed to load VIP requests:', e);
    } finally {
      setLoadingVipRequests(false);
    }
  }, [adminFetch]);

  const loadPaymentMethods = useCallback(async () => {
    try {
      if (!methodsLoadedRef.current) {
        setLoadingMethods(true);
      }
      const res = await adminFetch('/api/admin/payment-methods');
      if (res.ok) {
        const data = await res.json();
        methodsLoadedRef.current = true;
        setPaymentMethods(data.methods || []);
      }
    } catch (e) {
      console.error('Failed to load payment methods:', e);
    } finally {
      setLoadingMethods(false);
    }
  }, [adminFetch]);

  const handleVipAction = async (id: string, action: 'approve' | 'reject') => {
    try {
      setVipActionLoading(id);
      const res = await adminFetch(`/api/admin/vip/requests/${id}/action`, {
        method: 'POST',
        body: JSON.stringify({ action }),
      });
      if (res.ok) {
        const data = await res.json();
        const issuedCode = data.promoCode?.code || data.request?.issuedPromoCode;
        setVipRequests((prev) =>
          prev.map((r) =>
            r.id === id
              ? {
                  ...r,
                  status: action === 'approve' ? 'verified' : 'rejected',
                  issuedPromoCode: issuedCode || r.issuedPromoCode,
                  activationMode: action === 'approve' ? 'promo_code' : r.activationMode,
                }
              : r
          )
        );
        setSelectedVipIds((prev) => prev.filter((item) => item !== id));
        if (action === 'approve') {
          loadPromoCodes();
          loadSupportThreads();
        }
        setStatusMessage(
          action === 'approve'
            ? `Approved #${id} & sent Promo Code (${issuedCode || 'issued'}) to user inbox!`
            : `VIP deposit request #${id} marked as rejected.`
        );
      }
    } catch (e) {
      console.error('Error in VIP action:', e);
    } finally {
      setVipActionLoading(null);
    }
  };

  const handleBulkApproveVip = async () => {
    if (selectedVipIds.length === 0) return;
    try {
      setBulkVipApproving(true);
      const res = await adminFetch('/api/admin/vip/requests/bulk-approve', {
        method: 'POST',
        body: JSON.stringify({ requestIds: selectedVipIds }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Bulk approve failed.');
      setSelectedVipIds([]);
      await Promise.all([loadVipRequests(), loadPromoCodes(), loadSupportThreads()]);
      setStatusMessage(
        `Batch approved ${data.approvedCount || 0} request(s) & issued individual Promo Codes!`
      );
    } catch (err: any) {
      setDataError(err.message || 'Bulk approval failed.');
    } finally {
      setBulkVipApproving(false);
    }
  };

  const handleSavePaymentMethod = async (method: PaymentMethodItem) => {
    try {
      const existing = [...paymentMethods];
      const index = existing.findIndex((m) => m.id === method.id);
      if (index >= 0) {
        existing[index] = method;
      } else {
        existing.push(method);
      }
      const res = await adminFetch('/api/admin/payment-methods', {
        method: 'POST',
        body: JSON.stringify({ methods: existing }),
      });
      if (res.ok) {
        setPaymentMethods(existing);
        setIsAddingMethod(false);
        setStatusMessage('Payment method configuration updated successfully!');
      }
    } catch (e) {
      console.error('Error saving payment method:', e);
    }
  };

  const handleDeletePaymentMethod = async (id: string) => {
    try {
      const updated = paymentMethods.filter((m) => m.id !== id);
      const res = await adminFetch('/api/admin/payment-methods', {
        method: 'POST',
        body: JSON.stringify({ methods: updated }),
      });
      if (res.ok) {
        setPaymentMethods(updated);
        setStatusMessage('Payment method removed.');
      }
    } catch (e) {
      console.error('Error deleting payment method:', e);
    }
  };

  const loadPromoCodes = useCallback(async () => {
    try {
      if (!promosLoadedRef.current) {
        setLoadingPromos(true);
      }
      const res = await adminFetch('/api/admin/pro/promo-codes');
      if (res.ok) {
        const data = await res.json();
        promosLoadedRef.current = true;
        setPromoCodes(data.promoCodes || []);
      }
    } catch (e) {
      console.error('Failed to load promo codes:', e);
    } finally {
      setLoadingPromos(false);
    }
  }, [adminFetch]);

  const loadSupportThreads = useCallback(async () => {
    try {
      if (!threadsLoadedRef.current) {
        setLoadingThreads(true);
      }
      const res = await adminFetch('/api/admin/pro/messages');
      if (res.ok) {
        const data = await res.json();
        const threads = data.threads || [];
        threadsLoadedRef.current = true;
        setSupportThreads(threads);
        if (threads.length > 0) {
          setSelectedThreadId((prev) => prev || threads[0].threadId);
        }
      }
    } catch (e) {
      console.error('Failed to load support threads:', e);
    } finally {
      setLoadingThreads(false);
    }
  }, [adminFetch]);

  const handleCopyPromo = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopiedPromoCode(code);
    setStatusMessage(`Copied Promo Code: ${code}`);
    window.setTimeout(() => {
      setCopiedPromoCode((cur) => (cur === code ? null : cur));
    }, 2000);
  };

  const handleCreatePromoCode = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreatingPromo(true);
      setDataError(null);
      const payload = {
        ...promoForm,
        quantity: Math.min(50, Math.max(1, Number(promoForm.quantity) || 1)),
        expiresInDays: promoForm.expiresInDays ? Number(promoForm.expiresInDays) : undefined,
      };
      const res = await adminFetch('/api/admin/pro/promo-codes', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate promo code.');
      setPromoForm({
        code: '',
        tierId: 'pro',
        maxUses: 1,
        quantity: 1,
        expiresInDays: '',
        assignedToEmail: '',
        note: '',
      });
      if (data.promoCode?.code) {
        setAdminMsgPromoCode(data.promoCode.code);
      }
      setStatusMessage(
        data.count > 1
          ? `Created & Approved ${data.count} Promo Codes! First: ${data.promoCode?.code}`
          : `Promo Code Created: ${data.promoCode?.code}`
      );
      await loadPromoCodes();
    } catch (err: any) {
      setDataError(err.message || 'Promo creation failed.');
    } finally {
      setCreatingPromo(false);
    }
  };

  const handlePromoStatusAction = async (
    code: string,
    action: 'activate' | 'expire' | 'reset_uses'
  ) => {
    try {
      const res = await adminFetch(
        `/api/admin/pro/promo-codes/${encodeURIComponent(code)}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ action }),
        }
      );
      if (res.ok) {
        const data = await res.json();
        setPromoCodes((prev) =>
          prev.map((p) => (p.code === code ? data.promoCode : p))
        );
        setStatusMessage(
          action === 'expire'
            ? `Promo Code ${code} marked as Expired.`
            : action === 'activate'
            ? `Promo Code ${code} activated (Use It).`
            : `Promo Code ${code} usage reset.`
        );
      }
    } catch (e) {
      console.error('Update promo status failed:', e);
    }
  };

  const handleBulkPromoAction = async (action: 'activate' | 'expire' | 'delete') => {
    if (selectedPromoCodes.length === 0) return;
    try {
      setBulkPromoLoading(true);
      const res = await adminFetch('/api/admin/pro/promo-codes/bulk-action', {
        method: 'POST',
        body: JSON.stringify({ codes: selectedPromoCodes, action }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Bulk action failed.');
      if (Array.isArray(data.promoCodes)) {
        setPromoCodes(data.promoCodes);
      } else {
        await loadPromoCodes();
      }
      setStatusMessage(
        `Applied "${action}" to ${selectedPromoCodes.length} promo code(s).`
      );
      setSelectedPromoCodes([]);
    } catch (err: any) {
      setDataError(err.message || 'Bulk promo action failed.');
    } finally {
      setBulkPromoLoading(false);
    }
  };

  const handleDeletePromoCode = async (code: string) => {
    try {
      const res = await adminFetch(`/api/admin/pro/promo-codes/${encodeURIComponent(code)}`, {
        method: 'DELETE',
      });
      if (res.ok) {
        setPromoCodes((prev) => prev.filter((p) => p.code !== code));
        setSelectedPromoCodes((prev) => prev.filter((c) => c !== code));
        setStatusMessage(`Promo Code deleted: ${code}`);
      }
    } catch (e) {
      console.error('Delete promo failed:', e);
    }
  };

  const startAdminVoiceRec = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const rec = new MediaRecorder(stream);
      adminAudioChunksRef.current = [];
      rec.ondataavailable = (ev) => {
        if (ev.data.size > 0) adminAudioChunksRef.current.push(ev.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(adminAudioChunksRef.current, { type: rec.mimeType || 'audio/webm' });
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') setAdminMsgVoiceUrl(reader.result);
        };
        reader.readAsDataURL(blob);
      };
      adminRecorderRef.current = rec;
      rec.start();
      setIsAdminRecording(true);
      setAdminRecordSec(0);
      adminRecordTimerRef.current = window.setInterval(() => {
        setAdminRecordSec((s) => s + 1);
      }, 1000);
    } catch {
      setDataError('Microphone permission denied or unavailable.');
    }
  };

  const stopAdminVoiceRec = () => {
    if (adminRecordTimerRef.current) {
      clearInterval(adminRecordTimerRef.current);
      adminRecordTimerRef.current = null;
    }
    if (adminRecorderRef.current && adminRecorderRef.current.state !== 'inactive') {
      adminRecorderRef.current.stop();
    }
    setIsAdminRecording(false);
  };

  const handleSendAdminMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedThreadId) return;
    if (!adminMsgText.trim() && !adminMsgPromoCode.trim() && !adminMsgImageUrl && !adminMsgVoiceUrl) {
      return;
    }
    try {
      setSendingAdminMsg(true);
      const thread = supportThreads.find((t) => t.threadId === selectedThreadId);
      const res = await adminFetch('/api/admin/pro/messages', {
        method: 'POST',
        body: JSON.stringify({
          threadId: selectedThreadId,
          userEmail: thread?.userEmail,
          userName: thread?.userName,
          text: adminMsgText.trim() || undefined,
          promoCode: adminMsgPromoCode.trim() || undefined,
          imageDataUrl: adminMsgImageUrl || undefined,
          voiceDataUrl: adminMsgVoiceUrl || undefined,
          voiceDurationSec: adminRecordSec || undefined,
        }),
      });
      if (res.ok) {
        setAdminMsgText('');
        setAdminMsgPromoCode('');
        setAdminMsgImageUrl(null);
        setAdminMsgVoiceUrl(null);
        setStatusMessage('Reply & Promo Code sent to user inbox!');
        await loadSupportThreads();
      }
    } catch (err: any) {
      setDataError(err.message || 'Failed to send reply.');
    } finally {
      setSendingAdminMsg(false);
    }
  };

  useEffect(() => {
    if (!adminProfile) return;
    loadDashboard();
    loadAdminReviews();
    loadVipRequests();
    loadPaymentMethods();
    loadPromoCodes();
    loadSupportThreads();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminProfile]);

  useEffect(() => {
    if (!adminProfile) return;
    if (activeTab === 'reviews') {
      loadAdminReviews();
    } else if (activeTab === 'vip_payments') {
      loadVipRequests();
      loadPaymentMethods();
    } else if (activeTab === 'pro_promo_inbox') {
      loadPromoCodes();
      loadSupportThreads();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, adminProfile]);

  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginPassword.trim()) return;
    await signInAdminWithCredentials(loginEmail, loginPassword);
  };

  const handleManualCmsSync = async () => {
    try {
      setSyncingCms(true);
      setStatusMessage(null);
      setDataError(null);
      const res = await adminFetch('/api/admin/cms/sync', {
        method: 'POST',
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to synchronize catalog');
      }
      setStatusMessage(
        data.syncResult?.message ||
          'Synchronized Git-based JSON catalog (data/catalog.json).'
      );
      await loadDashboard();
    } catch (err: any) {
      setDataError(err.message);
    } finally {
      setSyncingCms(false);
    }
  };

  const handleOpenEditApp = (app?: any) => {
    if (app) {
      setEditingAppId(app.id);
      setPackageManuallyEdited(true);
      const existingShots =
        Array.isArray(app.screenshotUrls) && app.screenshotUrls.length > 0
          ? app.screenshotUrls
          : [
              app.bannerKey ||
                app.iconKey ||
                DEFAULT_CATALOG_BANNER,
            ];
      setAppForm({
        name: app.name || '',
        nameBn: app.nameBn || '',
        packageName: app.packageName || 'com.speedx.app',
        developerId: app.developerId || 1,
        appType: app.appType === 'game' ? 'game' : 'app',
        versionName: app.versionName || '1.0.0',
        minimumAndroidVersion:
          app.minimumAndroidVersion || 'Android 5.0+ (Lollipop, API 21)',
        architecture:
          app.architecture || 'arm64-v8a,armeabi-v7a,x86,x86_64',
        fileSizeMb: app.fileSizeMb || 24.5,
        languages: app.languages || 'English 72 more',
        ageRating: app.ageRating || 'Everyone',
        permissionsCount: app.permissionsCount ?? 29,
        signatureFingerprint:
          app.signatureFingerprint ||
          '8e2599af15ca46ab4fc528670bf2dc0008b44604',
        changelog:
          app.changelog ||
          `v${app.versionName || '1.0.0'} Release Notes for ${app.name}`,
        downloadUrl: app.downloadUrl || app.sourceUrl || '',
        shortDescription: app.shortDescription || '',
        shortDescriptionBn: app.shortDescriptionBn || '',
        description: app.description || '',
        descriptionBn: app.descriptionBn || '',
        iconKey:
          app.iconKey ||
          app.iconUrl ||
          DEFAULT_CATALOG_BANNER,
        screenshotUrls: existingShots,
        videoUrl: app.videoUrl || '',
        status: app.status || 'published',
        sourceType: app.sourceType || 'mediafire_external',
        redistributionAuthorized:
          app.redistributionAuthorized !== undefined
            ? Boolean(app.redistributionAuthorized)
            : true,
        licenseType: app.licenseType || 'Authorized Redistribution',
        isFeatured: Boolean(app.isFeatured),
        categoryIds:
          Array.isArray(app.categoryIds) && app.categoryIds.length > 0
            ? app.categoryIds
            : [dashboardData?.categories?.[0]?.id || 1],
      });
    } else {
      setEditingAppId(null);
      setPackageManuallyEdited(false);
      setAppForm({
        name: '',
        nameBn: '',
        packageName: 'com.brother.newapp',
        developerId: dashboardData?.developers?.[0]?.id || 1,
        appType: 'app',
        versionName: '1.0.0',
        minimumAndroidVersion: 'Android 5.0+ (Lollipop, API 21)',
        architecture: 'arm64-v8a,armeabi-v7a,x86,x86_64',
        fileSizeMb: 24.5,
        languages: 'English 72 more',
        ageRating: 'Everyone',
        permissionsCount: 29,
        signatureFingerprint: '8e2599af15ca46ab4fc528670bf2dc0008b44604',
        changelog: 'v1.0.0 Initial verified release.',
        downloadUrl: '',
        shortDescription: '',
        shortDescriptionBn: '',
        description: '',
        descriptionBn: '',
        iconKey: DEFAULT_CATALOG_BANNER,
        screenshotUrls: [
          DEFAULT_CATALOG_BANNER,
        ],
        videoUrl: '',
        status: 'published',
        sourceType: 'mediafire_external',
        redistributionAuthorized: true,
        licenseType: 'Authorized Redistribution',
        isFeatured: false,
        categoryIds: dashboardData?.categories?.[0]
          ? [dashboardData.categories[0].id]
          : [1],
      });
    }
    setShowAppForm(true);
  };

  const handleUploadFile = async (
    file: File,
    target: 'icon' | 'screenshot' | 'video'
  ) => {
    try {
      setUploadingMedia(`Uploading ${file.name}...`);
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
      });
      reader.readAsDataURL(file);
      const dataBase64 = await base64Promise;

      const res = await adminFetch('/api/admin/upload-media', {
        method: 'POST',
        body: JSON.stringify({
          filename: file.name,
          dataBase64,
          mediaType: target === 'video' ? 'video' : 'image',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Upload failed');

      if (target === 'icon') {
        setAppForm((prev) => ({ ...prev, iconKey: data.url }));
        setStatusMessage(`Uploaded app icon: ${data.filename}`);
      } else if (target === 'video') {
        setAppForm((prev) => ({ ...prev, videoUrl: data.url }));
        setStatusMessage(`Uploaded promo video: ${data.filename}`);
      } else if (target === 'screenshot') {
        setAppForm((prev) => ({
          ...prev,
          screenshotUrls: [...prev.screenshotUrls.filter((u) => u.trim()), data.url],
        }));
        setStatusMessage(`Uploaded screenshot: ${data.filename}`);
      }
    } catch (err: any) {
      setDataError(`Upload error: ${err.message}`);
    } finally {
      setUploadingMedia(null);
    }
  };

  const handleUploadMultipleScreenshots = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    for (let i = 0; i < files.length; i++) {
      await handleUploadFile(files[i], 'screenshot');
    }
  };

  const submitAppWithStatus = async (
    overrideStatus?: 'draft' | 'published' | 'unpublished'
  ) => {
    try {
      setStatusMessage(null);
      setDataError(null);
      const targetStatus = overrideStatus || appForm.status || 'published';
      const cleanScreenshots = appForm.screenshotUrls
        .map((u) => u.trim())
        .filter(Boolean);

      if (
        isTemporaryBlobUrl(appForm.iconKey) ||
        isLocalFilesystemPath(appForm.iconKey)
      ) {
        throw new Error(
          'App Icon cannot use a temporary blob: or local file path. Please upload the image file or use a permanent HTTPS / storage URL.'
        );
      }

      const invalidShot = cleanScreenshots.find(
        (u) => isTemporaryBlobUrl(u) || isLocalFilesystemPath(u)
      );
      if (invalidShot) {
        throw new Error(
          'Screenshots cannot use temporary blob: or local file paths. Please upload the image files or enter permanent HTTPS / storage URLs.'
        );
      }

      const safeIconKey =
        normalizeAppImageUrl(appForm.iconKey) || appForm.iconKey.trim();

      const res = await adminFetch('/api/admin/apps', {
        method: 'POST',
        body: JSON.stringify({
          id: editingAppId,
          ...appForm,
          iconKey: safeIconKey,
          status: targetStatus,
          shortDescription:
            appForm.shortDescription.trim() ||
            appForm.description.trim().slice(0, 140),
          screenshotUrls: cleanScreenshots,
          bannerKey: cleanScreenshots[0] || safeIconKey,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save app');

      // Persist to Cloud Firestore and LocalStorage backup immediately and report honest sync outcome
      let cloudNote = '';
      if (data.app) {
        const cloudRes = await persistAppToCloudAndLocal(data.app);
        cloudNote = cloudRes.cloudSynced
          ? ' · Firestore synced'
          : ` · Firestore pending (${cloudRes.error || 'requires verified Google admin login'})`;
      }

      const pgNote = data.app?.cmsSync?.postgresSynced
        ? ' · PostgreSQL saved'
        : '';
      const syncNote = data.app?.cmsSync?.message
        ? ` — ${data.app.cmsSync.message}`
        : '';
      setStatusMessage(
        `Saved & Published "${data.app.name}" (v${appForm.versionName}) [${data.app.status.toUpperCase()}]${pgNote}${cloudNote}${syncNote}`
      );
      setShowAppForm(false);
      await loadDashboard();
    } catch (err: any) {
      setDataError(err.message);
    }
  };

  const handleSaveApp = async (e: React.FormEvent) => {
    e.preventDefault();
    await submitAppWithStatus('published');
  };

  const handleStatusChange = async (
    appId: number,
    newStatus: 'draft' | 'published' | 'unpublished' | 'archived'
  ) => {
    try {
      setStatusMessage(null);
      setDataError(null);
      const res = await adminFetch(`/api/admin/apps/${appId}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Status change failed');
      setStatusMessage(
        `Updated "${data.app.name}" status to [${newStatus.toUpperCase()}] in data/catalog.json.`
      );
      await loadDashboard();
    } catch (err: any) {
      setDataError(err.message);
    }
  };

  const handleDeleteApp = async (appId: number) => {
    try {
      setStatusMessage(null);
      setDataError(null);
      const appToDelete = (dashboardData?.apps || []).find((a: any) => a.id === appId);
      const res = await adminFetch(`/api/admin/apps/${appId}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Delete failed');

      // Purge permanently from LocalStorage and Cloud Firestore
      if (appToDelete) {
        if (appToDelete.slug) await removeAppFromPersistence(appToDelete.slug);
        if (appToDelete.id) await removeAppFromPersistence(appToDelete.id);
      }
      await removeAppFromPersistence(appId);

      setConfirmDeleteId(null);
      if (previewApp?.id === appId) {
        setPreviewApp(null);
      }
      setStatusMessage(
        `Permanently deleted "${data.app?.name || appToDelete?.name || `App #${appId}`}" from database, Git JSON, and Cloud Firestore.`
      );
      await loadDashboard();
    } catch (err: any) {
      setDataError(err.message);
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await adminFetch('/api/admin/categories', {
        method: 'POST',
        body: JSON.stringify(catForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create category');
      setStatusMessage(`Created category "${data.category.name}".`);
      setShowCatModal(false);
      setCatForm({
        name: '',
        nameBn: '',
        description: '',
        categoryType: 'app',
      });
      await loadDashboard();
    } catch (err: any) {
      setDataError(err.message);
    }
  };

  // Core Signed Quarantine Upload Workflow
  const executeSignedUploadPipeline = async (
    fileToUpload: File | { name: string; bytes: Uint8Array }
  ) => {
    try {
      setUploadError(null);
      setUploadResult(null);
      setUploadProgress(10);
      setUploadStage('1/3 Initiating signed quarantine upload URL...');

      const targetApp = (dashboardData?.apps || []).find(
        (a: any) => a.id === Number(uploadAppId)
      );
      if (!targetApp) {
        throw new Error('Please select a target application first.');
      }

      const fileName = fileToUpload.name;
      const fileBytes =
        fileToUpload instanceof File
          ? new Uint8Array(await fileToUpload.arrayBuffer())
          : fileToUpload.bytes;

      const initRes = await adminFetch('/api/admin/uploads/initiate', {
        method: 'POST',
        body: JSON.stringify({
          fileName,
          fileSize: fileBytes.byteLength,
          packageName: targetApp.packageName,
        }),
      });
      const initData = await initRes.json();
      if (!initRes.ok) {
        throw new Error(initData.error || 'Upload initiation rejected.');
      }

      setUploadProgress(45);
      setUploadStage(
        `2/3 Uploading ${formatBytes(
          fileBytes.byteLength
        )} to quarantine (${initData.storageProvider})...`
      );

      const putRes = await fetch(initData.uploadUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/vnd.android.package-archive',
        },
        body: fileBytes as unknown as BodyInit,
      });

      if (!putRes.ok) {
        const putErr = await putRes.json().catch(() => ({}));
        throw new Error(
          putErr.error || 'Binary transfer to quarantine storage failed.'
        );
      }

      setUploadProgress(80);
      setUploadStage(
        '3/3 Verifying ZIP/APK header, AndroidManifest.xml, SHA-256 hash & running malware scan...'
      );

      const completeRes = await adminFetch('/api/admin/uploads/complete', {
        method: 'POST',
        body: JSON.stringify({
          appId: targetApp.id,
          fileKey: initData.fileKey,
          fileName,
          versionName,
          versionCode: Number(versionCode),
          minimumAndroidVersion: minAndroid,
          changelog,
          changelogBn,
          externalDownloadUrl,
        }),
      });

      const completeData = await completeRes.json();
      if (!completeRes.ok) {
        throw new Error(
          completeData.error || 'Package validation or scan rejected the file.'
        );
      }

      setUploadProgress(100);
      setUploadStage('Complete');
      setUploadResult(completeData);
      await loadDashboard();
    } catch (err: any) {
      setUploadError(err.message || 'Upload workflow failed.');
      setUploadStage(null);
      setUploadProgress(0);
    }
  };

  const handleGenerateAndUploadValidApk = async (
    format: 'apk' | 'xapk_split' = 'apk'
  ) => {
    const targetApp = (dashboardData?.apps || []).find(
      (a: any) => a.id === Number(uploadAppId)
    );
    if (!targetApp) return;

    const res = await fetch(
      `/api/storage/sample-apk?packageName=${encodeURIComponent(
        targetApp.packageName
      )}&versionName=${encodeURIComponent(versionName)}&format=${format}`
    );
    const arrayBuffer = await res.arrayBuffer();
    const ext = format === 'xapk_split' ? 'xapk' : 'apk';
    await executeSignedUploadPipeline({
      name: `${targetApp.slug}-${versionName}.${ext}`,
      bytes: new Uint8Array(arrayBuffer),
    });
  };

  const handleTestMalformedRejection = async () => {
    const corruptedBytes = new TextEncoder().encode(
      'MZ-corrupted-non-apk-binary-payload-over-64-bytes-long-to-test-quarantine-rejection-gate'
    );
    await executeSignedUploadPipeline({
      name: 'corrupted-build.apk',
      bytes: corruptedBytes,
    });
  };

  const handleUpdateTakedown = async (
    id: number,
    status: 'under_investigation' | 'action_taken_removed' | 'rejected'
  ) => {
    try {
      const res = await adminFetch(`/api/admin/takedowns/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          status,
          adminResolutionNotes: `Actioned by ${adminProfile?.email} via Admin Console (${status}).`,
        }),
      });
      if (!res.ok) throw new Error('Failed to update takedown status.');
      setStatusMessage(`Takedown request #${id} updated to [${status}].`);
      await loadDashboard();
    } catch (err: any) {
      setDataError(err.message);
    }
  };

  // ==========================================
  // UNAUTHENTICATED / LIQUID ADMIN LOGIN GATE
  // ==========================================
  if (!adminProfile) {
    return (
      <div className="max-w-lg mx-auto px-4 py-14 animate-smooth-enter">
        <div
          className={`relative p-8 rounded-[28px] overflow-hidden liquid-glass-card space-y-6 ${
            isDark
              ? 'text-slate-100'
              : 'bg-white border border-slate-200 shadow-xl text-slate-900'
          }`}
        >
          {/* Ambient Liquid Blobs */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden opacity-35">
            <div className="liquid-blob-1 absolute -top-16 -left-16 w-48 h-48 bg-emerald-500/35 blur-2xl" />
            <div className="liquid-blob-2 absolute -bottom-16 -right-12 w-52 h-52 bg-cyan-500/30 blur-2xl" />
          </div>

          <div className="relative z-10 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl brand-gradient-bg flex items-center justify-center mx-auto text-slate-950 shadow-lg shadow-emerald-500/25">
              <Lock className="w-6 h-6" />
            </div>
            <div className="text-xs font-mono uppercase tracking-wider text-emerald-400 pt-1">
              Restricted RBAC Console · Auto-Configured
            </div>
            <h1 className="text-2xl font-bold font-display">
              Brother Store Admin Authentication
            </h1>
            <p className="text-xs text-slate-400 leading-relaxed">
              Sign in via Google OAuth or auto-configured server admin credentials to manage apps, MediaFire links, and database records.
            </p>
          </div>

          {authError && (
            <div className="relative z-10 p-3.5 rounded-2xl border border-red-500/40 bg-red-500/10 text-xs text-red-300 text-left">
              {authError}
            </div>
          )}

          {/* Primary Method: 4 Distinct Social Login Buttons */}
          <div className="relative z-10 space-y-2.5">
            <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400 text-center">
              Super Admin Quick Authentication
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              {/* 1. Google OAuth */}
              <button
                type="button"
                disabled={authLoading}
                onClick={signInAdmin}
                className="py-3 px-3 rounded-xl border border-emerald-500/40 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                <span className="font-display font-black text-sm">G</span>
                <span>Google</span>
              </button>

              {/* 2. Telegram OAuth */}
              <button
                type="button"
                disabled={authLoading}
                onClick={signInAdmin}
                className="py-3 px-3 rounded-xl border border-sky-500/40 bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                <span className="font-display font-black text-sm">✈</span>
                <span>Telegram</span>
              </button>

              {/* 3. Facebook OAuth */}
              <button
                type="button"
                disabled={authLoading}
                onClick={signInAdmin}
                className="py-3 px-3 rounded-xl border border-blue-500/40 bg-blue-500/15 hover:bg-blue-500/25 text-blue-300 font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                <span className="font-display font-black text-sm">f</span>
                <span>Facebook</span>
              </button>

              {/* 4. Twitter / X OAuth */}
              <button
                type="button"
                disabled={authLoading}
                onClick={signInAdmin}
                className="py-3 px-3 rounded-xl border border-slate-600 bg-slate-800/80 hover:bg-slate-700 text-slate-200 font-bold text-xs transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                <span className="font-display font-black text-sm">𝕏</span>
                <span>Twitter (X)</span>
              </button>
            </div>
          </div>

          {/* Secondary Method: Secure Admin Email & Password Sign-In */}
          <div className="relative z-10 pt-4 border-t border-white/10 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-slate-300">
                Administrator Credentials Sign-In
              </span>
            </div>

            <form onSubmit={handlePasswordSignIn} className="space-y-3 text-xs">
              <div>
                <label className="block text-slate-400 mb-1">Administrator Email</label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="Enter your authorized admin email"
                  className={`liquid-input-glow w-full px-3.5 py-2.5 rounded-xl border font-mono ${
                    isDark
                      ? 'bg-[#080D18]/90 border-white/10 text-slate-100 placeholder:text-slate-600'
                      : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400'
                  }`}
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">
                  Administrator Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Enter your confidential password"
                    className={`liquid-input-glow w-full pl-3.5 pr-10 py-2.5 rounded-xl border font-mono ${
                      isDark
                        ? 'bg-[#080D18]/90 border-white/10 text-slate-100 placeholder:text-slate-600'
                        : 'bg-slate-50 border-slate-300 text-slate-900 placeholder:text-slate-400'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200 transition-colors"
                    title={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>
              <button
                type="submit"
                disabled={authLoading || !loginEmail.trim() || !loginPassword.trim()}
                className="w-full py-3 px-4 rounded-xl border border-emerald-500/50 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 font-bold transition-colors disabled:opacity-50 cursor-pointer"
              >
                Sign In to Control Portal
              </button>
            </form>
          </div>

          <div className="relative z-10 pt-4 border-t border-white/10 text-[11px] text-slate-400 font-mono space-y-1 text-center">
            <div className="text-emerald-400">
              ✓ Environment Variables &amp; Database Values Automatically Configured
            </div>
            <div>
              Shared Content Source: Git-Based JSON (data/catalog.json)
            </div>
          </div>
        </div>
      </div>
    );
  }

  const metrics = dashboardData?.metrics;
  const cmsStatus = dashboardData?.cmsStatus;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6 animate-smooth-enter">
      {/* Command Center Top Header */}
      <div
        className={`relative rounded-3xl p-6 sm:p-8 border shadow-xl overflow-hidden ${
          isDark
            ? 'bg-gradient-to-br from-[#0F172A]/95 via-[#0B111E]/95 to-[#070B14]/95 border-emerald-500/30 shadow-emerald-950/30 text-white'
            : 'bg-white/95 border-slate-200/90 shadow-slate-200/60 text-slate-900'
        }`}
      >
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-emerald-500/12 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-24 -left-24 w-64 h-64 bg-cyan-500/12 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-4">
            <div className="relative w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-gradient-to-tr from-emerald-500 via-cyan-500 to-teal-400 p-[2px] shadow-lg shadow-emerald-500/25 flex-shrink-0 overflow-hidden">
              <div className="w-full h-full rounded-[14px] bg-[#0B0F17] flex items-center justify-center overflow-hidden">
                <img
                  src="/assets/aistudio/Brother_Store_RK_1MB_d40c9314.jpg"
                  alt="Brother Store RK Logo"
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="px-2.5 py-0.5 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-emerald-500 font-bold">
                  ADMIN CONSOLE
                </span>
                <span className="opacity-40">·</span>
                <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                  {adminProfile.email}
                </span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight mt-1 font-display">
                Brother Store Control Hub
              </h1>
              <p className={`text-xs mt-0.5 ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                Catalog Operations · Promo Code Activation Engine · Verified APK Delivery
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleManualCmsSync}
              disabled={syncingCms}
              className={`px-3.5 py-2 text-xs font-bold rounded-xl border inline-flex items-center gap-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
                isDark
                  ? 'border-cyan-500/40 bg-cyan-950/40 text-cyan-300 hover:bg-cyan-900/50'
                  : 'border-cyan-300 bg-cyan-50 text-cyan-800 hover:bg-cyan-100'
              }`}
            >
              <GitBranch className="w-4 h-4 text-cyan-500" />
              <span>{syncingCms ? 'Syncing...' : 'Sync Git JSON'}</span>
            </button>
            <button
              type="button"
              onClick={loadDashboard}
              disabled={loadingData}
              className={`px-3.5 py-2 text-xs font-bold rounded-xl border inline-flex items-center gap-2 transition whitespace-nowrap shrink-0 cursor-pointer ${
                isDark
                  ? 'border-slate-700 bg-slate-800/80 text-slate-200 hover:bg-slate-700'
                  : 'border-slate-300 bg-slate-100 text-slate-800 hover:bg-slate-200'
              }`}
            >
              <RefreshCw className={`w-4 h-4 ${loadingData ? 'animate-spin' : ''}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => handleOpenEditApp()}
              className="px-4 py-2 text-xs font-extrabold bg-emerald-500 hover:bg-emerald-400 text-slate-950 rounded-xl inline-flex items-center gap-1.5 shadow-md shadow-emerald-500/20 transition whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add New App</span>
            </button>
            <button
              type="button"
              onClick={signOutAdmin}
              className={`px-3.5 py-2 text-xs font-bold rounded-xl border inline-flex items-center gap-1.5 transition whitespace-nowrap shrink-0 cursor-pointer ${
                isDark
                  ? 'border-rose-500/40 bg-rose-950/30 text-rose-300 hover:bg-rose-900/40'
                  : 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
              }`}
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>

        {/* 4 Clean KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
          <div
            className={`p-4 rounded-2xl border shadow-sm transition-colors ${
              isDark
                ? 'bg-slate-900/75 border-emerald-500/25'
                : 'bg-emerald-50/60 border-emerald-200'
            }`}
          >
            <div className="text-[11px] font-mono text-emerald-500 font-bold uppercase tracking-wider flex items-center justify-between">
              <span>Catalog Apps</span>
              <HardDrive className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums mt-1.5">
              {dashboardData?.apps?.length || 0}
            </div>
            <div className={`text-[11px] mt-1 font-mono ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Cloud &amp; JSON Synced
            </div>
          </div>

          <div
            className={`p-4 rounded-2xl border shadow-sm transition-colors ${
              isDark
                ? 'bg-slate-900/75 border-cyan-500/25'
                : 'bg-cyan-50/60 border-cyan-200'
            }`}
          >
            <div className="text-[11px] font-mono text-cyan-500 font-bold uppercase tracking-wider flex items-center justify-between">
              <span>APK Downloads</span>
              <Activity className="w-4 h-4 text-cyan-500" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums mt-1.5">
              {(metrics?.totalDownloads || 0).toLocaleString()}
            </div>
            <div className={`text-[11px] mt-1 font-mono ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              SHA-256 Verified Delivery
            </div>
          </div>

          <div
            className={`p-4 rounded-2xl border shadow-sm transition-colors ${
              isDark
                ? 'bg-slate-900/75 border-amber-500/25'
                : 'bg-amber-50/70 border-amber-200'
            }`}
          >
            <div className="text-[11px] font-mono text-amber-500 font-bold uppercase tracking-wider flex items-center justify-between">
              <span>Active Promo Codes</span>
              <Ticket className="w-4 h-4 text-amber-500" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums mt-1.5">
              {promoCodes.filter((p) => (p.status || (p.active ? 'active' : 'expired')) === 'active').length}
            </div>
            <div className={`text-[11px] mt-1 font-mono ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              {promoCodes.filter((p) => p.status === 'used' || (p.usedCount || 0) >= (p.maxUses || 1)).length} Used · {vipRequests.filter((r) => r.status === 'pending').length} Pending VIP
            </div>
          </div>

          <div
            className={`p-4 rounded-2xl border shadow-sm transition-colors ${
              isDark
                ? 'bg-slate-900/75 border-purple-500/25'
                : 'bg-purple-50/60 border-purple-200'
            }`}
          >
            <div className="text-[11px] font-mono text-purple-500 font-bold uppercase tracking-wider flex items-center justify-between">
              <span>User Reviews</span>
              <MessageSquare className="w-4 h-4 text-purple-500" />
            </div>
            <div className="text-2xl sm:text-3xl font-extrabold font-mono tabular-nums mt-1.5">
              {adminReviews.length}
            </div>
            <div className={`text-[11px] mt-1 font-mono ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
              Live Marketplace Feed
            </div>
          </div>
        </div>
      </div>

      {/* Persistent Shared Content Storage (Git-Based JSON CMS) Status Strip */}
      {cmsStatus && (
        <div
          className={`p-4 rounded-xl border flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs ${
            isDark
              ? 'bg-[#111726] border-slate-800/90'
              : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 font-mono">
            <GitBranch className="w-4 h-4 text-emerald-500 shrink-0" />
            <span className={`font-semibold ${isDark ? 'text-emerald-400' : 'text-emerald-700'}`}>
              Git-Based JSON Store:
            </span>
            <span className={isDark ? 'text-slate-100' : 'text-slate-900'}>
              {cmsStatus.catalogFilePath}
            </span>
            <span className={isDark ? 'text-slate-500' : 'text-slate-400'}>·</span>
            <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
              Rev #{cmsStatus.revision} ({formatBytes(cmsStatus.catalogFileBytes)})
            </span>
            {cmsStatus.catalogSha256 && (
              <>
                <span className={isDark ? 'text-slate-500' : 'text-slate-400'}>·</span>
                <span className={isDark ? 'text-slate-300' : 'text-slate-600'}>
                  SHA-256: {cmsStatus.catalogSha256.slice(0, 12)}...
                </span>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
            <span
              className={
                cmsStatus.postgresConnected
                  ? 'text-emerald-400 font-semibold'
                  : 'text-amber-400'
              }
            >
              {cmsStatus.postgresConnected
                ? 'PostgreSQL Connected'
                : 'PostgreSQL Offline (Local JSON fallback)'}
            </span>
            <span className="text-slate-600">·</span>
            <span
              className={
                cmsStatus.githubSyncConfigured
                  ? 'text-emerald-400'
                  : 'text-slate-400'
              }
            >
              {cmsStatus.githubSyncConfigured
                ? `GitHub Sync (${cmsStatus.githubRepo})`
                : 'Local JSON Active'}
            </span>
            <button
              type="button"
              disabled={backupBusy}
              onClick={handleExportBackup}
              className="px-2.5 py-1 rounded-lg border border-slate-700 hover:border-emerald-500/60 text-slate-200 hover:text-emerald-300 transition-colors cursor-pointer"
            >
              Export Backup
            </button>
            <button
              type="button"
              disabled={backupBusy}
              onClick={() => backupFileInputRef.current?.click()}
              className="px-2.5 py-1 rounded-lg border border-slate-700 hover:border-cyan-500/60 text-slate-200 hover:text-cyan-300 transition-colors cursor-pointer"
            >
              Import Backup
            </button>
            <input
              ref={backupFileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportBackupFile}
            />
            <button
              type="button"
              onClick={() => {
                setTrashOpen(true);
                loadTrashItems();
              }}
              className="px-2.5 py-1 rounded-lg border border-slate-700 hover:border-amber-500/60 text-slate-200 hover:text-amber-300 transition-colors cursor-pointer inline-flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              <span>Trash ({cmsStatus.trashCount || 0})</span>
            </button>
          </div>
        </div>
      )}

      {/* Navigation Tabs */}
      <div
        className={`flex items-center gap-1.5 overflow-x-auto p-1.5 rounded-2xl border ${
          isDark ? 'bg-[#0D1320]/90 border-slate-800' : 'bg-white/95 border-slate-200 shadow-sm'
        }`}
      >
        {(
          [
            {
              id: 'apps',
              label: `Apps (${dashboardData?.apps?.length || 0})`,
            },
            {
              id: 'ai_builder',
              label: 'Auto AI Builder',
            },
            {
              id: 'pro_promo_inbox',
              label: `Promo Codes & Support (${promoCodes.length})`,
            },
            {
              id: 'vip_payments',
              label: `VIP Requests (${vipRequests.filter((r) => r.status === 'pending').length} Pending)`,
            },
            {
              id: 'bip_users',
              label: `VIP Users (${vipUsers.filter((u) => u.isPremiumActive).length} Active)`,
            },
            {
              id: 'ads',
              label: `Ads Manager (${adForm.requiredAdsPerDownload} Ads)`,
            },
            {
              id: 'publish_html',
              label: 'Publish HTML',
            },
            { id: 'overview', label: 'Audit Logs' },
            { id: 'uploads', label: 'APK Quarantine' },
            {
              id: 'takedowns',
              label: `Takedowns (${metrics?.pendingTakedowns || 0})`,
            },
            {
              id: 'reviews',
              label: `Reviews (${adminReviews.length})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`px-3.5 py-2 text-xs font-bold rounded-xl transition-all whitespace-nowrap shrink-0 cursor-pointer ${
              activeTab === tab.id
                ? 'bg-emerald-500 text-slate-950 shadow-sm'
                : isDark
                ? 'text-slate-300 hover:text-white hover:bg-slate-800/70'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {statusMessage && (
        <div className="p-4 rounded-xl border border-emerald-500/40 bg-emerald-500/10 text-xs text-emerald-300 flex items-center justify-between">
          <span>{statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {dataError && (
        <div className="p-4 rounded-xl border border-red-500/40 bg-red-500/10 text-xs text-red-300 flex items-center justify-between">
          <span>{dataError}</span>
          <button
            type="button"
            onClick={() => setDataError(null)}
            className="text-slate-400 hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* AUTO AI APP DETAILS BUILDER TAB */}
      {activeTab === 'ai_builder' && dashboardData && (
        <AutoAiAppBuilderPanel
          adminFetch={adminFetch}
          categories={dashboardData.categories || []}
          developers={dashboardData.developers || []}
          isDark={isDark}
          onSaved={(savedApp, status) => {
            setStatusMessage(
              status === 'published'
                ? `Published "${savedApp.name}" via Auto AI App Builder.`
                : `Saved draft "${savedApp.name}" via Auto AI App Builder.`
            );
            void loadDashboard();
          }}
        />
      )}

      {/* TAB 1: APP & DRAFT MANAGEMENT WORKFLOW DATA GRID */}
      {activeTab === 'apps' && dashboardData && (() => {
        const allApps: any[] = dashboardData.apps || [];
        const statusCounts = {
          all: allApps.length,
          published: allApps.filter((a) => a.status === 'published').length,
          draft: allApps.filter((a) => a.status === 'draft').length,
          unpublished: allApps.filter(
            (a) => a.status === 'unpublished' || a.status === 'archived'
          ).length,
        };

        const qTrim = gridSearch.trim().toLowerCase();
        const filteredGridApps = allApps
          .filter((app) => {
            if (gridStatusFilter === 'published' && app.status !== 'published')
              return false;
            if (gridStatusFilter === 'draft' && app.status !== 'draft')
              return false;
            if (
              gridStatusFilter === 'unpublished' &&
              app.status !== 'unpublished' &&
              app.status !== 'archived'
            )
              return false;

            if (!qTrim) return true;
            const catMatch = (app.categoryNames || []).some((c: string) =>
              c.toLowerCase().includes(qTrim)
            );
            return (
              (app.name && app.name.toLowerCase().includes(qTrim)) ||
              (app.nameBn && app.nameBn.toLowerCase().includes(qTrim)) ||
              (app.packageName &&
                app.packageName.toLowerCase().includes(qTrim)) ||
              catMatch
            );
          })
          .sort((a, b) => {
            if (gridSortBy === 'name') {
              return String(a.name).localeCompare(String(b.name));
            }
            if (gridSortBy === 'downloads') {
              return (b.downloadCount || 0) - (a.downloadCount || 0);
            }
            if (gridSortBy === 'status') {
              return String(a.status).localeCompare(String(b.status));
            }
            return (
              new Date(b.updatedAt || 0).getTime() -
              new Date(a.updatedAt || 0).getTime()
            );
          });

        return (
          <div className="space-y-5">
            {/* Top Description & Primary Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs text-slate-400">
                Inspect all applications with their current publication status, icon and screenshot URLs, version, category, and MediaFire download URL. Use Edit, Publish, and Delete controls on any entry.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowCatModal(true)}
                  className="px-3 py-2 text-xs font-semibold rounded-lg border border-slate-700 hover:border-emerald-500 inline-flex items-center gap-1.5"
                >
                  <FolderPlus className="w-3.5 h-3.5 text-emerald-500" />
                  <span>New Category</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleOpenEditApp()}
                  className="px-3.5 py-2 text-xs font-bold bg-emerald-500 text-slate-950 rounded-lg hover:bg-emerald-400 inline-flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add New App</span>
                </button>
              </div>
            </div>

            {/* Featured App Spotlight Manager (Select App, Upload Persistent Thumbnail & Live Preview) */}
            <FeaturedSpotlightEditor
              apps={allApps}
              adminFetch={adminFetch}
              isDark={isDark}
              onSaved={() => {
                loadDashboard();
              }}
            />

            {/* Data Grid Toolbar: Search, Publication Status Filter Tabs & Sort */}
            <div
              className={`p-3.5 rounded-xl border flex flex-col lg:flex-row lg:items-center justify-between gap-3 text-xs ${
                isDark
                  ? 'bg-[#111726] border-slate-800'
                  : 'bg-white border-slate-200'
              }`}
            >
              {/* Status Filter Segmented Controls */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: 'all', label: `All Apps (${statusCounts.all})` },
                    {
                      id: 'published',
                      label: `Published (${statusCounts.published})`,
                    },
                    { id: 'draft', label: `Drafts (${statusCounts.draft})` },
                    {
                      id: 'unpublished',
                      label: `Unpublished (${statusCounts.unpublished})`,
                    },
                  ] as const
                ).map((filterTab) => (
                  <button
                    key={filterTab.id}
                    type="button"
                    onClick={() => setGridStatusFilter(filterTab.id)}
                    className={`px-3 py-1.5 rounded-lg font-mono text-[11px] font-semibold transition-colors ${
                      gridStatusFilter === filterTab.id
                        ? 'bg-emerald-500 text-slate-950'
                        : isDark
                        ? 'bg-[#0B0F17] text-slate-300 hover:text-white border border-slate-800'
                        : 'bg-slate-100 text-slate-700 hover:text-slate-900'
                    }`}
                  >
                    {filterTab.label}
                  </button>
                ))}
              </div>

              {/* Search Input & Column Sort */}
              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 sm:w-64">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={gridSearch}
                    onChange={(e) => setGridSearch(e.target.value)}
                    placeholder="Filter by name, package ID, category..."
                    className={`w-full pl-8 pr-7 py-1.5 rounded-lg border text-xs ${
                      isDark
                        ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                  {gridSearch && (
                    <button
                      type="button"
                      onClick={() => setGridSearch('')}
                      className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <div className="inline-flex items-center gap-1.5">
                  <ArrowUpDown className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  <select
                    value={gridSortBy}
                    onChange={(e) => setGridSortBy(e.target.value as any)}
                    aria-label="Sort applications data grid"
                    className={`px-2.5 py-1.5 rounded-lg border font-mono text-[11px] ${
                      isDark
                        ? 'bg-[#0B0F17] border-slate-800 text-slate-200'
                        : 'bg-slate-50 border-slate-300 text-slate-800'
                    }`}
                  >
                    <option value="updatedAt">Sort: Recently Updated</option>
                    <option value="name">Sort: App Name (A–Z)</option>
                    <option value="status">Sort: Publication Status</option>
                    <option value="downloads">Sort: Most Downloads</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Cyber Search Filter Active Status Bar */}
            {(gridSearch.trim() || gridStatusFilter !== 'all') && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-cyan-950/40 border border-cyan-500/40 text-xs text-cyan-200">
                <div className="flex items-center gap-2.5">
                  <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping shrink-0" />
                  <div className="leading-snug">
                    <span className="font-bold text-white">
                      সার্চ ও ফিল্টার মোড চালু:
                    </span>{' '}
                    <span>
                      {gridSearch.trim() ? `"${gridSearch}" দিয়ে ` : ''}
                      {filteredGridApps.length} টি অ্যাপ পাওয়া গেছে (মোট {statusCounts.all} টি অ্যাপ ডেটাবেসে সম্পূর্ণ নিরাপদ রয়েছে)।{' '}
                      <strong className="text-emerald-300">কোনো অ্যাপ ডিলিট হয়নি!</strong>
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setGridSearch('');
                    setGridStatusFilter('all');
                  }}
                  className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 font-bold text-xs border border-cyan-500/40 flex items-center gap-1.5 shrink-0 self-start sm:self-auto cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                  <span>রিসেট / সব অ্যাপ দেখুন (Reset Search)</span>
                </button>
              </div>
            )}

            {/* Structured Applications Data Grid */}
            <div
              role="region"
              aria-label="Applications Management Data Grid"
              className={`rounded-2xl border overflow-hidden ${
                isDark
                  ? 'bg-[#111726] border-slate-800'
                  : 'bg-white border-slate-200 shadow-xs'
              }`}
            >
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr
                      className={`border-b font-mono text-[11px] uppercase tracking-wider ${
                        isDark
                          ? 'border-slate-800 bg-[#0D1320] text-slate-400'
                          : 'border-slate-200 bg-slate-50 text-slate-500'
                      }`}
                    >
                      <th className="py-3.5 px-4">Application &amp; Package</th>
                      <th className="py-3.5 px-4">Category &amp; Type</th>
                      <th className="py-3.5 px-4">Version &amp; Downloads</th>
                      <th className="py-3.5 px-4">MediaFire / Assets</th>
                      <th className="py-3.5 px-4">Publication Status</th>
                      <th className="py-3.5 px-4 text-right">
                        Controls (Edit · Publish · Delete)
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60">
                    {filteredGridApps.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="py-14 px-4 text-center space-y-3.5"
                        >
                          <div className="w-12 h-12 mx-auto rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
                            <Search className="w-6 h-6" />
                          </div>
                          <div className={`font-bold text-base ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                            "{gridSearch}" দিয়ে কোনো অ্যাপ ফিল্টারে মেলেনি
                          </div>
                          <p className={`text-xs max-w-md mx-auto leading-relaxed ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                            কোনো অ্যাপ মুছে যায়নি বা ডিলিট হয়নি! আপনার ক্যাটালগের সব অ্যাপ সুরক্ষিত রয়েছে। শুধু ফিল্টার রিসেট করলেই সব অ্যাপ পুনরায় প্রদর্শিত হবে।
                          </p>
                          <div>
                            <button
                              type="button"
                              onClick={() => {
                                setGridSearch('');
                                setGridStatusFilter('all');
                              }}
                              className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-emerald-400 to-cyan-400 text-slate-950 font-black text-xs shadow-lg shadow-emerald-500/20 hover:scale-105 transition-all cursor-pointer"
                            >
                              রিসেট ফিল্টার / সব অ্যাপ দেখুন (Reset Search)
                            </button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredGridApps.map((app: any) => {
                        const isPublished = app.status === 'published';
                        const isDraft = app.status === 'draft';
                        return (
                          <tr
                            key={app.id}
                            className={`transition-colors ${
                              isDark
                                ? 'hover:bg-slate-800/35'
                                : 'hover:bg-slate-50/90'
                            }`}
                          >
                            {/* Column 1: App Icon, Name, and Package Name */}
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <img
                                  src={app.iconUrl || app.iconKey}
                                  alt={app.name}
                                  referrerPolicy="no-referrer"
                                  className="w-11 h-11 rounded-xl object-cover border border-slate-700/70 bg-slate-900 shrink-0"
                                />
                                <div className="min-w-0 space-y-0.5">
                                  <div className="font-bold text-slate-100 truncate max-w-[210px] font-display text-sm">
                                    {app.name}
                                  </div>
                                  {app.nameBn && (
                                    <div className="text-[11px] text-slate-400 truncate max-w-[210px]">
                                      {app.nameBn}
                                    </div>
                                  )}
                                  <div className="text-[11px] font-mono text-slate-400 truncate max-w-[210px]">
                                    {app.packageName}
                                  </div>
                                </div>
                              </div>
                            </td>

                            {/* Column 2: Category & Type */}
                            <td className="py-3.5 px-4">
                              <div className="font-medium text-slate-200">
                                {(app.categoryNames && app.categoryNames[0]) ||
                                  'General'}
                              </div>
                              <div className="text-[11px] font-mono uppercase text-slate-400 mt-0.5">
                                {app.appType === 'game' ? 'GAME' : 'APP'}
                                {app.isFeatured ? ' · FEATURED' : ''}
                              </div>
                            </td>

                            {/* Column 3: Version & Downloads (Tabular Numerals) */}
                            <td className="py-3.5 px-4 font-mono tabular-nums">
                              <div className="text-emerald-400 font-semibold">
                                v{app.versionName || '1.0.0'}
                              </div>
                              <div className="text-[11px] text-slate-400 mt-0.5">
                                {(app.downloadCount || 0).toLocaleString()} DL
                              </div>
                            </td>

                            {/* Column 4: MediaFire URL & Screenshots */}
                            <td className="py-3.5 px-4 font-mono text-[11px]">
                              <div>
                                {app.downloadUrl ? (
                                  <a
                                    href={app.downloadUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-emerald-400 hover:underline inline-flex items-center gap-1 max-w-[180px] truncate"
                                    title={app.downloadUrl}
                                  >
                                    <span className="truncate">
                                      {app.downloadUrl.includes('mediafire.com')
                                        ? 'MediaFire APK URL'
                                        : 'External APK URL'}
                                    </span>
                                    <ExternalLink className="w-3 h-3 shrink-0" />
                                  </a>
                                ) : (
                                  <span className="text-slate-500">
                                    No URL set
                                  </span>
                                )}
                              </div>
                              <div className="text-slate-400 mt-0.5">
                                {(app.screenshotUrls || []).length} screenshots
                              </div>
                            </td>

                            {/* Column 5: Current Publication Status */}
                            <td className="py-3.5 px-4 font-mono">
                              <div className="inline-flex items-center gap-2">
                                <span
                                  className={`w-2 h-2 rounded-full shrink-0 ${
                                    isPublished
                                      ? 'bg-emerald-400'
                                      : isDraft
                                      ? 'bg-amber-400'
                                      : 'bg-slate-500'
                                  }`}
                                />
                                <span
                                  className={
                                    isPublished
                                      ? 'text-emerald-400 font-bold'
                                      : isDraft
                                      ? 'text-amber-400 font-bold'
                                      : 'text-slate-300 font-semibold'
                                  }
                                >
                                  {app.status.toUpperCase()}
                                </span>
                              </div>
                              <div className="text-[10px] text-slate-500 tabular-nums mt-0.5">
                                {app.updatedAt
                                  ? new Date(app.updatedAt).toLocaleDateString()
                                  : 'Just now'}
                              </div>
                            </td>

                            {/* Column 6: Explicit Row Controls (Edit, Publish/Unpublish, Delete) */}
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                {/* Preview Button */}
                                <button
                                  type="button"
                                  onClick={() => setPreviewApp(app)}
                                  title="Preview App Details"
                                  className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-300 inline-flex items-center gap-1 transition-colors"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                  <span className="hidden xl:inline">
                                    Preview
                                  </span>
                                </button>

                                {/* 1. EDIT CONTROL */}
                                <button
                                  type="button"
                                  onClick={() => handleOpenEditApp(app)}
                                  className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-emerald-500 text-slate-100 font-semibold inline-flex items-center gap-1.5 transition-colors"
                                >
                                  <Pencil className="w-3.5 h-3.5 text-emerald-400" />
                                  <span>Edit</span>
                                </button>

                                {/* 2. PUBLISH CONTROL (& Status Toggles) */}
                                {!isPublished ? (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleStatusChange(app.id, 'published')
                                    }
                                    className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold inline-flex items-center gap-1.5 transition-colors"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Publish</span>
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleStatusChange(app.id, 'unpublished')
                                    }
                                    title="Currently Published — Click to Unpublish"
                                    className="px-3 py-1.5 rounded-lg border border-amber-500/40 text-amber-300 hover:bg-amber-500/10 font-semibold transition-colors"
                                  >
                                    Unpublish
                                  </button>
                                )}

                                {!isDraft && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleStatusChange(app.id, 'draft')
                                    }
                                    className="px-2.5 py-1.5 rounded-lg border border-slate-700 text-slate-300 hover:border-amber-400 transition-colors"
                                  >
                                    Draft
                                  </button>
                                )}

                                {/* 3. DELETE CONTROL (with Inline Guard) */}
                                {confirmDeleteId === app.id ? (
                                  <span className="inline-flex items-center gap-1 pl-1">
                                    <button
                                      type="button"
                                      onClick={() => handleDeleteApp(app.id)}
                                      className="px-2.5 py-1.5 rounded-lg bg-red-500 text-white font-bold hover:bg-red-400 transition-colors"
                                    >
                                      Confirm Delete
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteId(null)}
                                      className="px-2 py-1.5 rounded-lg border border-slate-700 text-slate-400 hover:text-white transition-colors"
                                    >
                                      Cancel
                                    </button>
                                  </span>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteId(app.id)}
                                    className="px-3 py-1.5 rounded-lg border border-red-500/30 text-red-400 hover:bg-red-500/10 font-semibold inline-flex items-center gap-1.5 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                    <span>Delete</span>
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>

              {/* Data Grid Summary Footer */}
              <div
                className={`px-4 py-3 border-t flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono tabular-nums ${
                  isDark
                    ? 'border-slate-800 bg-[#0D1320] text-slate-400'
                    : 'border-slate-200 bg-slate-50 text-slate-500'
                }`}
              >
                <div>
                  Showing {filteredGridApps.length} of {allApps.length} total
                  entries ({statusCounts.published} Published ·{' '}
                  {statusCounts.draft} Draft · {statusCounts.unpublished}{' '}
                  Unpublished)
                </div>
                <div>Source: data/catalog.json (Git-Based JSON CMS)</div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* TAB: MONETAG & AD MANAGER (5 ADS PER INSTALL + POPUP ADS) */}
      {activeTab === 'ads' && (
        <div
          className={`p-6 rounded-2xl border space-y-6 ${
            isDark
              ? 'bg-[#111726] border-slate-800'
              : 'bg-white border-slate-200 shadow-xs'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800/70 pb-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
                <Sparkles className="w-4 h-4" />
                <span>ADSTERRA PUBLISHER #6189778 &amp; VIDEO ADS ENGINE</span>
              </div>
              <h2 className="text-lg font-bold font-display">
                Adsterra &amp; Video Ad Controller
              </h2>
              <p className="text-xs text-slate-400">
                Configure your Adsterra Zone ID (#6189778), Video Ad requirements, SmartLink URL, and periodic popup ads across Brother Store.
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveAdSettings} className="space-y-6 text-xs">
            {/* Global Switches */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <label
                className={`p-4 rounded-xl border flex items-center justify-between cursor-pointer ${
                  isDark
                    ? 'bg-[#0B0F17] border-slate-800'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div>
                  <div className="font-bold text-sm">
                    Enable Adsterra &amp; Video Ads Globally
                  </div>
                  <div className="text-slate-400 text-[11px]">
                    Activates verified banner units and video ad verification gates
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={adForm.enabled}
                  onChange={(e) =>
                    setAdForm((p) => ({ ...p, enabled: e.target.checked }))
                  }
                  className="w-4 h-4 accent-emerald-500"
                />
              </label>

              <label
                className={`p-4 rounded-xl border flex items-center justify-between cursor-pointer ${
                  isDark
                    ? 'bg-[#0B0F17] border-slate-800'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div>
                  <div className="font-bold text-sm">
                    Enable Periodic Popup Ads
                  </div>
                  <div className="text-slate-400 text-[11px]">
                    Occasionally displays a Monetag sponsored popup modal while browsing
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={adForm.popupEnabled}
                  onChange={(e) =>
                    setAdForm((p) => ({ ...p, popupEnabled: e.target.checked }))
                  }
                  className="w-4 h-4 accent-emerald-500"
                />
              </label>

              <label
                className={`p-4 rounded-xl border flex items-center justify-between cursor-pointer ${
                  isDark
                    ? 'bg-[#0B0F17] border-red-500/30'
                    : 'bg-red-50/40 border-red-200'
                }`}
              >
                <div>
                  <div className="font-bold text-sm text-red-400">
                    Strict Anti-AdBlocker Wall
                  </div>
                  <div className="text-slate-400 text-[11px]">
                    Blocks visitors with active AdBlocker from entering Brother Store
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={adForm.antiAdBlockEnabled}
                  onChange={(e) =>
                    setAdForm((p) => ({
                      ...p,
                      antiAdBlockEnabled: e.target.checked,
                    }))
                  }
                  className="w-4 h-4 accent-red-500"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-red-500/30 bg-red-500/10 text-xs">
              <div className="text-slate-200">
                <span className="font-bold text-red-300">
                  Anti-AdBlocker Verification Preview:
                </span>{' '}
                Test how the full-screen AdBlocker entry wall blocks visitors on public pages.
              </div>
              <button
                type="button"
                onClick={() => {
                  setSimulateAdBlock(true);
                  navigate('/');
                }}
                className="px-3.5 py-1.5 rounded-lg bg-red-500 hover:bg-red-400 text-white font-bold shrink-0"
              >
                Test AdBlocker Lock Screen on Storefront
              </button>
            </div>

            {/* Adsterra & Network Zone IDs */}
            <div className="p-4 rounded-xl border border-cyan-500/30 bg-cyan-500/5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-cyan-400 font-display flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  <span>Adsterra High Performance Ads Placement (ID: 6189778)</span>
                </div>
                <span className="text-[10px] font-mono text-cyan-300 px-2 py-0.5 rounded bg-cyan-500/20 border border-cyan-500/40">
                  Active Publisher Zone
                </span>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Adsterra ad units are displayed on the HomePage, Catalog, and AppDetailPage (banners 728x90, 300x250, native), and are strictly blocked on admin routes.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-medium mb-1 text-cyan-200">
                    Adsterra Zone / Placement ID *
                  </label>
                  <input
                    type="text"
                    value={adForm.adsterraId}
                    onChange={(e) =>
                      setAdForm((p) => ({ ...p, adsterraId: e.target.value.trim() }))
                    }
                    placeholder="6189778"
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${
                      isDark
                        ? 'bg-[#0B0F17] border-cyan-500/40 text-cyan-300'
                        : 'bg-white border-cyan-400 text-slate-900'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">
                    Ad Provider Display Name
                  </label>
                  <input
                    type="text"
                    value={adForm.providerName}
                    onChange={(e) =>
                      setAdForm((p) => ({ ...p, providerName: e.target.value }))
                    }
                    placeholder="Adsterra & Start.io Video Ads"
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${
                      isDark
                        ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* Additional Zone IDs & Direct Link */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium mb-1">
                  Optional Popunder / MultiTag Zone ID
                </label>
                <input
                  type="text"
                  value={adForm.monetagZoneId}
                  onChange={(e) =>
                    setAdForm((p) => ({ ...p, monetagZoneId: e.target.value }))
                  }
                  placeholder="e.g. 8492014"
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${
                    isDark
                      ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>

              <div>
                <label className="block font-medium mb-1">
                  Monetag In-Page Push / Interstitial Zone ID
                </label>
                <input
                  type="text"
                  value={adForm.monetagInPagePushZoneId}
                  onChange={(e) =>
                    setAdForm((p) => ({
                      ...p,
                      monetagInPagePushZoneId: e.target.value,
                    }))
                  }
                  placeholder="e.g. 8492015"
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${
                    isDark
                      ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="block font-medium mb-1">
                Monetag Direct Link (SmartLink URL opened on Ad Click)
              </label>
              <input
                type="url"
                value={adForm.monetagDirectLink}
                onChange={(e) =>
                  setAdForm((p) => ({
                    ...p,
                    monetagDirectLink: e.target.value,
                  }))
                }
                placeholder="https://otieu.com/4/8492014"
                className={`w-full px-3 py-2 rounded-lg border font-mono ${
                  isDark
                    ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </div>

            {/* Google AdSense Publisher & Slot IDs */}
            <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-emerald-400 font-display flex items-center gap-1.5">
                  <Sparkles className="w-4 h-4 text-emerald-400" />
                  <span>Google AdSense Integration Settings</span>
                </div>
                <a
                  href="https://www.google.com/adsense/start/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-emerald-400 hover:underline inline-flex items-center gap-1 font-mono"
                >
                  <span>Open AdSense Dashboard</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Connect your official Google AdSense account. Banners will appear in the Marketplace catalog and on App Detail pages.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div>
                  <label className="block font-medium mb-1">
                    AdSense Publisher Client ID *
                  </label>
                  <input
                    type="text"
                    value={adForm.googleAdSenseClientId}
                    onChange={(e) =>
                      setAdForm((p) => ({
                        ...p,
                        googleAdSenseClientId: e.target.value,
                      }))
                    }
                    placeholder="ca-pub-0000000000000000"
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${
                      isDark
                        ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">
                    Marketplace Feed Slot ID
                  </label>
                  <input
                    type="text"
                    value={adForm.googleAdSenseSlotMarketplace}
                    onChange={(e) =>
                      setAdForm((p) => ({
                        ...p,
                        googleAdSenseSlotMarketplace: e.target.value,
                      }))
                    }
                    placeholder="e.g. 1234567890"
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${
                      isDark
                        ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">
                    App Detail Sidebar Slot ID
                  </label>
                  <input
                    type="text"
                    value={adForm.googleAdSenseSlotDetail}
                    onChange={(e) =>
                      setAdForm((p) => ({
                        ...p,
                        googleAdSenseSlotDetail: e.target.value,
                      }))
                    }
                    placeholder="e.g. 9876543210"
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${
                      isDark
                        ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                </div>
              </div>
            </div>

            {/* Start.io Video Ad Integration Section */}
            <div className="p-4 rounded-xl border border-cyan-500/30 bg-cyan-500/5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-bold text-cyan-400 font-display flex items-center gap-1.5">
                  <Video className="w-4 h-4 text-cyan-400" />
                  <span>Start.io Video Ad Integration (স্টার্ট আইও পপআপ ভিডিও অ্যাড)</span>
                </div>
                <a
                  href="https://www.start.io/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-cyan-400 hover:underline inline-flex items-center gap-1 font-mono"
                >
                  <span>Start.io Portal</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <p className="text-[11px] text-slate-300 leading-relaxed">
                আপনার Start.io একাউন্টের <strong className="text-cyan-300">App ID</strong> এখানে বসান। ডাউনলোড করার সময় ইউজারদের সামনে ২০ সেকেন্ডের বাধ্যতামূলক ভিডিও অ্যাড পপআপ প্রদর্শিত হবে।
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <label className="block font-medium mb-1 text-cyan-300">
                    Start.io App ID (স্টার্ট আইও অ্যাপ আইডি) *
                  </label>
                  <input
                    type="text"
                    value={adForm.startIoAppId}
                    onChange={(e) =>
                      setAdForm((p) => ({
                        ...p,
                        startIoAppId: e.target.value,
                      }))
                    }
                    placeholder="e.g. 209847123"
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${
                      isDark
                        ? 'bg-[#0B0F17] border-cyan-500/40 text-cyan-200 focus:border-cyan-400'
                        : 'bg-white border-cyan-300 text-slate-900'
                    }`}
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    User will see Start.io rewarded video ad linked to this App ID
                  </span>
                </div>
                <div>
                  <label className="block font-medium mb-1">
                    Start.io Video Ad Zone / Placement Tag (Optional)
                  </label>
                  <input
                    type="text"
                    value={adForm.startIoVideoAdZoneId}
                    onChange={(e) =>
                      setAdForm((p) => ({
                        ...p,
                        startIoVideoAdZoneId: e.target.value,
                      }))
                    }
                    placeholder="e.g. video_interstitial_download"
                    className={`w-full px-3 py-2 rounded-lg border font-mono ${
                      isDark
                        ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                        : 'bg-slate-50 border-slate-300 text-slate-900'
                    }`}
                  />
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Leave blank to use default video interstitial placement
                  </span>
                </div>
              </div>
              <div className="pt-2 flex items-center gap-2">
                <input
                  type="checkbox"
                  id="startIoEnabled"
                  checked={adForm.startIoEnabled}
                  onChange={(e) =>
                    setAdForm((p) => ({
                      ...p,
                      startIoEnabled: e.target.checked,
                    }))
                  }
                  className="rounded border-slate-700 text-cyan-500"
                />
                <label htmlFor="startIoEnabled" className="text-xs text-slate-300 cursor-pointer">
                  Enable Start.io Video Ads on App Download Gate (ডাউনলোডে স্টার্ট আইও ভিডিও অ্যাড সক্রিয় রাখুন)
                </label>
              </div>
            </div>

            {/* 2-Ad Install Gate & Popup Timing (20s per ad) */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block font-medium mb-1">
                  Required Video Ads Per App Download (বাধ্যতামূলক অ্যাড: ২)
                </label>
                <input
                  type="number"
                  min={0}
                  max={10}
                  value={adForm.requiredAdsPerDownload}
                  onChange={(e) =>
                    setAdForm((p) => ({
                      ...p,
                      requiredAdsPerDownload: Number(e.target.value),
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${
                    isDark
                      ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>

              <div>
                <label className="block font-medium mb-1">
                  Countdown Seconds Per Ad Step (টাইমার: ২০ সেকেন্ড)
                </label>
                <input
                  type="number"
                  min={0}
                  max={60}
                  value={adForm.adCountdownSeconds}
                  onChange={(e) =>
                    setAdForm((p) => ({
                      ...p,
                      adCountdownSeconds: Number(e.target.value),
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${
                    isDark
                      ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>

              <div>
                <label className="block font-medium mb-1">
                  Popup Ad Interval (Seconds, Min 20s)
                </label>
                <input
                  type="number"
                  min={20}
                  max={600}
                  value={adForm.popupIntervalSeconds}
                  onChange={(e) =>
                    setAdForm((p) => ({
                      ...p,
                      popupIntervalSeconds: Number(e.target.value),
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${
                    isDark
                      ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>
            </div>

            {/* Banner & Popup Ad Copy */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block font-medium mb-1">
                  Ad Headline / Title
                </label>
                <input
                  type="text"
                  value={adForm.bannerAdTitle}
                  onChange={(e) =>
                    setAdForm((p) => ({ ...p, bannerAdTitle: e.target.value }))
                  }
                  className={`w-full px-3 py-2 rounded-lg border ${
                    isDark
                      ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>
              <div>
                <label className="block font-medium mb-1">
                  Ad Button Text (CTA)
                </label>
                <input
                  type="text"
                  value={adForm.bannerAdCtaText}
                  onChange={(e) =>
                    setAdForm((p) => ({
                      ...p,
                      bannerAdCtaText: e.target.value,
                    }))
                  }
                  className={`w-full px-3 py-2 rounded-lg border ${
                    isDark
                      ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>
            </div>

            <div>
              <label className="block font-medium mb-1">
                Ad Subtitle / Description
              </label>
              <textarea
                rows={2}
                value={adForm.bannerAdSubtitle}
                onChange={(e) =>
                  setAdForm((p) => ({ ...p, bannerAdSubtitle: e.target.value }))
                }
                className={`w-full px-3 py-2 rounded-lg border ${
                  isDark
                    ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </div>

            {/* Advertisement Rotation System (Top max 3 + Download 5-8s) */}
            <div className="p-4 rounded-xl border border-violet-500/35 bg-violet-500/5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-bold text-violet-300 font-display flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-violet-400" />
                    <span>Rotation Ads Manager (Top Banner &amp; Download Area)</span>
                  </div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Top placement displays up to 3 unique ads with zero layout shift. Download area ads rotate every 5–8 seconds separately from download buttons.
                  </p>
                </div>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-violet-500/20 border border-violet-500/30 text-violet-200">
                  {adForm.rotationAds.filter((x) => x.enabled).length} Active Ads
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
                <label className="p-3 rounded-lg border border-slate-800 bg-[#0B0F17] flex items-center justify-between gap-2 cursor-pointer">
                  <span>Top Ad Rotator</span>
                  <input
                    type="checkbox"
                    checked={adForm.topAdsEnabled}
                    onChange={(e) =>
                      setAdForm((p) => ({ ...p, topAdsEnabled: e.target.checked }))
                    }
                    className="w-4 h-4 accent-violet-500"
                  />
                </label>

                <div className="p-3 rounded-lg border border-slate-800 bg-[#0B0F17] flex items-center justify-between gap-2">
                  <span>Top Limit (1–3)</span>
                  <input
                    type="number"
                    min={1}
                    max={3}
                    value={adForm.topAdsLimit}
                    onChange={(e) =>
                      setAdForm((p) => ({
                        ...p,
                        topAdsLimit: Math.min(3, Math.max(1, Number(e.target.value) || 1)),
                      }))
                    }
                    className="w-16 px-2 py-1 rounded border border-slate-700 bg-slate-900 text-right font-mono"
                  />
                </div>

                <label className="p-3 rounded-lg border border-slate-800 bg-[#0B0F17] flex items-center justify-between gap-2 cursor-pointer">
                  <span>Download Ads</span>
                  <input
                    type="checkbox"
                    checked={adForm.downloadAdsEnabled}
                    onChange={(e) =>
                      setAdForm((p) => ({
                        ...p,
                        downloadAdsEnabled: e.target.checked,
                      }))
                    }
                    className="w-4 h-4 accent-violet-500"
                  />
                </label>

                <div className="p-3 rounded-lg border border-slate-800 bg-[#0B0F17] flex items-center justify-between gap-2">
                  <span>Rotate Sec (5–8)</span>
                  <input
                    type="number"
                    min={5}
                    max={8}
                    value={adForm.downloadAdsIntervalSeconds}
                    onChange={(e) =>
                      setAdForm((p) => ({
                        ...p,
                        downloadAdsIntervalSeconds: Math.min(
                          8,
                          Math.max(5, Number(e.target.value) || 6)
                        ),
                      }))
                    }
                    className="w-16 px-2 py-1 rounded border border-slate-700 bg-slate-900 text-right font-mono"
                  />
                </div>
              </div>

              {/* Existing Rotation Ads List */}
              <div className="space-y-2">
                {adForm.rotationAds.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`p-3 rounded-xl border grid grid-cols-1 lg:grid-cols-12 gap-2 items-center ${
                      isDark
                        ? 'bg-[#0B0F17] border-slate-800'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    <input
                      type="text"
                      value={item.title}
                      onChange={(e) =>
                        setAdForm((p) => ({
                          ...p,
                          rotationAds: p.rotationAds.map((a) =>
                            a.id === item.id ? { ...a, title: e.target.value } : a
                          ),
                        }))
                      }
                      placeholder="Ad Title"
                      className="lg:col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-transparent text-xs"
                    />
                    <input
                      type="text"
                      value={item.subtitle}
                      onChange={(e) =>
                        setAdForm((p) => ({
                          ...p,
                          rotationAds: p.rotationAds.map((a) =>
                            a.id === item.id ? { ...a, subtitle: e.target.value } : a
                          ),
                        }))
                      }
                      placeholder="Subtitle"
                      className="lg:col-span-3 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-transparent text-xs"
                    />
                    <input
                      type="text"
                      value={item.targetUrl}
                      onChange={(e) =>
                        setAdForm((p) => ({
                          ...p,
                          rotationAds: p.rotationAds.map((a) =>
                            a.id === item.id ? { ...a, targetUrl: e.target.value } : a
                          ),
                        }))
                      }
                      placeholder="https:// or /path"
                      className="lg:col-span-2 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-transparent font-mono text-[11px]"
                    />
                    <select
                      value={item.placement}
                      onChange={(e) =>
                        setAdForm((p) => ({
                          ...p,
                          rotationAds: p.rotationAds.map((a) =>
                            a.id === item.id
                              ? {
                                  ...a,
                                  placement: e.target.value as 'top' | 'download' | 'both',
                                }
                              : a
                          ),
                        }))
                      }
                      className="lg:col-span-1 px-2 py-1.5 rounded-lg border border-slate-700 bg-[#0B0F17] text-[11px]"
                    >
                      <option value="top">Top</option>
                      <option value="download">Download</option>
                      <option value="both">Both</option>
                    </select>
                    <input
                      type="text"
                      value={item.ctaText}
                      onChange={(e) =>
                        setAdForm((p) => ({
                          ...p,
                          rotationAds: p.rotationAds.map((a) =>
                            a.id === item.id ? { ...a, ctaText: e.target.value } : a
                          ),
                        }))
                      }
                      placeholder="CTA"
                      className="lg:col-span-1 px-2 py-1.5 rounded-lg border border-slate-700 bg-transparent text-[11px]"
                    />
                    <div className="lg:col-span-2 flex items-center justify-end gap-2">
                      <label className="inline-flex items-center gap-1 text-[11px] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.enabled}
                          onChange={(e) =>
                            setAdForm((p) => ({
                              ...p,
                              rotationAds: p.rotationAds.map((a) =>
                                a.id === item.id ? { ...a, enabled: e.target.checked } : a
                              ),
                            }))
                          }
                          className="accent-emerald-500"
                        />
                        <span>On</span>
                      </label>
                      <button
                        type="button"
                        onClick={() => setPreviewRotIdx(idx)}
                        className="px-2 py-1 rounded border border-violet-500/40 text-violet-300 text-[10px] hover:bg-violet-500/15 cursor-pointer"
                      >
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setAdForm((p) => ({
                            ...p,
                            rotationAds: p.rotationAds.filter((a) => a.id !== item.id),
                          }))
                        }
                        className="p-1.5 rounded text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                        aria-label="Remove ad"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Add New Rotation Ad */}
              <div className="p-3 rounded-xl border border-dashed border-violet-500/40 bg-[#0B0F17]/60 space-y-2.5">
                <div className="text-[11px] font-bold text-violet-300">Add New Rotation Ad</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                  <input
                    type="text"
                    value={newRotAd.title}
                    onChange={(e) => setNewRotAd((p) => ({ ...p, title: e.target.value }))}
                    placeholder="Headline / Sponsor Name"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-transparent text-xs"
                  />
                  <input
                    type="text"
                    value={newRotAd.subtitle}
                    onChange={(e) => setNewRotAd((p) => ({ ...p, subtitle: e.target.value }))}
                    placeholder="Short Description"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-transparent text-xs"
                  />
                  <input
                    type="text"
                    value={newRotAd.targetUrl}
                    onChange={(e) => setNewRotAd((p) => ({ ...p, targetUrl: e.target.value }))}
                    placeholder="Target URL (https:// or /route)"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-transparent font-mono text-xs"
                  />
                  <input
                    type="text"
                    value={newRotAd.ctaText}
                    onChange={(e) => setNewRotAd((p) => ({ ...p, ctaText: e.target.value }))}
                    placeholder="Button Text (e.g. Visit Sponsor)"
                    className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-transparent text-xs"
                  />
                  <select
                    value={newRotAd.placement}
                    onChange={(e) =>
                      setNewRotAd((p) => ({
                        ...p,
                        placement: e.target.value as 'top' | 'download' | 'both',
                      }))
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-slate-700 bg-[#0B0F17] text-xs"
                  >
                    <option value="top">Top Banner Only</option>
                    <option value="download">Download Area Only</option>
                    <option value="both">Both Placements</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      if (!newRotAd.title.trim() || !newRotAd.targetUrl.trim()) return;
                      const id = `rot-${Date.now()}`;
                      setAdForm((p) => ({
                        ...p,
                        rotationAds: [
                          ...p.rotationAds,
                          {
                            ...newRotAd,
                            id,
                            order: p.rotationAds.length + 1,
                          },
                        ],
                      }));
                      setNewRotAd({
                        title: '',
                        subtitle: '',
                        ctaText: 'Learn More',
                        targetUrl: 'https://',
                        imageUrl: '',
                        placement: 'top',
                        providerLabel: 'Sponsored',
                        enabled: true,
                        order: 1,
                      });
                    }}
                    className="px-3 py-1.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-bold text-xs cursor-pointer"
                  >
                    + Add Ad Slot
                  </button>
                </div>
              </div>

              {/* Live Preview */}
              {adForm.rotationAds[previewRotIdx] && (
                <div className="p-3 rounded-xl border border-slate-700 bg-[#070B14] space-y-1.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    Live Preview ({adForm.rotationAds[previewRotIdx].placement})
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded border border-amber-500/30 bg-amber-500/10 text-amber-300">
                          {adForm.rotationAds[previewRotIdx].providerLabel || 'Sponsored'}
                        </span>
                        <span className="text-xs font-semibold text-white truncate">
                          {adForm.rotationAds[previewRotIdx].title}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-400 truncate mt-0.5">
                        {adForm.rotationAds[previewRotIdx].subtitle}
                      </p>
                    </div>
                    <span className="px-3 py-1 rounded-lg bg-violet-500/20 border border-violet-400/40 text-violet-200 text-xs font-semibold shrink-0">
                      {adForm.rotationAds[previewRotIdx].ctaText || 'Learn More'}
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800/70">
              <button
                type="submit"
                disabled={savingAds}
                className="px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs transition-colors disabled:opacity-50"
              >
                {savingAds
                  ? 'Saving Ad Settings...'
                  : 'Save Ad Configuration'}
              </button>
            </div>
          </form>

          {/* MediaFire Download Links Quick Manager */}
          <div className="pt-4 border-t border-slate-800/70 space-y-3 text-xs">
            <div>
              <h3 className="text-sm font-bold font-display text-cyan-300">
                MediaFire Download Links Manager
              </h3>
              <p className="text-[11px] text-slate-400 mt-0.5">
                Inspect whether an existing MediaFire URL supports direct binary streaming or falls back honestly, and update links without leaving this tab.
              </p>
            </div>

            <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
              {(dashboardData?.recentReleases || []).map((rel: any) => {
                const draft =
                  releaseLinkDrafts[rel.id] !== undefined
                    ? releaseLinkDrafts[rel.id]
                    : rel.externalDownloadUrl || '';
                const st = releaseLinkStatus[rel.id];
                const ownerApp = (dashboardData?.apps || []).find(
                  (a: any) => a.id === rel.appId
                );
                return (
                  <div
                    key={rel.id}
                    className={`p-3 rounded-xl border space-y-2 ${
                      isDark
                        ? 'bg-[#0B0F17] border-slate-800'
                        : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold">
                        {ownerApp?.name || `App #${rel.appId}`} · v{rel.versionName}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400">
                        Release #{rel.id}
                      </span>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="url"
                        value={draft}
                        onChange={(e) =>
                          setReleaseLinkDrafts((p) => ({
                            ...p,
                            [rel.id]: e.target.value,
                          }))
                        }
                        placeholder="https://www.mediafire.com/file/..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg border border-slate-700 bg-transparent font-mono text-[11px]"
                      />
                      <button
                        type="button"
                        disabled={!draft.trim() || st?.busy}
                        onClick={async () => {
                          setReleaseLinkStatus((p) => ({
                            ...p,
                            [rel.id]: { busy: true },
                          }));
                          try {
                            const r = await fetch('/api/downloads/inspect', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ url: draft.trim() }),
                            });
                            const data = await r.json();
                            setReleaseLinkStatus((p) => ({
                              ...p,
                              [rel.id]: {
                                busy: false,
                                ok: Boolean(data.supportsDirectStream),
                                message: data.supportsDirectStream
                                  ? `Direct stream ready (${data.contentLength ? formatBytes(data.contentLength) : 'live stream'})`
                                  : data.reason || 'Landing page / no direct stream',
                              },
                            }));
                          } catch (err: any) {
                            setReleaseLinkStatus((p) => ({
                              ...p,
                              [rel.id]: {
                                busy: false,
                                ok: false,
                                message: err?.message || 'Inspection failed',
                              },
                            }));
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/15 font-semibold shrink-0 cursor-pointer"
                      >
                        Test Stream
                      </button>
                      <button
                        type="button"
                        disabled={st?.busy}
                        onClick={async () => {
                          setReleaseLinkStatus((p) => ({
                            ...p,
                            [rel.id]: { busy: true },
                          }));
                          try {
                            const r = await adminFetch(
                              `/api/admin/releases/${rel.id}/download-url`,
                              {
                                method: 'PATCH',
                                body: JSON.stringify({
                                  externalDownloadUrl: draft.trim() || null,
                                }),
                              }
                            );
                            const data = await r.json().catch(() => ({}));
                            if (!r.ok) {
                              throw new Error(data.error || 'Failed to save link');
                            }
                            setReleaseLinkStatus((p) => ({
                              ...p,
                              [rel.id]: {
                                busy: false,
                                ok: true,
                                message: 'Saved download link.',
                              },
                            }));
                            await loadDashboard();
                          } catch (err: any) {
                            setReleaseLinkStatus((p) => ({
                              ...p,
                              [rel.id]: {
                                busy: false,
                                ok: false,
                                message: err?.message || 'Save failed',
                              },
                            }));
                          }
                        }}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold shrink-0 cursor-pointer"
                      >
                        Save Link
                      </button>
                    </div>
                    {st?.message && (
                      <div
                        className={`text-[11px] font-medium ${
                          st.ok ? 'text-emerald-400' : 'text-amber-400'
                        }`}
                      >
                        {st.message}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: OVERVIEW DASHBOARD & AUDIT LOGS */}
      {activeTab === 'overview' && metrics && (
        <div className="space-y-8">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              {
                label: 'Published Apps',
                value: metrics.publishedAppsCount,
                sub: `${metrics.draftCount} Draft / Unpublished`,
              },
              {
                label: 'Published Games',
                value: metrics.publishedGamesCount,
                sub: `${metrics.totalPublished} Total Live Titles`,
              },
              {
                label: 'Total Verified Downloads',
                value: metrics.totalDownloads.toLocaleString(),
                sub: 'Rate-limited server tracking',
              },
              {
                label: 'Git JSON Catalog',
                value: `Rev #${cmsStatus?.revision || 1}`,
                sub: `${cmsStatus?.catalogFilePath || 'data/catalog.json'}`,
              },
              {
                label: 'Pending DMCA Reports',
                value: metrics.pendingTakedowns,
                sub: `${metrics.totalReleases} Total Package Releases`,
              },
            ].map((kpi, idx) => (
              <div
                key={idx}
                className={`p-4 rounded-xl border font-mono tabular-nums ${
                  isDark
                    ? 'bg-[#111726] border-slate-800'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="text-xs font-sans text-slate-400">
                  {kpi.label}
                </div>
                <div className="text-2xl font-bold text-emerald-500 mt-1">
                  {kpi.value}
                </div>
                <div className="text-[11px] font-sans text-slate-400 mt-1 truncate">
                  {kpi.sub}
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div className="lg:col-span-6 space-y-3">
              <h2 className="text-base font-bold font-display flex items-center gap-2">
                <HardDrive className="w-4 h-4 text-emerald-500" />
                <span>Recently Added Package Releases</span>
              </h2>
              <div
                className={`rounded-xl border divide-y text-xs ${
                  isDark
                    ? 'bg-[#111726] border-slate-800 divide-slate-800'
                    : 'bg-white border-slate-200 divide-slate-200'
                }`}
              >
                {(dashboardData.recentReleases || []).map((rel: any) => (
                  <div
                    key={rel.id}
                    className="p-3.5 flex items-center justify-between gap-3 font-mono tabular-nums"
                  >
                    <div className="min-w-0">
                      <div className="font-semibold text-slate-200 truncate">
                        Release #{rel.id} · v{rel.versionName} (
                        {rel.packageFormat})
                      </div>
                      <div className="text-[11px] text-slate-400 truncate">
                        {rel.externalDownloadUrl
                          ? `URL: ${rel.externalDownloadUrl}`
                          : `SHA-256: ${rel.sha256.slice(0, 20)}...`}
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <div
                        className={
                          rel.scanStatus === 'verified_clean'
                            ? 'text-emerald-400'
                            : rel.scanStatus === 'rejected_malware'
                            ? 'text-red-400'
                            : 'text-amber-400'
                        }
                      >
                        {rel.scanStatus}
                      </div>
                      <div className="text-[11px] text-slate-500">
                        {formatBytes(rel.fileSize)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <h2 className="text-base font-bold font-display flex items-center gap-2">
                <Activity className="w-4 h-4 text-emerald-500" />
                <span>Administrative Security Audit Logs</span>
              </h2>
              <div
                className={`rounded-xl border divide-y text-xs ${
                  isDark
                    ? 'bg-[#111726] border-slate-800 divide-slate-800'
                    : 'bg-white border-slate-200 divide-slate-200'
                }`}
              >
                {(dashboardData.auditLogs || [])
                  .slice(0, 10)
                  .map((log: any) => (
                    <div
                      key={log.id}
                      className="p-3.5 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <div className="font-mono font-semibold text-emerald-400">
                          {log.action} · {log.adminEmail}
                        </div>
                        <div className="text-slate-300 truncate">
                          {log.details}
                        </div>
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-500 shrink-0">
                        {new Date(log.createdAt).toLocaleTimeString()}
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: UPLOAD MANAGEMENT (OPTIONAL BINARY VALIDATOR) */}
      {activeTab === 'uploads' && dashboardData && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div
            className={`lg:col-span-7 p-6 rounded-2xl border space-y-5 ${
              isDark
                ? 'bg-[#111726] border-slate-800'
                : 'bg-white border-slate-200'
            }`}
          >
            <div>
              <h2 className="text-lg font-bold font-display">
                Upload APK / Split XAPK to Quarantine Storage
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Note: Custom binary hosting is optional. For standard MediaFire download links, use the &ldquo;Add New App&rdquo; or &ldquo;Edit&rdquo; modal in the App Management tab.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-medium mb-1">
                  Target Application *
                </label>
                <select
                  value={uploadAppId}
                  onChange={(e) => setUploadAppId(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${
                    isDark
                      ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                >
                  {dashboardData.apps.map((a: any) => (
                    <option key={a.id} value={a.id}>
                      {a.name} ({a.packageName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium mb-1">
                  Minimum Android Version
                </label>
                <input
                  type="text"
                  value={minAndroid}
                  onChange={(e) => setMinAndroid(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    isDark
                      ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>

              <div>
                <label className="block font-medium mb-1">Version Name *</label>
                <input
                  type="text"
                  value={versionName}
                  onChange={(e) => setVersionName(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${
                    isDark
                      ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>

              <div>
                <label className="block font-medium mb-1">
                  Version Code (Integer) *
                </label>
                <input
                  type="number"
                  value={versionCode}
                  onChange={(e) => setVersionCode(Number(e.target.value))}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${
                    isDark
                      ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-medium mb-1">
                MediaFire / External Download URL (Optional)
              </label>
              <input
                type="url"
                value={externalDownloadUrl}
                onChange={(e) => setExternalDownloadUrl(e.target.value)}
                placeholder="https://www.mediafire.com/file/example/app.apk/file"
                className={`w-full px-3 py-2 rounded-lg border font-mono ${
                  isDark
                    ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                    : 'bg-slate-50 border-slate-300 text-slate-900'
                }`}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-medium mb-1">
                  Changelog (English) *
                </label>
                <textarea
                  rows={3}
                  value={changelog}
                  onChange={(e) => setChangelog(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border font-mono ${
                    isDark
                      ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>
              <div>
                <label className="block font-medium mb-1">
                  Changelog (বাংলা / Bengali)
                </label>
                <textarea
                  rows={3}
                  value={changelogBn}
                  onChange={(e) => setChangelogBn(e.target.value)}
                  className={`w-full px-3 py-2 rounded-lg border ${
                    isDark
                      ? 'bg-[#0B0F17] border-slate-800 text-slate-100'
                      : 'bg-slate-50 border-slate-300 text-slate-900'
                  }`}
                />
              </div>
            </div>

            <div className="p-4 rounded-xl border border-dashed border-slate-700 space-y-3 text-xs">
              <label className="block font-semibold">
                Select Authorized Package File (.apk, .xapk, .apks, .aab)
              </label>
              <input
                type="file"
                accept=".apk,.xapk,.apks,.aab"
                onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                className="block w-full text-xs text-slate-400 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-emerald-500 file:text-slate-950 hover:file:bg-emerald-400"
              />
              {selectedFile && (
                <button
                  type="button"
                  onClick={() => executeSignedUploadPipeline(selectedFile)}
                  className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 inline-flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    Upload &amp; Validate {selectedFile.name} (
                    {formatBytes(selectedFile.size)})
                  </span>
                </button>
              )}
            </div>

            <div className="pt-3 border-t border-slate-800/70 space-y-2.5 text-xs">
              <div className="font-semibold text-slate-300">
                One-Click Live Upload &amp; Quarantine Verification Helpers:
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => handleGenerateAndUploadValidApk('apk')}
                  className="px-3.5 py-2 rounded-lg bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25 font-semibold"
                >
                  1. Generate &amp; Upload Valid Signed .APK
                </button>
                <button
                  type="button"
                  onClick={() => handleGenerateAndUploadValidApk('xapk_split')}
                  className="px-3.5 py-2 rounded-lg bg-cyan-500/15 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25 font-semibold"
                >
                  2. Generate &amp; Upload Split .XAPK
                </button>
                <button
                  type="button"
                  onClick={handleTestMalformedRejection}
                  className="px-3.5 py-2 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-300 hover:bg-amber-500/25 font-semibold"
                >
                  3. Test Malformed Binary Rejection
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            {uploadStage && (
              <div
                className={`p-5 rounded-2xl border space-y-3 ${
                  isDark
                    ? 'bg-[#111726] border-slate-800'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-emerald-400">{uploadStage}</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-emerald-500 transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            {uploadError && (
              <div className="p-5 rounded-2xl border border-red-500/40 bg-red-500/10 space-y-2 text-xs">
                <div className="font-bold text-red-400 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4" />
                  <span>Quarantine Gate Rejected Upload</span>
                </div>
                <p className="text-red-200 font-mono">{uploadError}</p>
              </div>
            )}

            {uploadResult && (
              <div className="p-5 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 space-y-3 text-xs">
                <div className="font-bold text-emerald-400 flex items-center gap-1.5 text-sm">
                  <CheckCircle2 className="w-4 h-4" />
                  <span>
                    Package Validated &amp; Registered (Release #
                    {uploadResult.release.id})
                  </span>
                </div>
                <div className="space-y-1.5 font-mono text-[11px] text-slate-200">
                  <div>
                    Format: {uploadResult.validation.packageFormat.toUpperCase()}{' '}
                    · Size: {formatBytes(uploadResult.validation.fileSize)}
                  </div>
                  <div className="break-all text-emerald-300">
                    SHA-256: {uploadResult.validation.sha256}
                  </div>
                  <div>
                    Scan Status:{' '}
                    <span className="text-amber-300 font-semibold">
                      {uploadResult.scanResult.scanStatus}
                    </span>
                  </div>
                  <div className="text-slate-400 font-sans">
                    {uploadResult.scanResult.scanReportSummary}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: COPYRIGHT / DMCA TAKEDOWN QUEUE */}
      {activeTab === 'takedowns' && dashboardData && (
        <div className="space-y-4">
          <p className="text-xs text-slate-400">
            Review copyright, trademark, and security vulnerability reports submitted via /contact. Selecting &ldquo;Approve Takedown &amp; Unpublish App&rdquo; automatically unpublishes the linked application.
          </p>
          <div className="space-y-4">
            {(dashboardData.takedownRequests || []).map((req: any) => (
              <div
                key={req.id}
                className={`p-5 rounded-2xl border space-y-3 text-xs ${
                  isDark
                    ? 'bg-[#111726] border-slate-800'
                    : 'bg-white border-slate-200'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono font-bold text-emerald-400">
                    {req.referenceCode} · Target: {req.packageName} (
                    {req.requestType})
                  </div>
                  <span className="font-mono uppercase text-amber-400">
                    Status: {req.status}
                  </span>
                </div>
                <div className="text-slate-300">{req.description}</div>
                <div className="text-slate-400 font-mono text-[11px]">
                  Submitted by: {req.requesterName} ({req.requesterEmail}) ·
                  Proof: {req.ownershipProof}
                </div>
                <div className="flex flex-wrap items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateTakedown(req.id, 'under_investigation')
                    }
                    className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-amber-400 text-slate-200"
                  >
                    Mark Under Investigation
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateTakedown(req.id, 'action_taken_removed')
                    }
                    className="px-3 py-1.5 rounded-lg bg-red-500/20 border border-red-500/40 text-red-300 hover:bg-red-500/30 font-semibold"
                  >
                    Approve Takedown &amp; Unpublish App
                  </button>
                  <button
                    type="button"
                    onClick={() => handleUpdateTakedown(req.id, 'rejected')}
                    className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-400"
                  >
                    Reject Request
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: STANDALONE WEBSITE PUBLISH HTML FILE */}
      {activeTab === 'publish_html' && (
        <div className="space-y-6">
          <div
            className={`p-6 sm:p-8 rounded-2xl border space-y-5 brand-mesh-surface ${
              isDark
                ? 'bg-[#111726] border-slate-800'
                : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
                  <FileCode2 className="w-4 h-4" />
                  <span>Standalone Single-File Production Web Bundle</span>
                </div>
                <h2 className="text-2xl font-bold font-display mt-1">
                  Website Publish HTML File (ওয়েবসাইট পাবলিশ HTML ফাইল)
                </h2>
                <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
                  আপনার সম্পূর্ণ Brother Store ওয়েবসাইটটির একটি একক স্বয়ংসম্পূর্ণ প্রোডাকশন রেডি HTML ফাইল তৈরি করা হয়েছে। এটি ডাউনলোড করে আপনি বিশ্বের যেকোনো ওয়েব হোস্টিংয়ে সরাসরি ফ্রিতে পাবলিশ করতে পারবেন।
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href="/download/publish.html"
                  download="brother-store-publish.html"
                  className="px-4 py-2.5 rounded-xl brand-gradient-bg text-slate-950 font-bold text-xs inline-flex items-center gap-2 shadow-lg shadow-emerald-500/20 active:scale-95 transition-all"
                >
                  <Download className="w-4 h-4" />
                  <span>Download publish.html</span>
                </a>
                <a
                  href="/publish.html"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3.5 py-2.5 rounded-xl border border-slate-700 bg-slate-900/60 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 hover:border-emerald-400 transition-colors"
                >
                  <span>Live Preview</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      const res = await fetch('/api/system/publish-html');
                      if (res.ok) {
                        let htmlText = await res.text();
                        try {
                          const parsed = JSON.parse(htmlText);
                          if (parsed && typeof parsed.content === 'string') {
                            htmlText = parsed.content;
                          }
                        } catch {}
                        navigator.clipboard.writeText(htmlText);
                        setCopiedPublishHtml(true);
                        setTimeout(() => setCopiedPublishHtml(false), 2500);
                      }
                    } catch (e) {
                      console.error(e);
                    }
                  }}
                  className="px-3.5 py-2.5 rounded-xl border border-emerald-500/40 text-emerald-400 text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-emerald-500/10 transition-colors"
                >
                  {copiedPublishHtml ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>HTML কোড কপি হয়েছে!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copy Full HTML Code</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            {/* Quick Hosting Instructions Card */}
            <div className="p-5 rounded-xl border border-slate-800 bg-[#0B0F17] space-y-4 text-xs leading-relaxed text-slate-300">
              <div className="font-semibold text-emerald-400 font-mono text-[11px] uppercase tracking-wider flex items-center gap-2">
                <Sparkles className="w-4 h-4" />
                <span>১০০% ফ্রি হোস্টিং ও brother.store ডোমেইন সেটআপ গাইড</span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40 space-y-2">
                  <div className="font-bold text-white text-xs">১. GitHub Pages / Netlify</div>
                  <p className="text-[11px] text-slate-400">
                    Netlify.com এ ফ্রি একাউন্ট খুলে ডাউনলোড করা <code className="text-emerald-400 font-mono">publish.html</code> ড্র্যাগ-অ্যান্ড-ড্রপ করুন। সাথে সাথেই আপনার সাইট লাইভ!
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40 space-y-2">
                  <div className="font-bold text-white text-xs">২. Render.com (ফুলস্ট্যাক)</div>
                  <p className="text-[11px] text-slate-400">
                    Node.js + Git CMS সহ সম্পূর্ণ স্টোর চালাতে Render-এ ফ্রি ওয়েব সার্ভিস খুলে রিপোজিটরি কানেক্ট করুন। আজীবন ফ্রি ফুলস্ট্যাক হোস্টিং।
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-slate-800 bg-slate-900/40 space-y-2">
                  <div className="font-bold text-white text-xs">৩. brother.store ডোমেইন</div>
                  <p className="text-[11px] text-slate-400">
                    হোস্টিং সেকশনে <code className="text-emerald-400 font-mono">brother.store</code> লিখে CNAME রেকর্ড হিসেবে <code className="text-emerald-400 font-mono">brother-store.onrender.com</code> বসিয়ে দিলেই আপনার ডোমেইনে সাইট চালু হবে!
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: REAL USER REVIEWS & COMMENTS MANAGEMENT */}
      {activeTab === 'reviews' && (
        <div className="space-y-6">
          <div
            className={`p-6 sm:p-8 rounded-2xl border space-y-5 ${
              isDark
                ? 'bg-[#111726] border-slate-800'
                : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 font-bold">
                  <MessageSquare className="w-4 h-4" />
                  <span>Real User Feedback & Ratings Engine</span>
                </div>
                <h2 className="text-2xl font-bold font-display mt-1">
                  User Reviews & Comments Management (ইউজার রিভিউ ও মতামত)
                </h2>
                <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
                  ইউজারদের দেওয়া রিয়েল স্টার রেটিং এবং অ্যাপ সমস্যার কমেন্টগুলো এখানে সরাসরি দেখতে পারবেন এবং প্রতিটি কমেন্টের বিপরীতে অ্যাডমিন রিপ্লাই দিতে পারবেন।
                </p>
              </div>

              <button
                type="button"
                onClick={loadAdminReviews}
                disabled={loadingReviews}
                className="px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-900/60 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 hover:border-emerald-400 transition-colors shrink-0"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingReviews ? 'animate-spin' : ''}`} />
                <span>Refresh Reviews</span>
              </button>
            </div>

            {loadingReviews ? (
              <div className="p-8 text-center text-xs text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-emerald-400 mb-2" />
                <span>রিভিউ লোড হচ্ছে...</span>
              </div>
            ) : adminReviews.length === 0 ? (
              <div className="p-10 rounded-2xl border border-dashed border-slate-800 text-center text-xs text-slate-400 space-y-2">
                <MessageSquare className="w-8 h-8 text-slate-600 mx-auto" />
                <div className="font-semibold text-slate-300">এখনো কোনো ইউজার রিভিউ পাওয়া যায়নি।</div>
                <p>ইউজাররা অ্যাপ পেইজে রেট বা কমেন্ট করলে তাৎক্ষণিকভাবে এখানে জমা হবে।</p>
              </div>
            ) : (
              <div className="space-y-4">
                {adminReviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="p-5 rounded-2xl border border-slate-800 bg-[#0B0F17] space-y-3 transition-colors hover:border-slate-700"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800/80 pb-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 font-bold flex items-center justify-center border border-emerald-500/30 text-sm">
                          {rev.userName ? rev.userName[0].toUpperCase() : 'U'}
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-2">
                            <span>{rev.userName}</span>
                            {rev.userEmail && (
                              <span className="text-[11px] font-mono text-slate-400">
                                ({rev.userEmail})
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                            Target App: <span className="text-cyan-400 font-semibold">{rev.appName || rev.appSlug}</span> · {new Date(rev.createdAt).toLocaleDateString()} {new Date(rev.createdAt).toLocaleTimeString()}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1 text-amber-400">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= rev.rating ? 'fill-amber-400' : 'text-slate-700'
                              }`}
                            />
                          ))}
                          <span className="text-xs font-bold ml-1 font-mono">{rev.rating}/5</span>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleDeleteReview(rev.id)}
                          className="p-1.5 rounded-lg border border-rose-500/30 text-rose-400 hover:bg-rose-500/20 transition-colors"
                          title="Delete Review"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    {/* Review Comment Content */}
                    <p className="text-xs text-slate-200 leading-relaxed font-sans bg-white/5 p-3 rounded-xl">
                      "{rev.comment}"
                    </p>

                    {/* Existing Admin Reply if any */}
                    {rev.adminReply && (
                      <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-xs space-y-1">
                        <div className="font-bold text-emerald-400 text-[11px] flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Admin Official Reply ({new Date(rev.adminReplyAt || rev.createdAt).toLocaleDateString()}):</span>
                        </div>
                        <p className="text-slate-200">{rev.adminReply}</p>
                      </div>
                    )}

                    {/* Reply Form */}
                    <div className="pt-1">
                      {replyingReviewId === rev.id ? (
                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            value={replyText}
                            onChange={(e) => setReplyText(e.target.value)}
                            placeholder="আপনার অফিসিয়াল রিপ্লাই লিখুন (যেমন: ধন্যবাদ, সমস্যাটির জন্য দুঃখিত, আমরা পরবর্তী আপডেটে এটি ফিক্স করছি)..."
                            className="w-full p-2.5 rounded-xl border border-emerald-500/40 bg-black text-xs text-slate-100 focus:outline-none"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              disabled={submittingReply || !replyText.trim()}
                              onClick={() => handleSendReply(rev.id)}
                              className="px-3.5 py-1.5 rounded-xl brand-gradient-bg text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 disabled:opacity-50"
                            >
                              <Send className="w-3.5 h-3.5" />
                              <span>{submittingReply ? 'রিপ্লাই পাঠানো হচ্ছে...' : 'রিপ্লাই পাঠান'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setReplyingReviewId(null);
                                setReplyText('');
                              }}
                              className="px-3 py-1.5 rounded-xl border border-slate-700 text-xs text-slate-400 hover:text-white"
                            >
                              বাতিল (Cancel)
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setReplyingReviewId(rev.id);
                            setReplyText(rev.adminReply || '');
                          }}
                          className="text-xs font-bold text-emerald-400 hover:text-emerald-300 inline-flex items-center gap-1.5 py-1 hover:underline"
                        >
                          <Send className="w-3 h-3" />
                          <span>{rev.adminReply ? 'রিপ্লাই এডিট করুন' : 'ইউজারকে রিপ্লাই দিন (Reply to User)'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: VIP DEPOSITS VERIFICATION & PAYMENT METHODS MANAGER */}
      {activeTab === 'vip_payments' && (
        <div className="space-y-8">
          {/* Section 1: VIP Deposit Review Queue */}
          <div
            className={`p-6 sm:p-8 rounded-2xl border space-y-6 ${
              isDark
                ? 'bg-[#111726] border-slate-800'
                : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-emerald-400 font-bold">
                  <CreditCard className="w-4 h-4" />
                  <span>VIP Verification Engine & Payment Ledger</span>
                </div>
                <h2 className="text-2xl font-bold font-display mt-1">
                  VIP Deposit Requests Queue (প্রোমো কোড ইস্যু কিউ)
                </h2>
                <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
                  ইউজারদের সাবমিট করা পেমেন্ট যাচাই করে <strong>"Approve &amp; Send Promo"</strong> ক্লিক করুন — ডাইরেক্ট ভিআইপি অ্যাক্টিভের বদলে স্বয়ংক্রিয়ভাবে একটি ইউনিক প্রোমো কোড তৈরি হয়ে ইউজারের ইনবক্সে চলে যাবে। একাধিক রিকোয়েস্ট সিলেক্ট করে একবারেও অনুমোদন দিতে পারবেন।
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {vipRequests.some((r) => r.status === 'pending') && (
                  <button
                    type="button"
                    onClick={() => {
                      const pendingIds = vipRequests
                        .filter((r) => r.status === 'pending')
                        .map((r) => r.id);
                      setSelectedVipIds((prev) =>
                        prev.length === pendingIds.length ? [] : pendingIds
                      );
                    }}
                    className="px-3 py-2 rounded-xl border border-amber-500/40 bg-amber-500/10 text-amber-300 text-xs font-bold cursor-pointer hover:bg-amber-500/20"
                  >
                    {selectedVipIds.length > 0 ? 'Clear Selection' : 'Select All Pending'}
                  </button>
                )}
                {selectedVipIds.length > 0 && (
                  <button
                    type="button"
                    onClick={handleBulkApproveVip}
                    disabled={bulkVipApproving}
                    className="px-3.5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-extrabold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    {bulkVipApproving ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Ticket className="w-3.5 h-3.5" />
                    )}
                    <span>Approve Selected &amp; Send Codes ({selectedVipIds.length})</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={loadVipRequests}
                  disabled={loadingVipRequests}
                  className="px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-900/60 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 hover:border-emerald-400 transition-colors cursor-pointer"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 ${
                      loadingVipRequests ? 'animate-spin' : ''
                    }`}
                  />
                  <span>Refresh Queue</span>
                </button>
              </div>
            </div>

            {/* Quick Metrics Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-slate-900/50 border border-slate-800 text-center">
                <div className="text-[11px] font-mono text-slate-400">Total Deposits</div>
                <div className="text-xl font-bold font-mono tabular-nums text-white mt-0.5">
                  {vipRequests.length}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-center">
                <div className="text-[11px] font-mono text-amber-300">Pending Review</div>
                <div className="text-xl font-bold font-mono tabular-nums text-amber-400 mt-0.5">
                  {vipRequests.filter((r) => r.status === 'pending').length}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-center">
                <div className="text-[11px] font-mono text-emerald-300">Promo Issued</div>
                <div className="text-xl font-bold font-mono tabular-nums text-emerald-400 mt-0.5">
                  {vipRequests.filter((r) => r.status === 'verified').length}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-center">
                <div className="text-[11px] font-mono text-red-300">Rejected</div>
                <div className="text-xl font-bold font-mono tabular-nums text-red-400 mt-0.5">
                  {vipRequests.filter((r) => r.status === 'rejected').length}
                </div>
              </div>
            </div>

            {loadingVipRequests ? (
              <div className="p-10 text-center text-xs text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-emerald-400 mb-2" />
                <span>পেমেন্ট আবেদন লোড হচ্ছে...</span>
              </div>
            ) : vipRequests.length === 0 ? (
              <div className="p-12 rounded-2xl border border-dashed border-slate-800 text-center text-xs text-slate-400 space-y-2">
                <Wallet className="w-10 h-10 text-slate-600 mx-auto" />
                <div className="font-semibold text-slate-300 text-sm">
                  কোনো ভিআইপি পেমেন্ট আবেদন অপেক্ষমান নেই
                </div>
                <p className="max-w-md mx-auto">
                  ইউজাররা পেমেন্ট করে ট্রানজ্যাকশন আইডি সাবমিট করলে এখানে প্রদর্শিত হবে। অ্যাপ্রুভ করলেই স্বয়ংক্রিয়ভাবে প্রোমো কোড তৈরি হয়ে চলে যাবে।
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {vipRequests.map((req) => {
                  const isPending = req.status === 'pending';
                  const isVerified = req.status === 'verified';
                  const isRejected = req.status === 'rejected';
                  const isSelected = selectedVipIds.includes(req.id);

                  return (
                    <div
                      key={req.id}
                      className={`p-5 rounded-2xl border transition-all ${
                        isPending
                          ? isSelected
                            ? 'border-emerald-400 bg-emerald-950/20'
                            : 'border-amber-500/40 bg-[#0B111E]'
                          : isVerified
                          ? 'border-emerald-500/30 bg-[#0A131C]'
                          : 'border-slate-800 bg-[#0A0D14] opacity-80'
                      }`}
                    >
                      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-800 pb-3">
                        <div className="flex items-center gap-3">
                          {isPending && (
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={(e) =>
                                setSelectedVipIds((prev) =>
                                  e.target.checked
                                    ? [...prev, req.id]
                                    : prev.filter((item) => item !== req.id)
                                )
                              }
                              aria-label={`Select request ${req.id}`}
                              className="w-4 h-4 rounded accent-emerald-500 cursor-pointer shrink-0"
                            />
                          )}
                          <div
                            className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs border ${
                              isVerified
                                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
                                : isPending
                                ? 'bg-amber-500/20 text-amber-400 border-amber-500/30'
                                : 'bg-red-500/20 text-red-400 border-red-500/30'
                            }`}
                          >
                            {req.method?.toLowerCase().includes('crypto') ||
                            req.network ? (
                              <Coins className="w-5 h-5" />
                            ) : (
                              <Smartphone className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-mono text-xs font-bold text-amber-400">
                                #{req.id}
                              </span>
                              <span className="text-white font-bold text-sm">
                                {req.tierName || req.tierId?.toUpperCase()} VIP
                              </span>
                              <span className="px-2 py-0.5 rounded text-[10px] font-mono uppercase bg-slate-800 text-slate-300">
                                {req.method} {req.network ? `(${req.network})` : ''}
                              </span>
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5 flex flex-wrap items-center gap-2">
                              <span className="text-slate-200 font-semibold">
                                User: {req.userEmail || 'Anonymous Guest'}
                              </span>
                              <span>·</span>
                              <span className="font-mono text-[11px]">
                                {new Date(req.timestamp || req.createdAt).toLocaleString()}
                              </span>
                            </div>
                          </div>
                        </div>

                        {/* Status Badge, Issued Promo Copy Pill & Action Controls */}
                        <div className="flex flex-wrap items-center gap-2.5">
                          <span
                            className={`px-3 py-1 rounded-full text-xs font-mono font-bold border inline-flex items-center gap-1.5 ${
                              isVerified
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                                : isPending
                                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                : 'bg-red-500/20 text-red-300 border-red-500/40'
                            }`}
                          >
                            <span
                              className={`w-2 h-2 rounded-full ${
                                isVerified
                                  ? 'bg-emerald-400'
                                  : isPending
                                  ? 'bg-amber-400'
                                  : 'bg-red-400'
                              }`}
                            />
                            <span>
                              {isVerified
                                ? req.promoRedeemedAt
                                  ? 'Promo Redeemed'
                                  : 'Promo Code Sent'
                                : isPending
                                ? 'Pending Review'
                                : 'Rejected'}
                            </span>
                          </span>

                          {isVerified && req.issuedPromoCode && (
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-400/40">
                              <span className="font-mono text-xs font-extrabold text-amber-300 select-all">
                                {req.issuedPromoCode}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleCopyPromo(req.issuedPromoCode)}
                                className="px-2 py-0.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                              >
                                <Copy className="w-3 h-3" />
                                <span>{copiedPromoCode === req.issuedPromoCode ? 'Copied' : 'Copy'}</span>
                              </button>
                            </div>
                          )}

                          {isPending && (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={vipActionLoading === req.id}
                                onClick={() => handleVipAction(req.id, 'approve')}
                                className="px-3.5 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 shadow-md shadow-emerald-500/20 disabled:opacity-50 transition-all cursor-pointer whitespace-nowrap"
                              >
                                {vipActionLoading === req.id ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Ticket className="w-3.5 h-3.5" />
                                )}
                                <span>Approve &amp; Send Promo</span>
                              </button>

                              <button
                                type="button"
                                disabled={vipActionLoading === req.id}
                                onClick={() => handleVipAction(req.id, 'reject')}
                                className="px-3 py-1.5 rounded-xl border border-red-500/40 bg-red-500/10 hover:bg-red-500/20 text-red-300 text-xs font-semibold disabled:opacity-50 transition-all cursor-pointer"
                              >
                                <span>Reject</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Detail Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-3 text-xs">
                        {/* Transaction ID */}
                        <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80 space-y-1">
                          <div className="text-[10px] font-mono text-slate-400 uppercase">
                            Transaction ID (TrxID)
                          </div>
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-mono text-emerald-300 font-bold break-all select-all">
                              {req.trxId}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(req.trxId);
                                setStatusMessage(`Copied TrxID: ${req.trxId}`);
                              }}
                              className="p-1 rounded text-slate-400 hover:text-white"
                              title="Copy TrxID"
                            >
                              <Copy className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Amount */}
                        <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80 space-y-1">
                          <div className="text-[10px] font-mono text-slate-400 uppercase">
                            Paid Amount
                          </div>
                          <div className="font-mono text-white font-bold text-sm">
                            {req.amount || req.amountSent || req.amountExpected}{' '}
                            {req.currency || 'BDT (৳)'}
                          </div>
                        </div>

                        {/* Sender Account */}
                        <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80 space-y-1">
                          <div className="text-[10px] font-mono text-slate-400 uppercase">
                            Sender Account / Address
                          </div>
                          <div className="font-mono text-slate-200 font-medium truncate select-all">
                            {req.senderAccount || 'N/A'}
                          </div>
                        </div>

                        {/* Receiver Account */}
                        <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-800/80 space-y-1">
                          <div className="text-[10px] font-mono text-slate-400 uppercase">
                            Store Receiving Account
                          </div>
                          <div className="font-mono text-slate-400 truncate">
                            {req.receiverAccount || req.accountUsed || 'Official Account'}
                          </div>
                        </div>
                      </div>

                      {req.screenshotDataUrl && (
                        <div className="pt-2">
                          <div className="text-[10px] font-mono text-slate-400 mb-1">
                            Attached Payment Screenshot:
                          </div>
                          <img
                            src={req.screenshotDataUrl}
                            alt="Deposit Proof"
                            className="max-h-40 rounded-xl border border-slate-700 object-contain"
                          />
                        </div>
                      )}

                      {/* Visual Transaction Step Indicator */}
                      <div className="pt-3 border-t border-slate-800/60 flex items-center justify-between text-[11px] font-mono text-slate-400">
                        <div className="flex items-center gap-1.5 text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>1. Deposit Submitted</span>
                        </div>
                        <div
                          className={`flex items-center gap-1.5 ${
                            isVerified
                              ? 'text-emerald-400'
                              : isPending
                              ? 'text-amber-400'
                              : 'text-slate-500'
                          }`}
                        >
                          <Activity className="w-3.5 h-3.5" />
                          <span>2. Admin Verification</span>
                        </div>
                        <div
                          className={`flex items-center gap-1.5 ${
                            isVerified
                              ? 'text-emerald-400 font-bold'
                              : isRejected
                              ? 'text-red-400'
                              : 'text-slate-500'
                          }`}
                        >
                          {isVerified ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : isRejected ? (
                            <X className="w-3.5 h-3.5" />
                          ) : (
                            <Clock className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {isVerified
                              ? '3. VIP Access Granted'
                              : isRejected
                              ? '3. Deposit Rejected'
                              : '3. VIP Activation'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section 2: Payment Methods & Crypto Configuration using MethodEditorCard */}
          <div
            className={`p-6 sm:p-8 rounded-2xl border space-y-6 ${
              isDark
                ? 'bg-[#111726] border-slate-800'
                : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-cyan-400 font-bold">
                  <Coins className="w-4 h-4" />
                  <span>Gateway & Network Customizer</span>
                </div>
                <h2 className="text-2xl font-bold font-display mt-1">
                  Payment Methods & Crypto Gateway (পেমেন্ট গেটওয়ে কনফিগারেশন)
                </h2>
                <p className="text-xs text-slate-400 mt-1 max-w-2xl leading-relaxed">
                  বিকাশ, নগদ, রকেট, উপায় এবং ক্রিপ্টো নেটওয়ার্ক (TRON TRC20, Ethereum ERC20, Binance BEP20, Polygon, Solana, TON, Arbitrum) এর এড্রেস ও স্ট্যাটাস পরিচালনা করুন। ক্রিপ্টো মেথড সিলেক্ট করলে প্রি-ডিফাইন্ড ড্রপডাউন থেকে সরাসরি নেটওয়ার্ক সিলেক্ট করা যায় যাতে কোনো কনফিগারেশন ত্রুটি না হয়।
                </p>
              </div>

              <button
                type="button"
                onClick={() => setIsAddingMethod(true)}
                className="px-4 py-2 rounded-xl brand-gradient-bg text-slate-950 font-bold text-xs inline-flex items-center gap-2 shadow-lg shadow-emerald-500/20 hover:opacity-95 transition-all shrink-0 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Add Payment Method</span>
              </button>
            </div>

            {/* New Method Editor Card Modal / Inline Box */}
            {isAddingMethod && (
              <div className="p-1 rounded-2xl bg-gradient-to-r from-emerald-500/40 via-cyan-500/40 to-teal-500/40 shadow-xl">
                <MethodEditorCard
                  isNew={true}
                  method={{
                    id: `method-${Date.now()}`,
                    name: '',
                    type: 'CRYPTO',
                    cryptoNetwork: 'TRON TRC20',
                    walletAddress: '',
                    instruction: '',
                    active: true,
                  }}
                  onSave={handleSavePaymentMethod}
                  onCancel={() => setIsAddingMethod(false)}
                  isDark={isDark}
                />
              </div>
            )}

            {loadingMethods ? (
              <div className="p-10 text-center text-xs text-slate-400">
                <Loader2 className="w-6 h-6 animate-spin mx-auto text-emerald-400 mb-2" />
                <span>পেমেন্ট মেথড লোড হচ্ছে...</span>
              </div>
            ) : paymentMethods.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-2xl">
                কোনো পেমেন্ট মেথড পাওয়া যায়নি। নতুন মেথড যোগ করতে "+ Add Payment Method" বাটনে ক্লিক করুন।
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {paymentMethods.map((method) => (
                  <MethodEditorCard
                    key={method.id}
                    method={method}
                    onSave={handleSavePaymentMethod}
                    onDelete={handleDeletePaymentMethod}
                    isDark={isDark}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB: PRO PROMO CODES GENERATOR & USER SUPPORT INBOX (VOICE / IMAGE / TEXT) */}
      {activeTab === 'pro_promo_inbox' && (
        <div className="space-y-8">
          {/* Promo Code Generator & Active Codes Table */}
          <div
            className={`p-6 sm:p-8 rounded-2xl border space-y-6 ${
              isDark ? 'bg-[#111726] border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-xs font-mono text-amber-400 font-bold">
                  <Ticket className="w-4 h-4" />
                  <span>Multi-Code Generator &amp; Status Categories</span>
                </div>
                <h2 className="text-2xl font-bold font-display mt-1">
                  Create, Approve &amp; Categorize Promo Codes (প্রোমো কোড সিস্টেম)
                </h2>
                <p className={`text-xs mt-1 max-w-2xl ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
                  একসাথে ১–৫০টি প্রোমো কোড তৈরি/অ্যাপ্রুভ করুন, ডান পাশের Copy বাটন দিয়ে কপি করুন এবং কোনটি <strong>Use It (Available)</strong>, <strong>Used</strong> বা <strong>Expired</strong> তা আলাদা ক্যাটাগরিতে ম্যানেজ করুন।
                </p>
              </div>
              <button
                type="button"
                onClick={loadPromoCodes}
                disabled={loadingPromos}
                className="px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-900/60 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingPromos ? 'animate-spin' : ''}`} />
                <span>Refresh Codes</span>
              </button>
            </div>

            <form
              onSubmit={handleCreatePromoCode}
              className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-3 p-4 rounded-2xl border text-xs ${
                isDark ? 'bg-slate-900/70 border-slate-800' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div>
                <label className="block text-slate-400 mb-1">Code / Prefix</label>
                <input
                  type="text"
                  value={promoForm.code}
                  onChange={(e) =>
                    setPromoForm((p) => ({ ...p, code: e.target.value.toUpperCase() }))
                  }
                  placeholder="Auto e.g. BRTR-PRO"
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0F17] border border-slate-700 text-white font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">VIP Tier</label>
                <select
                  value={promoForm.tierId}
                  onChange={(e) =>
                    setPromoForm((p) => ({
                      ...p,
                      tierId: e.target.value as 'basic' | 'pro' | 'elite',
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0F17] border border-slate-700 text-white"
                >
                  <option value="basic">Basic VIP (7d)</option>
                  <option value="pro">Pro VIP (30d)</option>
                  <option value="elite">Elite VIP (365d)</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Batch Qty (1–50)</label>
                <input
                  type="number"
                  min={1}
                  max={50}
                  value={promoForm.quantity}
                  onChange={(e) =>
                    setPromoForm((p) => ({
                      ...p,
                      quantity: Math.min(50, Math.max(1, Number(e.target.value) || 1)),
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0F17] border border-slate-700 text-white font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Max Uses / Code</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={promoForm.maxUses}
                  onChange={(e) =>
                    setPromoForm((p) => ({ ...p, maxUses: Number(e.target.value) || 1 }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0F17] border border-slate-700 text-white font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Expiry</label>
                <select
                  value={promoForm.expiresInDays}
                  onChange={(e) =>
                    setPromoForm((p) => ({ ...p, expiresInDays: e.target.value }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0F17] border border-slate-700 text-white"
                >
                  <option value="">No Expiry</option>
                  <option value="1">1 Day</option>
                  <option value="7">7 Days</option>
                  <option value="30">30 Days</option>
                  <option value="90">90 Days</option>
                </select>
              </div>
              <div>
                <label className="block text-slate-400 mb-1">Lock Email (Optional)</label>
                <input
                  type="email"
                  value={promoForm.assignedToEmail}
                  onChange={(e) =>
                    setPromoForm((p) => ({ ...p, assignedToEmail: e.target.value }))
                  }
                  placeholder="Anyone if blank"
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0F17] border border-slate-700 text-white"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  disabled={creatingPromo}
                  className="w-full py-2.5 px-3 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  {creatingPromo ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Gift className="w-4 h-4" />
                  )}
                  <span>
                    {promoForm.quantity > 1
                      ? `Approve ${promoForm.quantity} Codes`
                      : 'Generate Code'}
                  </span>
                </button>
              </div>
            </form>

            {/* Status Category Tabs + Multi-Select Batch Controls */}
            {(() => {
              const resolveStatus = (pc: any): 'active' | 'used' | 'expired' => {
                if (pc.status) return pc.status;
                if ((pc.usedCount || 0) >= (pc.maxUses || 1)) return 'used';
                if (pc.manualExpired || !pc.active) return 'expired';
                if (pc.expiresAt && new Date(pc.expiresAt).getTime() <= Date.now()) return 'expired';
                return 'active';
              };
              const counts = {
                all: promoCodes.length,
                active: promoCodes.filter((c) => resolveStatus(c) === 'active').length,
                used: promoCodes.filter((c) => resolveStatus(c) === 'used').length,
                expired: promoCodes.filter((c) => resolveStatus(c) === 'expired').length,
              };
              const visibleCodes = promoCodes.filter(
                (pc) => promoStatusFilter === 'all' || resolveStatus(pc) === promoStatusFilter
              );

              return (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      {(
                        [
                          { id: 'all', label: 'All Codes', count: counts.all },
                          { id: 'active', label: 'Use It (Available)', count: counts.active },
                          { id: 'used', label: 'Used', count: counts.used },
                          { id: 'expired', label: 'Expired', count: counts.expired },
                        ] as const
                      ).map((cat) => (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => setPromoStatusFilter(cat.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer whitespace-nowrap ${
                            promoStatusFilter === cat.id
                              ? 'bg-emerald-500 text-slate-950'
                              : isDark
                              ? 'bg-slate-900 border border-slate-800 text-slate-300 hover:border-slate-700'
                              : 'bg-slate-100 border border-slate-200 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {cat.label} ({cat.count})
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      {visibleCodes.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedPromoCodes(
                              selectedPromoCodes.length === visibleCodes.length
                                ? []
                                : visibleCodes.map((c) => c.code)
                            )
                          }
                          className="px-3 py-1.5 rounded-lg border border-slate-700 text-slate-300 hover:text-white font-semibold cursor-pointer"
                        >
                          {selectedPromoCodes.length === visibleCodes.length
                            ? 'Deselect All'
                            : `Select All (${visibleCodes.length})`}
                        </button>
                      )}
                      {selectedPromoCodes.length > 0 && (
                        <>
                          <button
                            type="button"
                            disabled={bulkPromoLoading}
                            onClick={() => handleBulkPromoAction('activate')}
                            className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
                          >
                            Use It / Approve ({selectedPromoCodes.length})
                          </button>
                          <button
                            type="button"
                            disabled={bulkPromoLoading}
                            onClick={() => handleBulkPromoAction('expire')}
                            className="px-3 py-1.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 font-bold hover:bg-amber-500/30 cursor-pointer"
                          >
                            Expire It ({selectedPromoCodes.length})
                          </button>
                          <button
                            type="button"
                            disabled={bulkPromoLoading}
                            onClick={() => handleBulkPromoAction('delete')}
                            className="px-3 py-1.5 rounded-lg bg-rose-500/20 border border-rose-500/40 text-rose-300 font-bold hover:bg-rose-500/30 cursor-pointer"
                          >
                            Delete ({selectedPromoCodes.length})
                          </button>
                        </>
                      )}
                    </div>
                  </div>

                  {visibleCodes.length === 0 ? (
                    <div className="p-8 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl">
                      এই ক্যাটাগরিতে কোনো প্রোমো কোড নেই। উপরে "Generate Code" দিয়ে এক বা একাধিক কোড তৈরি করুন।
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {visibleCodes.map((pc) => {
                        const st = resolveStatus(pc);
                        const isChecked = selectedPromoCodes.includes(pc.code);
                        return (
                          <div
                            key={pc.code}
                            className={`p-4 rounded-2xl border space-y-3 text-xs transition-colors ${
                              isChecked
                                ? 'border-emerald-400 bg-emerald-950/20'
                                : st === 'active'
                                ? 'border-emerald-500/35 bg-[#0B111E]'
                                : st === 'used'
                                ? 'border-cyan-500/30 bg-slate-900/70'
                                : 'border-rose-500/30 bg-slate-900/40 opacity-80'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={(e) =>
                                    setSelectedPromoCodes((prev) =>
                                      e.target.checked
                                        ? [...prev, pc.code]
                                        : prev.filter((item) => item !== pc.code)
                                    )
                                  }
                                  aria-label={`Select promo code ${pc.code}`}
                                  className="w-4 h-4 rounded accent-emerald-500 cursor-pointer shrink-0"
                                />
                                <span
                                  className={`font-mono text-sm font-extrabold truncate select-all ${
                                    st === 'active'
                                      ? 'text-amber-300'
                                      : st === 'used'
                                      ? 'text-cyan-300 line-through'
                                      : 'text-rose-400 line-through'
                                  }`}
                                >
                                  {pc.code}
                                </span>
                              </div>

                              {/* Prominent Side Copy Button + Status Pill */}
                              <div className="flex items-center gap-1.5 shrink-0">
                                <span
                                  className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                                    st === 'active'
                                      ? 'bg-emerald-500 text-slate-950'
                                      : st === 'used'
                                      ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40'
                                      : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                                  }`}
                                >
                                  {st === 'active' ? 'Use It' : st === 'used' ? 'Used' : 'Expired'}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleCopyPromo(pc.code)}
                                  className={`px-2.5 py-1 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                                    copiedPromoCode === pc.code
                                      ? 'bg-emerald-500 text-slate-950'
                                      : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
                                  }`}
                                  title="Copy Promo Code"
                                >
                                  {copiedPromoCode === pc.code ? (
                                    <Check className="w-3 h-3" />
                                  ) : (
                                    <Copy className="w-3 h-3" />
                                  )}
                                  <span>{copiedPromoCode === pc.code ? 'Copied' : 'Copy'}</span>
                                </button>
                              </div>
                            </div>

                            <div className="text-slate-400 flex items-center justify-between font-mono text-[11px]">
                              <span>
                                Tier: <strong className="text-white uppercase">{pc.tierId}</strong> ({pc.planId})
                              </span>
                              <span className="tabular-nums">
                                Uses: <strong>{pc.usedCount}</strong>/{pc.maxUses}
                              </span>
                            </div>

                            {pc.assignedToEmail && (
                              <div className="text-[11px] text-cyan-300 truncate">
                                Assigned: {pc.assignedToEmail}
                              </div>
                            )}

                            {Array.isArray(pc.usedByEmails) && pc.usedByEmails.length > 0 && (
                              <div className="text-[11px] text-emerald-300 truncate font-mono">
                                Used by: {pc.usedByEmails.join(', ')}
                              </div>
                            )}

                            {pc.expiresAt && (
                              <div className="text-[10px] text-slate-400 font-mono">
                                Expires: {new Date(pc.expiresAt).toLocaleDateString()}
                              </div>
                            )}

                            <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-slate-800/80">
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard?.writeText(pc.code).catch(() => {});
                                  setAdminMsgPromoCode(pc.code);
                                  setStatusMessage(`Loaded ${pc.code} into Support Chat reply.`);
                                }}
                                className="px-2.5 py-1 rounded-lg bg-emerald-500/15 text-emerald-300 font-bold hover:bg-emerald-500/25 cursor-pointer"
                              >
                                Send in Chat
                              </button>

                              <div className="flex items-center gap-1.5">
                                {st === 'active' ? (
                                  <button
                                    type="button"
                                    onClick={() => handlePromoStatusAction(pc.code, 'expire')}
                                    className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/30 text-amber-300 font-bold hover:bg-amber-500/25 cursor-pointer"
                                  >
                                    Expire It
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => handlePromoStatusAction(pc.code, 'activate')}
                                    className="px-2.5 py-1 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-bold hover:bg-emerald-500/25 cursor-pointer"
                                  >
                                    Use It
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDeletePromoCode(pc.code)}
                                  className="p-1.5 rounded-lg text-rose-400 hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
                                  title="Delete Promo Code"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* User <-> Admin Messaging Inbox */}
          <div
            className={`p-6 sm:p-8 rounded-2xl border space-y-5 ${
              isDark ? 'bg-[#111726] border-slate-800' : 'bg-white border-slate-200 shadow-sm'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold font-display">
                  User Pro Support Messages (মেসেজ, ভয়েস ও প্রোমো কোড পাঠান)
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  ইউজারদের পাঠানো মেসেজ, ছবি ও ভয়েস নোট দেখুন এবং রিপ্লাইয়ে প্রোমো কোড বা ভয়েস পাঠান।
                </p>
              </div>
              <button
                type="button"
                onClick={loadSupportThreads}
                disabled={loadingThreads}
                className="px-3.5 py-2 rounded-xl border border-slate-700 bg-slate-900/60 text-slate-200 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingThreads ? 'animate-spin' : ''}`} />
                <span>Refresh Inbox</span>
              </button>
            </div>

            {supportThreads.length === 0 ? (
              <div className="p-10 text-center text-xs text-slate-400 border border-dashed border-slate-800 rounded-xl">
                এখনো কোনো ইউজার প্রো অ্যাক্টিভেশন চ্যাটে মেসেজ পাঠায়নি।
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Left Thread List */}
                <div className="lg:col-span-4 space-y-2 max-h-[460px] overflow-y-auto">
                  {supportThreads.map((th) => {
                    const isSel = selectedThreadId === th.threadId;
                    return (
                      <button
                        key={th.threadId}
                        type="button"
                        onClick={() => setSelectedThreadId(th.threadId)}
                        className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${
                          isSel
                            ? 'border-emerald-400 bg-emerald-500/10'
                            : 'border-slate-800 bg-slate-900/50 hover:border-slate-700'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 text-xs font-bold text-white">
                          <span className="truncate">{th.userName || th.threadId}</span>
                          <span className="text-[10px] font-mono text-emerald-400">
                            {th.messageCount} msgs
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate font-mono mt-0.5">
                          {th.threadId}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Right Active Conversation & Composer */}
                <div className="lg:col-span-8 flex flex-col rounded-xl border border-slate-800 bg-[#0B0F17] overflow-hidden">
                  <div className="p-4 space-y-3 max-h-[340px] overflow-y-auto flex-1">
                    {(
                      supportThreads.find((t) => t.threadId === selectedThreadId)?.messages || []
                    ).map((m: any) => {
                      const isAdminMsg = m.senderRole === 'admin';
                      return (
                        <div
                          key={m.id}
                          className={`flex ${isAdminMsg ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[82%] rounded-xl p-3 text-xs space-y-1.5 ${
                              isAdminMsg
                                ? 'bg-emerald-600 text-slate-950 font-medium'
                                : 'bg-slate-800 text-slate-100'
                            }`}
                          >
                            <div className="text-[10px] opacity-75 font-bold">
                              {isAdminMsg ? 'Admin' : m.userName} ·{' '}
                              {new Date(m.createdAt).toLocaleTimeString()}
                            </div>
                            {m.text && <p className="whitespace-pre-wrap">{m.text}</p>}
                            {m.imageDataUrl && (
                              <img
                                src={m.imageDataUrl}
                                alt="User attachment"
                                className="max-h-44 rounded-lg border border-black/20"
                              />
                            )}
                            {m.voiceDataUrl && (
                              <audio controls src={m.voiceDataUrl} className="w-56 h-8" />
                            )}
                            {m.promoCode && (
                              <div className="px-2.5 py-1 rounded bg-black/20 font-mono font-extrabold text-amber-200">
                                Promo Code Sent: {m.promoCode}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Admin Reply Form */}
                  <form
                    onSubmit={handleSendAdminMessage}
                    className="p-3 border-t border-slate-800 bg-slate-900/70 space-y-2.5 text-xs"
                  >
                    {(adminMsgImageUrl || adminMsgVoiceUrl) && (
                      <div className="flex flex-wrap items-center gap-3">
                        {adminMsgImageUrl && (
                          <div className="relative">
                            <img
                              src={adminMsgImageUrl}
                              alt="Admin upload preview"
                              className="h-14 rounded-lg border border-slate-600"
                            />
                            <button
                              type="button"
                              onClick={() => setAdminMsgImageUrl(null)}
                              className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px]"
                            >
                              ×
                            </button>
                          </div>
                        )}
                        {adminMsgVoiceUrl && (
                          <div className="flex items-center gap-2">
                            <audio controls src={adminMsgVoiceUrl} className="h-8 w-44" />
                            <button
                              type="button"
                              onClick={() => setAdminMsgVoiceUrl(null)}
                              className="text-rose-400 font-bold"
                            >
                              Remove
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                      <input
                        type="text"
                        value={adminMsgPromoCode}
                        onChange={(e) => setAdminMsgPromoCode(e.target.value.toUpperCase())}
                        placeholder="Attach Promo Code (Optional)"
                        className="px-3 py-2 rounded-lg bg-[#0B0F17] border border-amber-500/40 text-amber-300 font-mono uppercase"
                      />
                      <input
                        type="text"
                        value={adminMsgText}
                        onChange={(e) => setAdminMsgText(e.target.value)}
                        placeholder="Type reply message..."
                        className="sm:col-span-2 px-3 py-2 rounded-lg bg-[#0B0F17] border border-slate-700 text-white"
                      />
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <label className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-slate-200 cursor-pointer inline-flex items-center gap-1.5">
                          <ImageIcon className="w-3.5 h-3.5" />
                          <span>Photo</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              const reader = new FileReader();
                              reader.onload = () => {
                                if (typeof reader.result === 'string') {
                                  setAdminMsgImageUrl(reader.result);
                                }
                              };
                              reader.readAsDataURL(file);
                            }}
                          />
                        </label>

                        {isAdminRecording ? (
                          <button
                            type="button"
                            onClick={stopAdminVoiceRec}
                            className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <MicOff className="w-3.5 h-3.5" />
                            <span>Stop ({adminRecordSec}s)</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={startAdminVoiceRec}
                            className="px-3 py-1.5 rounded-lg border border-slate-700 bg-slate-800 text-emerald-400 inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <Mic className="w-3.5 h-3.5" />
                            <span>Voice</span>
                          </button>
                        )}
                      </div>

                      <button
                        type="submit"
                        disabled={sendingAdminMsg || !selectedThreadId}
                        className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {sendingAdminMsg ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Send className="w-3.5 h-3.5" />
                        )}
                        <span>Send Reply</span>
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT APPLICATION (FULL WORKFLOW) */}
      {showAppForm && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <div
            className={`w-full max-w-3xl rounded-2xl border p-6 space-y-5 max-h-[92vh] overflow-y-auto ${
              isDark
                ? 'bg-[#111726] border-slate-800 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h2 className="text-lg font-bold font-display">
                  {editingAppId ? 'Edit Application Details' : 'Add New Application'}
                </h2>
                <p className="text-[11px] text-slate-400">
                  Persists to shared Git-based JSON catalog (data/catalog.json) without exposing credentials in frontend code.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAppForm(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveApp} className="space-y-4 text-xs">
              {/* Row 1: App Name, Version, Category, Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block font-medium mb-1">
                    App Name (English) *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., SpeedX Turbo Booster"
                    value={appForm.name}
                    onChange={(e) => {
                      const newName = e.target.value;
                      const autoPkg = !packageManuallyEdited
                        ? `com.speedx.${
                            newName
                              .toLowerCase()
                              .replace(/[^a-z0-9]/g, '') || 'newapp'
                          }`
                        : appForm.packageName;
                      setAppForm({
                        ...appForm,
                        name: newName,
                        packageName: autoPkg,
                      });
                    }}
                    className="w-full px-3 py-2 rounded-lg border bg-[#0B0F17] border-slate-800 text-slate-100"
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">
                    Version *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g., 1.0.0"
                    value={appForm.versionName}
                    onChange={(e) =>
                      setAppForm({ ...appForm, versionName: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border font-mono bg-[#0B0F17] border-slate-800 text-slate-100"
                  />
                </div>

                <div>
                  <label className="block font-medium mb-1">
                    Category *
                  </label>
                  <select
                    value={appForm.categoryIds[0] || 1}
                    onChange={(e) => {
                      const selectedId = Number(e.target.value);
                      const matchedCat = (
                        dashboardData?.categories || []
                      ).find((c: any) => c.id === selectedId);
                      setAppForm({
                        ...appForm,
                        categoryIds: [selectedId],
                        appType:
                          matchedCat?.categoryType === 'game' ? 'game' : 'app',
                      });
                    }}
                    className="w-full px-3 py-2 rounded-lg border bg-[#0B0F17] border-slate-800 text-slate-100"
                  >
                    {(dashboardData?.categories || []).map((c: any) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.categoryType === 'game' ? 'Game' : 'App'})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-medium mb-1">
                    Android Package Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={appForm.packageName}
                    onChange={(e) => {
                      setPackageManuallyEdited(true);
                      setAppForm({ ...appForm, packageName: e.target.value });
                    }}
                    placeholder="com.publisher.app"
                    className="w-full px-3 py-2 rounded-lg border font-mono bg-[#0B0F17] border-slate-800 text-slate-100"
                  />
                </div>
              </div>

              {/* MediaFire Download URL & File Size */}
              <div className="p-3.5 rounded-xl border border-emerald-500/30 bg-emerald-500/[0.04] space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-3 space-y-1">
                    <label className="font-semibold text-emerald-400 flex items-center gap-1.5">
                      <LinkIcon className="w-3.5 h-3.5" />
                      <span>
                        MediaFire Download URL (or Direct APK Mirror URL) *
                      </span>
                    </label>
                    <input
                      type="url"
                      required
                      value={appForm.downloadUrl}
                      onChange={(e) =>
                        setAppForm({ ...appForm, downloadUrl: e.target.value })
                      }
                      placeholder="https://www.mediafire.com/file/your-app-package.apk/file"
                      className="w-full px-3 py-2 rounded-lg border font-mono bg-[#0B0F17] border-slate-800 text-slate-100"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-emerald-400 block">
                      APK Size (MB)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      min="0.5"
                      value={appForm.fileSizeMb}
                      onChange={(e) =>
                        setAppForm({
                          ...appForm,
                          fileSizeMb: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border font-mono bg-[#0B0F17] border-slate-800 text-slate-100"
                    />
                  </div>
                </div>
                <div className="text-[11px] text-slate-400">
                  Users clicking Download on the public page will complete the Monetag ad gate and receive this verified MediaFire / external download link.
                </div>
              </div>

              {/* Screenshot 4 "More App Info" Editable Specifications */}
              <div className="p-3.5 rounded-xl border border-slate-800 bg-[#0B0F17]/60 space-y-3">
                <div className="text-xs font-bold text-[#24CD77]">
                  More App Info &amp; Security Specifications (Displayed on App Detail Page)
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-slate-400 mb-1">
                      Requires Android
                    </label>
                    <input
                      type="text"
                      value={appForm.minimumAndroidVersion}
                      onChange={(e) =>
                        setAppForm({
                          ...appForm,
                          minimumAndroidVersion: e.target.value,
                        })
                      }
                      placeholder="Android 5.0+ (Lollipop, API 21)"
                      className="w-full px-3 py-2 rounded-lg border bg-[#0B0F17] border-slate-800 text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">
                      Architecture
                    </label>
                    <input
                      type="text"
                      value={appForm.architecture}
                      onChange={(e) =>
                        setAppForm({ ...appForm, architecture: e.target.value })
                      }
                      placeholder="arm64-v8a,armeabi-v7a,x86,x86_64"
                      className="w-full px-3 py-2 rounded-lg border font-mono bg-[#0B0F17] border-slate-800 text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">
                      Languages
                    </label>
                    <input
                      type="text"
                      value={appForm.languages}
                      onChange={(e) =>
                        setAppForm({ ...appForm, languages: e.target.value })
                      }
                      placeholder="English 72 more"
                      className="w-full px-3 py-2 rounded-lg border bg-[#0B0F17] border-slate-800 text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">
                      Content Rating
                    </label>
                    <input
                      type="text"
                      value={appForm.ageRating}
                      onChange={(e) =>
                        setAppForm({ ...appForm, ageRating: e.target.value })
                      }
                      placeholder="Everyone"
                      className="w-full px-3 py-2 rounded-lg border bg-[#0B0F17] border-slate-800 text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">
                      App Permissions Count
                    </label>
                    <input
                      type="number"
                      min={0}
                      value={appForm.permissionsCount}
                      onChange={(e) =>
                        setAppForm({
                          ...appForm,
                          permissionsCount: Number(e.target.value),
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border font-mono bg-[#0B0F17] border-slate-800 text-slate-100"
                    />
                  </div>

                  <div>
                    <label className="block text-slate-400 mb-1">
                      APK Signature Hash
                    </label>
                    <input
                      type="text"
                      value={appForm.signatureFingerprint}
                      onChange={(e) =>
                        setAppForm({
                          ...appForm,
                          signatureFingerprint: e.target.value,
                        })
                      }
                      placeholder="8e2599af15ca46ab4fc528670bf2dc0008b44604"
                      className="w-full px-3 py-2 rounded-lg border font-mono bg-[#0B0F17] border-slate-800 text-slate-100"
                    />
                  </div>
                </div>
              </div>

              {/* App Icon URL with Live Thumbnail Preview */}
              {/* Media Upload Loading Status */}
              {uploadingMedia && (
                <div className="p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2 animate-pulse shadow-md">
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-400 shrink-0" />
                  <span className="font-semibold">{uploadingMedia}</span>
                </div>
              )}

              {/* 1. App Icon Upload & URL */}
              <div className="space-y-2 p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
                <div className="flex items-center justify-between">
                  <label className="font-semibold text-xs flex items-center gap-1.5 text-slate-200">
                    <ImageIcon className="w-4 h-4 text-emerald-400" />
                    <span>App Icon (ছবি আপলোড বা ইউআরএল) *</span>
                  </label>
                  <label className="cursor-pointer px-3 py-1.5 rounded-xl brand-gradient-bg text-slate-950 font-bold text-xs inline-flex items-center gap-1.5 hover:opacity-90 shadow-sm active:scale-95 transition-all">
                    <Upload className="w-3.5 h-3.5" />
                    <span>আইকন ফাইল আপলোড</span>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          handleUploadFile(e.target.files[0], 'icon');
                        }
                      }}
                    />
                  </label>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <img
                    src={
                      normalizeAppImageUrl(appForm.iconKey) ||
                      DEFAULT_CATALOG_BANNER
                    }
                    alt="Icon preview"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src = DEFAULT_CATALOG_BANNER;
                    }}
                    className="w-14 h-14 rounded-2xl object-contain p-0.5 border-2 border-emerald-500/40 bg-slate-950 shrink-0 shadow-md"
                  />
                  <div className="flex-1 space-y-1">
                    <input
                      type="text"
                      required
                      value={appForm.iconKey}
                      onChange={(e) =>
                        setAppForm({ ...appForm, iconKey: e.target.value })
                      }
                      placeholder="Icon URL or uploaded path..."
                      className="w-full px-3 py-1.5 rounded-lg border font-mono text-xs bg-[#0B0F17] border-slate-800 text-slate-100"
                    />
                    <div className="text-[10px] text-slate-400">
                      {isTemporaryBlobUrl(appForm.iconKey) || isLocalFilesystemPath(appForm.iconKey)
                        ? '⚠ Temporary blob/local path cannot persist. Please upload the image file.'
                        : appForm.iconKey.startsWith('/api/media/') ||
                          appForm.iconKey.startsWith('/uploads/') ||
                          appForm.iconKey.startsWith('https://')
                        ? '✅ Persistent image URL ready'
                        : 'ছবি আপলোড করতে উপরের বাটনে চাপুন অথবা সরাসরি HTTPS ইউআরএল দিন'}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. App Screenshots Multiple Upload & Gallery */}
              <div className="space-y-3 p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="font-semibold text-xs flex items-center gap-1.5 text-slate-200">
                      <ImageIcon className="w-4 h-4 text-cyan-400" />
                      <span>App Screenshots ({appForm.screenshotUrls.filter(Boolean).length}টি আপলোড হয়েছে)</span>
                    </label>
                    <div className="text-[10px] text-slate-400">
                      একসাথে এক বা একাধিক স্ক্রিনশট ফাইল নির্বাচন করে সরাসরি আপলোড করুন
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <label className="cursor-pointer px-3.5 py-1.5 rounded-xl bg-cyan-500/20 border border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/30 font-bold text-xs inline-flex items-center gap-1.5 shadow-sm active:scale-95 transition-all">
                      <Upload className="w-3.5 h-3.5" />
                      <span>ছবি আপলোড করুন (Multi-Upload)</span>
                      <input
                        type="file"
                        accept="image/*"
                        multiple
                        className="hidden"
                        onChange={(e) => handleUploadMultipleScreenshots(e.target.files)}
                      />
                    </label>

                    <button
                      type="button"
                      onClick={() =>
                        setAppForm({
                          ...appForm,
                          screenshotUrls: [...appForm.screenshotUrls, ''],
                        })
                      }
                      className="px-2.5 py-1.5 rounded-xl border border-slate-700 text-slate-300 hover:text-white text-xs inline-flex items-center gap-1"
                      title="Add URL field"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>URL যোগ</span>
                    </button>
                  </div>
                </div>

                {/* Screenshot Previews Grid */}
                {appForm.screenshotUrls.filter(Boolean).length > 0 ? (
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                    {appForm.screenshotUrls.map((shotUrl, idx) => {
                      if (!shotUrl.trim()) return null;
                      return (
                        <div
                          key={idx}
                          className="relative group rounded-xl overflow-hidden border border-slate-700 bg-slate-950 aspect-video shadow-md"
                        >
                          <img
                            src={shotUrl}
                            alt={`Screenshot ${idx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                          />
                          <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-2">
                            <button
                              type="button"
                              onClick={() => {
                                const updated = appForm.screenshotUrls.filter((_, i) => i !== idx);
                                setAppForm({ ...appForm, screenshotUrls: updated });
                              }}
                              className="p-1.5 rounded-lg bg-red-600/90 hover:bg-red-600 text-white shadow-lg transition-transform hover:scale-110"
                              title="Delete this screenshot"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                          <span className="absolute bottom-1 left-1.5 px-1.5 py-0.5 rounded bg-black/70 text-[9px] font-mono text-slate-300 pointer-events-none">
                            #{idx + 1}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-4 rounded-xl border border-dashed border-slate-700 text-center text-xs text-slate-400">
                    কোনো স্ক্রিনশট এখনও যুক্ত করা হয়নি। উপরের বাটন দিয়ে ছবি আপলোড করুন।
                  </div>
                )}
              </div>

              {/* 3. App Gameplay Video / Trailer Upload */}
              <div className="space-y-2 p-4 rounded-2xl bg-slate-900/60 border border-slate-800">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div>
                    <label className="font-semibold text-xs flex items-center gap-1.5 text-slate-200">
                      <Film className="w-4 h-4 text-violet-400" />
                      <span>App Video / Gameplay Trailer (ভিডিও আপলোড বা ইউআরএল)</span>
                    </label>
                    <div className="text-[10px] text-slate-400">
                      অ্যাপ ডিটেইলস পেজে দেখানোর জন্য MP4 বা WebM ভিডিও আপলোড করুন
                    </div>
                  </div>

                  <label className="cursor-pointer px-3.5 py-1.5 rounded-xl bg-violet-500/20 border border-violet-500/40 text-violet-300 hover:bg-violet-500/30 font-bold text-xs inline-flex items-center gap-1.5 shadow-sm active:scale-95 transition-all">
                    <Upload className="w-3.5 h-3.5" />
                    <span>ভিডিও ফাইল আপলোড</span>
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files?.[0]) {
                          handleUploadFile(e.target.files[0], 'video');
                        }
                      }}
                    />
                  </label>
                </div>

                <div className="space-y-2 pt-1">
                  <input
                    type="text"
                    value={appForm.videoUrl || ''}
                    onChange={(e) => setAppForm({ ...appForm, videoUrl: e.target.value })}
                    placeholder="Video URL (e.g. /uploads/video.mp4 or https://...)"
                    className="w-full px-3 py-1.5 rounded-lg border font-mono text-xs bg-[#0B0F17] border-slate-800 text-slate-100"
                  />

                  {appForm.videoUrl && (
                    <div className="relative rounded-xl overflow-hidden border border-slate-700 bg-black">
                      <video
                        src={appForm.videoUrl}
                        controls
                        className="w-full max-h-48 object-contain"
                      />
                      <button
                        type="button"
                        onClick={() => setAppForm({ ...appForm, videoUrl: '' })}
                        className="absolute top-2 right-2 p-1.5 rounded-lg bg-red-600/90 hover:bg-red-600 text-white text-xs flex items-center gap-1 shadow-lg"
                      >
                        <Trash2 className="w-3 h-3" />
                        <span>ভিডিও রিমুভ</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Description */}
              <div className="space-y-3">
                <div>
                  <label className="block font-medium mb-1">
                    App Description *
                  </label>
                  <textarea
                    rows={4}
                    required
                    placeholder="Detailed description of features, Android compatibility, and installation notes..."
                    value={appForm.description}
                    onChange={(e) =>
                      setAppForm({ ...appForm, description: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border bg-[#0B0F17] border-slate-800 text-slate-100"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-medium mb-1">
                      Short Summary (Auto-filled if left blank)
                    </label>
                    <input
                      type="text"
                      value={appForm.shortDescription}
                      onChange={(e) =>
                        setAppForm({
                          ...appForm,
                          shortDescription: e.target.value,
                        })
                      }
                      placeholder="Brief 1-sentence card summary"
                      className="w-full px-3 py-2 rounded-lg border bg-[#0B0F17] border-slate-800 text-slate-100"
                    />
                  </div>
                  <div>
                    <label className="block font-medium mb-1">
                      Release Notes / Changelog
                    </label>
                    <input
                      type="text"
                      value={appForm.changelog}
                      onChange={(e) =>
                        setAppForm({ ...appForm, changelog: e.target.value })
                      }
                      placeholder="What's new in this version"
                      className="w-full px-3 py-2 rounded-lg border bg-[#0B0F17] border-slate-800 text-slate-100"
                    />
                  </div>
                </div>
              </div>

              {/* Optional Bilingual & Publisher Metadata */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-1">
                <div>
                  <label className="block font-medium mb-1">
                    App Name (বাংলা / Optional)
                  </label>
                  <input
                    type="text"
                    value={appForm.nameBn}
                    onChange={(e) =>
                      setAppForm({ ...appForm, nameBn: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border bg-[#0B0F17] border-slate-800 text-slate-100"
                  />
                </div>
                <div>
                  <label className="block font-medium mb-1">Publisher</label>
                  <select
                    value={appForm.developerId}
                    onChange={(e) =>
                      setAppForm({
                        ...appForm,
                        developerId: Number(e.target.value),
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border bg-[#0B0F17] border-slate-800 text-slate-100"
                  >
                    {(dashboardData?.developers || []).map((d: any) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-medium mb-1">Type</label>
                  <select
                    value={appForm.appType}
                    onChange={(e) =>
                      setAppForm({ ...appForm, appType: e.target.value as any })
                    }
                    className="w-full px-3 py-2 rounded-lg border bg-[#0B0F17] border-slate-800 text-slate-100"
                  >
                    <option value="app">Application</option>
                    <option value="game">Game</option>
                  </select>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={appForm.isFeatured}
                    onChange={(e) =>
                      setAppForm({ ...appForm, isFeatured: e.target.checked })
                    }
                  />
                  <span>Featured on Homepage</span>
                </label>
              </div>

              {/* Action Buttons: Save as Draft, Unpublish, Publish Now */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setShowAppForm(false)}
                  className="px-4 py-2 rounded-lg border border-slate-700 text-slate-300 hover:text-white"
                >
                  Cancel
                </button>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => submitAppWithStatus('draft')}
                    className="px-4 py-2 rounded-lg border border-amber-500/50 text-amber-300 hover:bg-amber-500/10 font-semibold inline-flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Save as Draft</span>
                  </button>

                  {editingAppId && appForm.status === 'published' && (
                    <button
                      type="button"
                      onClick={() => submitAppWithStatus('unpublished')}
                      className="px-4 py-2 rounded-lg border border-slate-600 text-slate-200 hover:bg-slate-800 font-semibold"
                    >
                      Save &amp; Unpublish
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => submitAppWithStatus('published')}
                    className="px-5 py-2 rounded-lg bg-emerald-500 text-slate-950 font-bold hover:bg-emerald-400 inline-flex items-center gap-1.5"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>
                      {editingAppId ? 'Save & Publish' : 'Publish App'}
                    </span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: PREVIEW APP BEFORE PUBLISHING */}
      {previewApp && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4 overflow-y-auto">
          <div
            className={`w-full max-w-2xl rounded-2xl border p-6 space-y-4 max-h-[90vh] overflow-y-auto ${
              isDark
                ? 'bg-[#111726] border-slate-800 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="text-xs font-mono text-amber-400">
                ADMIN PREVIEW · Status: {previewApp.status.toUpperCase()} · v
                {previewApp.versionName || '1.0.0'}
              </div>
              <button
                type="button"
                onClick={() => setPreviewApp(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-start gap-4">
              <img
                src={previewApp.iconUrl || previewApp.iconKey}
                alt={previewApp.name}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-2xl object-cover border border-slate-700 bg-slate-900 shrink-0"
              />
              <div className="space-y-1 min-w-0">
                <h3 className="text-xl font-bold font-display">
                  {previewApp.name}
                </h3>
                <div className="text-xs font-mono text-emerald-400">
                  {previewApp.packageName} · v{previewApp.versionName || '1.0.0'}{' '}
                  ·{' '}
                  {(previewApp.categoryNames && previewApp.categoryNames[0]) ||
                    previewApp.appType}
                </div>
                {previewApp.downloadUrl && (
                  <div className="text-xs font-mono text-slate-400 truncate">
                    Download URL:{' '}
                    <a
                      href={previewApp.downloadUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-emerald-400 underline"
                    >
                      {previewApp.downloadUrl}
                    </a>
                  </div>
                )}
              </div>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed whitespace-pre-line">
              {previewApp.description}
            </p>

            {previewApp.screenshotUrls &&
              previewApp.screenshotUrls.length > 0 && (
                <div className="space-y-2 pt-2">
                  <div className="text-xs font-semibold text-slate-400">
                    Screenshots ({previewApp.screenshotUrls.length})
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    {previewApp.screenshotUrls.map((url: string, i: number) => (
                      <img
                        key={i}
                        src={url}
                        alt={`${previewApp.name} screenshot ${i + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-32 object-cover rounded-xl border border-slate-800"
                      />
                    ))}
                  </div>
                </div>
              )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-3 border-t border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => {
                  const target = previewApp;
                  setPreviewApp(null);
                  handleOpenEditApp(target);
                }}
                className="px-4 py-2 rounded-lg border border-slate-700 text-slate-200"
              >
                Edit Details
              </button>
              {previewApp.status === 'published' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      handleStatusChange(previewApp.id, 'unpublished');
                      setPreviewApp(null);
                    }}
                    className="px-4 py-2 rounded-lg border border-amber-500/40 text-amber-300"
                  >
                    Unpublish
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPreviewApp(null);
                      navigate(`/app/${previewApp.slug}`);
                    }}
                    className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-bold"
                  >
                    Open Live Public Page →
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    handleStatusChange(previewApp.id, 'published');
                    setPreviewApp(null);
                  }}
                  className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-bold"
                >
                  Approve &amp; Publish Now
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL: NEW CATEGORY */}
      {showCatModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateCategory}
            className={`w-full max-w-md rounded-2xl border p-6 space-y-4 text-xs ${
              isDark
                ? 'bg-[#111726] border-slate-800 text-slate-100'
                : 'bg-white border-slate-200 text-slate-900'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="text-base font-bold font-display">
                Create Bilingual Category
              </h3>
              <button
                type="button"
                onClick={() => setShowCatModal(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div>
              <label className="block font-medium mb-1">
                Category Name (English) *
              </label>
              <input
                type="text"
                required
                value={catForm.name}
                onChange={(e) =>
                  setCatForm({ ...catForm, name: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border bg-[#0B0F17] border-slate-800 text-slate-100"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">
                Category Name (বাংলা / Bengali) *
              </label>
              <input
                type="text"
                required
                value={catForm.nameBn}
                onChange={(e) =>
                  setCatForm({ ...catForm, nameBn: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg border bg-[#0B0F17] border-slate-800 text-slate-100"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Type</label>
              <select
                value={catForm.categoryType}
                onChange={(e) =>
                  setCatForm({
                    ...catForm,
                    categoryType: e.target.value as any,
                  })
                }
                className="w-full px-3 py-2 rounded-lg border bg-[#0B0F17] border-slate-800 text-slate-100"
              >
                <option value="app">Apps</option>
                <option value="game">Games</option>
              </select>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCatModal(false)}
                className="px-4 py-2 rounded-lg border border-slate-700"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-lg bg-emerald-500 text-slate-950 font-bold"
              >
                Create Category
              </button>
            </div>
          </form>
        </div>
      )}

      {/* VIP / BIP Users Management Panel */}
      {activeTab === 'bip_users' && (
        <div
          className={`p-5 rounded-2xl border space-y-4 ${
            isDark ? 'bg-[#111726] border-slate-800' : 'bg-white border-slate-200'
          }`}
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold font-display">
                VIP / BIP Membership &amp; Ad-Free Verification
              </h2>
              <p className="text-xs text-slate-400">
                View every user&apos;s verified server-side VIP status, expiration date, and ad visibility, or manually activate/deactivate VIP.
              </p>
            </div>
            <button
              type="button"
              onClick={loadVipUsers}
              className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-emerald-500/60 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer self-start"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingVipUsers ? 'animate-spin' : ''}`} />
              <span>Refresh Status</span>
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAdminVipAction(newVipEmail, 'activate', newVipPlan);
            }}
            className={`p-3.5 rounded-xl border flex flex-col sm:flex-row gap-2.5 items-stretch sm:items-center ${
              isDark ? 'bg-[#0B0F17] border-slate-800' : 'bg-slate-50 border-slate-200'
            }`}
          >
            <input
              type="email"
              required
              placeholder="User email (e.g. member@gmail.com)"
              value={newVipEmail}
              onChange={(e) => setNewVipEmail(e.target.value)}
              className={`flex-1 px-3 py-2 rounded-lg border text-xs ${
                isDark
                  ? 'bg-[#111726] border-slate-700 text-slate-100'
                  : 'bg-white border-slate-300 text-slate-900'
              }`}
            />
            <select
              value={newVipPlan}
              onChange={(e) => setNewVipPlan(e.target.value as '7d' | '30d' | '365d')}
              className={`px-3 py-2 rounded-lg border text-xs ${
                isDark
                  ? 'bg-[#111726] border-slate-700 text-slate-100'
                  : 'bg-white border-slate-300 text-slate-900'
              }`}
            >
              <option value="7d">7 Days VIP</option>
              <option value="30d">30 Days VIP</option>
              <option value="365d">365 Days VIP</option>
            </select>
            <button
              type="submit"
              disabled={Boolean(vipUserActionKey)}
              className="px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs cursor-pointer disabled:opacity-60"
            >
              Activate VIP
            </button>
          </form>

          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-slate-400 border-b border-slate-800/70">
                  <th className="py-2 pr-3">User Email</th>
                  <th className="py-2 pr-3">VIP Status</th>
                  <th className="py-2 pr-3">Ads Status</th>
                  <th className="py-2 pr-3">Plan</th>
                  <th className="py-2 pr-3">Expires</th>
                  <th className="py-2 pr-3">Joined / Last Login</th>
                  <th className="py-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {vipUsers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-6 text-center text-slate-500">
                      {loadingVipUsers ? 'Loading users...' : 'No registered users yet. Use the form above to activate VIP for an email.'}
                    </td>
                  </tr>
                ) : (
                  vipUsers.map((u) => (
                    <tr key={u.email} className="border-b border-slate-800/40">
                      <td className="py-2.5 pr-3 font-mono text-slate-200">
                        <div>{u.email}</div>
                        <div className="text-[10px] text-slate-500 font-sans">{u.displayName}</div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`font-bold ${
                            u.isPremiumActive
                              ? 'text-emerald-400'
                              : u.premiumExpired
                              ? 'text-amber-400'
                              : 'text-slate-400'
                          }`}
                        >
                          {u.isPremiumActive
                            ? 'ACTIVE VIP'
                            : u.premiumExpired
                            ? 'EXPIRED'
                            : 'FREE'}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 font-mono">
                        {u.isPremiumActive ? (
                          <span className="text-emerald-400">Ads OFF</span>
                        ) : (
                          <span className="text-rose-400">Ads ON</span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3 uppercase font-mono">
                        {u.premiumPlan || '—'}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-300">
                        {u.premiumExpiresAt
                          ? new Date(u.premiumExpiresAt).toLocaleString()
                          : '—'}
                      </td>
                      <td className="py-2.5 pr-3 font-mono text-[11px] text-slate-400">
                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : '—'}
                        {u.lastLoginAt ? ` · ${new Date(u.lastLoginAt).toLocaleDateString()}` : ''}
                      </td>
                      <td className="py-2.5 text-right whitespace-nowrap space-x-1.5">
                        <button
                          type="button"
                          disabled={Boolean(vipUserActionKey)}
                          onClick={() => handleAdminVipAction(u.email, 'activate', '30d')}
                          className="px-2.5 py-1 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/40 font-semibold cursor-pointer"
                        >
                          +30d
                        </button>
                        <button
                          type="button"
                          disabled={Boolean(vipUserActionKey)}
                          onClick={() => handleAdminVipAction(u.email, 'activate', '365d')}
                          className="px-2.5 py-1 rounded-md bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 font-semibold cursor-pointer"
                        >
                          +1yr
                        </button>
                        {u.isPremiumActive && (
                          <button
                            type="button"
                            disabled={Boolean(vipUserActionKey)}
                            onClick={() => handleAdminVipAction(u.email, 'deactivate')}
                            className="px-2.5 py-1 rounded-md bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 font-semibold cursor-pointer"
                          >
                            Deactivate
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Recoverable Trash Modal */}
      {trashOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setTrashOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl max-h-[80vh] overflow-y-auto rounded-2xl border p-5 space-y-4 ${
              isDark ? 'bg-[#111726] border-slate-700' : 'bg-white border-slate-200'
            }`}
          >
            <div className="flex items-center justify-between border-b border-slate-800/70 pb-3">
              <div>
                <h3 className="font-bold text-base font-display flex items-center gap-2">
                  <Trash2 className="w-4 h-4 text-amber-400" />
                  <span>Deleted Apps Trash ({trashItems.length})</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Soft-deleted apps can be restored anytime or permanently purged.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setTrashOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            {loadingTrash ? (
              <div className="py-8 text-center text-xs text-slate-400">Loading trash...</div>
            ) : trashItems.length === 0 ? (
              <div className="py-8 text-center text-xs text-slate-500">Trash is empty.</div>
            ) : (
              <div className="space-y-2.5">
                {trashItems.map((entry: any) => (
                  <div
                    key={entry.app?.id}
                    className={`p-3 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs ${
                      isDark ? 'bg-[#0B0F17] border-slate-800' : 'bg-slate-50 border-slate-200'
                    }`}
                  >
                    <div>
                      <div className="font-bold">{entry.app?.name}</div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {entry.app?.packageName} · Deleted{' '}
                        {entry.deletedAt ? new Date(entry.deletedAt).toLocaleString() : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => handleRestoreTrashedApp(entry.app.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold cursor-pointer"
                      >
                        Restore
                      </button>
                      <button
                        type="button"
                        onClick={() => handlePurgeTrashedApp(entry.app.id)}
                        className="px-3 py-1.5 rounded-lg border border-rose-500/40 text-rose-400 hover:bg-rose-500/10 font-semibold cursor-pointer"
                      >
                        Delete Forever
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
