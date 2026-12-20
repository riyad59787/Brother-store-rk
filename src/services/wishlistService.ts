import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../lib/firebase.ts';

export interface WishlistItem {
  appId: number;
  appSlug: string;
  name: string;
  nameBn?: string | null;
  packageName: string;
  iconUrl: string;
  appType: string;
  shortDescription?: string | null;
  versionName?: string;
  packageFormat?: string;
  addedAt: string;
  userId?: string;
}

const LOCAL_STORAGE_KEY = 'brother_store_wishlist_v1';
const WISHLIST_READ_LIMIT = 50;

function sanitizeWishlistPayload(item: WishlistItem, userId: string) {
  const payload: Record<string, any> = {
    appSlug: String(item.appSlug || '').slice(0, 128),
    name: String(item.name || '').slice(0, 160),
    userId: String(userId).slice(0, 128),
    addedAt: String(item.addedAt || new Date().toISOString()).slice(0, 40),
  };
  if (typeof item.appId === 'number' && Number.isFinite(item.appId)) payload.appId = item.appId;
  if (item.nameBn !== undefined) payload.nameBn = item.nameBn ? String(item.nameBn).slice(0, 160) : null;
  if (item.packageName) payload.packageName = String(item.packageName).slice(0, 160);
  if (item.iconUrl) payload.iconUrl = String(item.iconUrl).slice(0, 500);
  if (item.appType === 'app' || item.appType === 'game') payload.appType = item.appType;
  if (item.shortDescription !== undefined) {
    payload.shortDescription = item.shortDescription ? String(item.shortDescription).slice(0, 400) : null;
  }
  if (item.versionName) payload.versionName = String(item.versionName).slice(0, 40);
  if (item.packageFormat) payload.packageFormat = String(item.packageFormat).slice(0, 32);
  return payload;
}

function getLocalWishlist(): WishlistItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!raw) return [];
    return JSON.parse(raw);
  } catch (e) {
    console.error('Failed to parse local wishlist:', e);
    return [];
  }
}

function saveLocalWishlist(items: WishlistItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(items));
  } catch (e) {
    console.error('Failed to save local wishlist:', e);
  }
}

/**
 * Fetch wishlist: bounded query (limit 50) filtered by owner UID to match security rules & save reads.
 */
export async function getWishlist(userId?: string | null): Promise<WishlistItem[]> {
  if (userId) {
    try {
      const colRef = collection(db, 'users', userId, 'wishlist');
      const q = query(
        colRef,
        where('userId', '==', userId),
        orderBy('addedAt', 'desc'),
        limit(WISHLIST_READ_LIMIT)
      );
      const snap = await getDocs(q);
      const items: WishlistItem[] = [];
      snap.forEach((d) => {
        const data = d.data() as WishlistItem;
        items.push({ ...data, appSlug: data.appSlug || d.id });
      });
      if (items.length > 0) {
        saveLocalWishlist(items);
      }
      return items;
    } catch (err) {
      console.warn('Firestore wishlist fetch fallback to localStorage:', err);
      return getLocalWishlist();
    }
  }
  return getLocalWishlist();
}

/**
 * Add an app to the wishlist: persists sanitized record to Firestore if authenticated, else localStorage.
 */
export async function addToWishlist(
  item: WishlistItem,
  userId?: string | null
): Promise<WishlistItem[]> {
  const current = getLocalWishlist();
  const exists = current.some((x) => x.appSlug === item.appSlug);
  const updated = exists
    ? current.map((x) => (x.appSlug === item.appSlug ? item : x))
    : [item, ...current];

  saveLocalWishlist(updated);

  if (userId) {
    try {
      const docRef = doc(db, 'users', userId, 'wishlist', item.appSlug);
      await setDoc(docRef, sanitizeWishlistPayload(item, userId));
    } catch (err) {
      console.warn('Failed to sync added wishlist item to Firestore:', err);
    }
  }

  return updated;
}

/**
 * Remove an app from the wishlist.
 */
export async function removeFromWishlist(
  appSlug: string,
  userId?: string | null
): Promise<WishlistItem[]> {
  const current = getLocalWishlist();
  const updated = current.filter((x) => x.appSlug !== appSlug);
  saveLocalWishlist(updated);

  if (userId) {
    try {
      const docRef = doc(db, 'users', userId, 'wishlist', appSlug);
      await deleteDoc(docRef);
    } catch (err) {
      console.warn('Failed to delete wishlist item from Firestore:', err);
    }
  }

  return updated;
}

/**
 * Sync missing local wishlist items to Firestore using a single atomic writeBatch.
 */
export async function syncLocalWishlistToFirestore(userId: string): Promise<WishlistItem[]> {
  const localItems = getLocalWishlist();
  try {
    const firestoreItems = await getWishlist(userId);
    const map = new Map<string, WishlistItem>();

    firestoreItems.forEach((item) => map.set(item.appSlug, item));
    const missingLocal: WishlistItem[] = [];

    localItems.forEach((item) => {
      if (!map.has(item.appSlug)) {
        const owned = { ...item, userId };
        map.set(item.appSlug, owned);
        missingLocal.push(owned);
      }
    });

    const merged = Array.from(map.values()).slice(0, WISHLIST_READ_LIMIT);

    // Only write items missing remotely, using batched atomic commit
    if (missingLocal.length > 0) {
      const batch = writeBatch(db);
      missingLocal.slice(0, 450).forEach((item) => {
        const docRef = doc(db, 'users', userId, 'wishlist', item.appSlug);
        batch.set(docRef, sanitizeWishlistPayload(item, userId), { merge: true });
      });
      await batch.commit();
    }

    saveLocalWishlist(merged);
    return merged;
  } catch (err) {
    console.warn('Failed syncing wishlist to Firestore:', err);
    return localItems;
  }
}
