import {
  doc,
  setDoc,
  getDocs,
  collection,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  DocumentSnapshot,
} from 'firebase/firestore';
import { db } from '../lib/firebase.ts';
import { toSafeRatingNumber } from '../utils/rating.ts';
import {
  normalizeAppImageUrl,
  resolveAppBannerUrl,
  resolveAppIconUrl,
} from '../utils/imageUrl.ts';

const LOCAL_STORAGE_KEY = 'brother_store_custom_apps_v2';
const PUBLISHED_APPS_PAGE_SIZE = 30;

export interface PersistentAppRecord {
  id?: number;
  slug: string;
  name: string;
  nameBn?: string;
  packageName: string;
  developerId?: number;
  appType: 'app' | 'game';
  shortDescription: string;
  shortDescriptionBn?: string;
  description: string;
  descriptionBn?: string;
  iconKey: string;
  iconUrl?: string;
  bannerKey?: string;
  bannerUrl?: string;
  downloadUrl?: string;
  status: 'draft' | 'published' | 'unpublished' | 'archived';
  sourceType?: string;
  sourceUrl?: string;
  versionName: string;
  fileSizeMb?: number;
  redistributionAuthorized: boolean;
  isFeatured?: boolean;
  updatedAt?: string;
}

export function saveAppToLocalBackup(app: PersistentAppRecord): void {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    const list: PersistentAppRecord[] = raw ? JSON.parse(raw) : [];
    const idx = list.findIndex(
      (a) => a.slug === app.slug || (app.id && a.id === app.id)
    );
    if (idx >= 0) {
      list[idx] = { ...list[idx], ...app };
    } else {
      list.unshift(app);
    }
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(list));
  } catch (err) {
    console.warn('LocalStorage save failed:', err);
  }
}

export function getLocalBackupApps(): PersistentAppRecord[] {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function normalizeAppRecord<T extends Record<string, any>>(app: T): T {
  const numRating = toSafeRatingNumber(app.verifiedRating);
  const safeIcon = resolveAppIconUrl(app);
  const safeBanner = resolveAppBannerUrl(app);
  const normalizedIconKey = normalizeAppImageUrl(app.iconKey) || safeIcon || '';
  const normalizedBannerKey =
    normalizeAppImageUrl(app.bannerKey) || safeBanner || null;
  return {
    ...app,
    iconKey: normalizedIconKey,
    iconUrl: safeIcon || '',
    bannerKey: normalizedBannerKey,
    bannerUrl: safeBanner || safeIcon || null,
    verifiedRating: numRating !== null && numRating > 0 ? numRating : null,
    verifiedRatingCount: Number.isFinite(Number(app.verifiedRatingCount))
      ? Number(app.verifiedRatingCount)
      : 0,
  };
}

function sanitizeForFirestore(app: PersistentAppRecord): Record<string, any> {
  const nowIso = new Date().toISOString();
  const docId = String(app.slug || app.id || `app-${Date.now()}`)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '-')
    .slice(0, 120);

  const payload: Record<string, any> = {
    slug: docId,
    name: String(app.name || 'Untitled App').slice(0, 160),
    packageName: String(app.packageName || 'com.brotherstore.app').slice(0, 160),
    status: ['draft', 'published', 'unpublished', 'archived'].includes(app.status)
      ? app.status
      : 'published',
    updatedAt: String(app.updatedAt || nowIso).slice(0, 40),
    syncedAt: nowIso,
  };

  if (typeof app.id === 'number' && Number.isFinite(app.id)) payload.id = app.id;
  if (typeof app.developerId === 'number' && Number.isFinite(app.developerId)) {
    payload.developerId = app.developerId;
  }
  if (typeof app.fileSizeMb === 'number' && Number.isFinite(app.fileSizeMb)) {
    payload.fileSizeMb = app.fileSizeMb;
  }
  if (typeof app.redistributionAuthorized === 'boolean') {
    payload.redistributionAuthorized = app.redistributionAuthorized;
  }
  if (typeof app.isFeatured === 'boolean') payload.isFeatured = app.isFeatured;
  if (app.nameBn) payload.nameBn = String(app.nameBn).slice(0, 160);
  if (app.appType === 'app' || app.appType === 'game') payload.appType = app.appType;
  if (app.shortDescription) payload.shortDescription = String(app.shortDescription).slice(0, 400);
  if (app.shortDescriptionBn) payload.shortDescriptionBn = String(app.shortDescriptionBn).slice(0, 400);
  if (app.description) payload.description = String(app.description).slice(0, 4000);
  if (app.descriptionBn) payload.descriptionBn = String(app.descriptionBn).slice(0, 4000);
  const cleanIconKey = normalizeAppImageUrl(app.iconKey);
  const cleanIconUrl = normalizeAppImageUrl(app.iconUrl) || cleanIconKey;
  const cleanBannerKey = normalizeAppImageUrl(app.bannerKey);
  const cleanBannerUrl =
    normalizeAppImageUrl(app.bannerUrl) || cleanBannerKey || cleanIconUrl;

  if (cleanIconKey) payload.iconKey = String(cleanIconKey).slice(0, 500);
  if (cleanIconUrl) payload.iconUrl = String(cleanIconUrl).slice(0, 800);
  if (cleanBannerKey) payload.bannerKey = String(cleanBannerKey).slice(0, 500);
  if (cleanBannerUrl) payload.bannerUrl = String(cleanBannerUrl).slice(0, 800);
  if (app.downloadUrl) payload.downloadUrl = String(app.downloadUrl).slice(0, 800);
  if (app.sourceType) payload.sourceType = String(app.sourceType).slice(0, 60);
  if (app.sourceUrl) payload.sourceUrl = String(app.sourceUrl).slice(0, 800);
  if (app.versionName) payload.versionName = String(app.versionName).slice(0, 40);

  return payload;
}

