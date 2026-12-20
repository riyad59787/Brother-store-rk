import { doc, setDoc, getDocs, collection, deleteDoc } from 'firebase/firestore';
import { db } from '../lib/firebase.ts';

const LOCAL_STORAGE_KEY = 'brother_store_custom_apps_v2';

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

export async function persistAppToCloudAndLocal(app: PersistentAppRecord): Promise<void> {
  // 1. Always save immediately to LocalStorage so it never vanishes from the user's browser
  saveAppToLocalBackup(app);

  // 2. Also save to Firestore published_apps collection for cross-device persistence
  try {
    const docId = app.slug || String(app.id) || `app-${Date.now()}`;
    await setDoc(
      doc(db, 'published_apps', docId),
      {
        ...app,
        status: app.status || 'published',
        syncedAt: new Date().toISOString(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore cloud backup note (offline or permission fallback):', err);
  }
}

export async function fetchCloudPublishedApps(): Promise<PersistentAppRecord[]> {
  try {
    const snap = await getDocs(collection(db, 'published_apps'));
    const cloudApps: PersistentAppRecord[] = [];
    snap.forEach((d) => {
      cloudApps.push(d.data() as PersistentAppRecord);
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
