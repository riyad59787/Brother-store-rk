import {
  collection,
  doc,
  getDocs,
  setDoc,
  deleteDoc,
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
 * Fetch wishlist: reads from Firestore if userId is provided, else from localStorage.
 */
export async function getWishlist(userId?: string | null): Promise<WishlistItem[]> {
  if (userId) {
    try {
      const colRef = collection(db, 'users', userId, 'wishlist');
      const snap = await getDocs(colRef);
      const items: WishlistItem[] = [];
      snap.forEach((d) => {
        const data = d.data() as WishlistItem;
        items.push({ ...data, appSlug: data.appSlug || d.id });
      });
      // Also cache to localStorage for offline access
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
 * Add an app to the wishlist: persists to Firestore if authenticated, else localStorage.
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
      await setDoc(docRef, {
        ...item,
        userId,
        addedAt: item.addedAt || new Date().toISOString(),
      });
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
 * Sync all local wishlist items to Firestore upon user authentication.
 */
export async function syncLocalWishlistToFirestore(userId: string): Promise<WishlistItem[]> {
  const localItems = getLocalWishlist();
  try {
    const firestoreItems = await getWishlist(userId);
    const map = new Map<string, WishlistItem>();

    firestoreItems.forEach((item) => map.set(item.appSlug, item));
    localItems.forEach((item) => {
      if (!map.has(item.appSlug)) {
        map.set(item.appSlug, { ...item, userId });
      }
    });

    const merged = Array.from(map.values());

    // Write any missing local items to Firestore
    await Promise.all(
      localItems.map(async (item) => {
        const docRef = doc(db, 'users', userId, 'wishlist', item.appSlug);
        await setDoc(
          docRef,
          {
            ...item,
            userId,
            addedAt: item.addedAt || new Date().toISOString(),
          },
          { merge: true }
        );
      })
    );

    saveLocalWishlist(merged);
    return merged;
  } catch (err) {
    console.warn('Failed syncing wishlist to Firestore:', err);
    return localItems;
  }
}