export async function persistAppToCloudAndLocal(
  app: PersistentAppRecord
): Promise<{ localSaved: boolean; cloudSynced: boolean; error?: string }> {
  const normalized = normalizeAppRecord(app);
  let localSaved = false;
  try {
    saveAppToLocalBackup(normalized);
    localSaved = true;
  } catch {
    localSaved = false;
  }

  try {
    const cleanPayload = sanitizeForFirestore(normalized);
    await setDoc(doc(db, 'published_apps', cleanPayload.slug), cleanPayload, {
      merge: true,
    });
    return { localSaved, cloudSynced: true };
  } catch (err: any) {
    const msg = err?.message || 'Firestore sync requires verified Google admin sign-in.';
    console.warn('Firestore cloud backup note:', msg);
    return { localSaved, cloudSynced: false, error: msg };
  }
}

export async function fetchCloudPublishedApps(
  pageSize = PUBLISHED_APPS_PAGE_SIZE,
  cursor?: DocumentSnapshot | null
): Promise<PersistentAppRecord[]> {
  try {
    const clampedLimit = Math.min(50, Math.max(1, pageSize));
    const baseConstraints = [
      where('status', '==', 'published'),
      orderBy('updatedAt', 'desc'),
      limit(clampedLimit),
    ];
    const q = cursor
      ? query(collection(db, 'published_apps'), where('status', '==', 'published'), orderBy('updatedAt', 'desc'), startAfter(cursor), limit(clampedLimit))
      : query(collection(db, 'published_apps'), ...baseConstraints);
    const snap = await getDocs(q);
    const cloudApps: PersistentAppRecord[] = [];
    snap.forEach((d) => {
      cloudApps.push(normalizeAppRecord(d.data() as PersistentAppRecord));
    });
    return cloudApps;
  } catch (err) {
    console.debug('Cloud published apps lookup note:', err);
    return [];
  }
}

export async function removeAppFromPersistence(slugOrId: string | number): Promise<void> {
  // 1. Remove from LocalStorage so it never revives in browser
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) {
      const list: PersistentAppRecord[] = JSON.parse(raw);
      const updated = list.filter(
        (a) => a.slug !== String(slugOrId) && a.id !== Number(slugOrId) && a.slug !== slugOrId
      );
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated));
    }
  } catch (err) {
    console.warn('LocalStorage remove note:', err);
  }

  // 2. Remove from Firestore published_apps collection
  try {
    const docId = String(slugOrId);
    await deleteDoc(doc(db, 'published_apps', docId));
  } catch (err) {
    console.debug('Firestore app deletion note:', err);
  }
}

/**
 * Cache Management Utilities for Developer Console & Troubleshooting
 */
export function getLocalStorageCacheStats(): {
  appCount: number;
  sizeBytes: number;
  formattedSize: string;
  hasStaleData: boolean;
  appsList: PersistentAppRecord[];
} {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) {
      return { appCount: 0, sizeBytes: 0, formattedSize: '0 KB', hasStaleData: false, appsList: [] };
    }
    const apps: PersistentAppRecord[] = JSON.parse(raw);
    const sizeBytes = new Blob([raw]).size;
    const formattedSize = (sizeBytes / 1024).toFixed(1) + ' KB';
    const hasStaleData = apps.some((a) => !a.slug || !a.name);
    return {
      appCount: apps.length,
      sizeBytes,
      formattedSize,
      hasStaleData,
      appsList: apps,
    };
  } catch {
    return { appCount: 0, sizeBytes: 0, formattedSize: '0 KB', hasStaleData: false, appsList: [] };
  }
}

export function clearLocalStorageAppCache(): { clearedCount: number; clearedBytes: number } {
  try {
    const stats = getLocalStorageCacheStats();
    localStorage.removeItem(LOCAL_STORAGE_KEY);
    localStorage.removeItem('brother_store_custom_apps');
    
    // Broadcast cache-cleared event to all active views (Catalog, Discover, etc.)
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('brother-store:cache-cleared'));
      window.dispatchEvent(new CustomEvent('brother-store:refresh-apps'));
    }
    return { clearedCount: stats.appCount, clearedBytes: stats.sizeBytes };
  } catch (err) {
    console.warn('Clear local cache error:', err);
    return { clearedCount: 0, clearedBytes: 0 };
  }
}

export async function forceRefreshAppCache(): Promise<{
  refreshedCount: number;
  cloudCount: number;
  serverCount: number;
}> {
  try {
    // 1. Fetch fresh cloud apps from Firestore
    const cloudApps = await fetchCloudPublishedApps().catch(() => []);

    // 2. Fetch fresh apps from API
    let serverCount = 0;
    try {
      const res = await fetch('/api/apps?limit=100');
      if (res.ok) {
        const data = await res.json();
        serverCount = (data.items || []).length;
      }
    } catch {}

    // 3. Clear stale local cache
    localStorage.removeItem(LOCAL_STORAGE_KEY);

    // 4. Rebuild clean local state with authoritative cloud apps
    if (cloudApps.length > 0) {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(cloudApps));
    }

    // 5. Broadcast refresh event to update all storefront and catalog views immediately
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('brother-store:cache-refreshed', { detail: { count: cloudApps.length } }));
      window.dispatchEvent(new CustomEvent('brother-store:refresh-apps'));
    }

    return {
      refreshedCount: cloudApps.length + serverCount,
      cloudCount: cloudApps.length,
      serverCount,
    };
  } catch (err) {
    console.warn('Force refresh error:', err);
    return { refreshedCount: 0, cloudCount: 0, serverCount: 0 };
  }
}
