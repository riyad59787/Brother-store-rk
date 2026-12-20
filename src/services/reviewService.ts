import {
  collection,
  addDoc,
  getDocs,
  query,
  where,
  orderBy,
  limit,
  startAfter,
  DocumentSnapshot,
} from 'firebase/firestore';
import { db } from '../lib/firebase.ts';
import { toSafeRatingNumber } from '../utils/rating.ts';

export interface AppReviewItem {
  id?: string;
  appSlug: string;
  rating: number; // 1 to 5
  userName: string;
  userEmail?: string;
  comment: string;
  userId?: string;
  adminReply?: string;
  adminRepliedAt?: string;
  createdAt: string;
}

export interface AppRatingSummary {
  reviews: AppReviewItem[];
  averageRating: number;
  totalRatings: number;
  distribution: {
    5: number;
    4: number;
    3: number;
    2: number;
    1: number;
  };
  lastCursor?: DocumentSnapshot | null;
  hasMore?: boolean;
}

const LOCAL_REVIEWS_PREFIX = 'brother_store_reviews_';
const REVIEWS_PAGE_SIZE = 12;

function getLocalReviews(appSlug: string): AppReviewItem[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`${LOCAL_REVIEWS_PREFIX}${appSlug}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveLocalReviews(appSlug: string, reviews: AppReviewItem[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(`${LOCAL_REVIEWS_PREFIX}${appSlug}`, JSON.stringify(reviews));
  } catch {
    // ignore
  }
}

export async function fetchAppReviews(
  appSlug: string,
  initialBaseRating = 4.8,
  initialBaseCount = 120,
  pageSize = REVIEWS_PAGE_SIZE
): Promise<AppRatingSummary> {
  const localList = getLocalReviews(appSlug);
  let remoteList: AppReviewItem[] = [];
  let lastCursor: DocumentSnapshot | null = null;
  let hasMore = false;

  // 1. Fetch from server catalog repository API
  try {
    const apiRes = await fetch(`/api/apps/${encodeURIComponent(appSlug)}/reviews`);
    if (apiRes.ok) {
      const apiData = await apiRes.json();
      if (Array.isArray(apiData.reviews)) {
        remoteList.push(...apiData.reviews);
      }
    }
  } catch {
    // transient offline fallback
  }

  // 2. Bounded paginated query from Cloud Firestore (matches composite index & security rules)
  try {
    const colRef = collection(db, 'apps', appSlug, 'reviews');
    const q = query(
      colRef,
      where('appSlug', '==', appSlug),
      orderBy('createdAt', 'desc'),
      limit(Math.min(25, Math.max(1, pageSize)))
    );
    const snap = await getDocs(q);
    snap.forEach((d) => {
      remoteList.push({ id: d.id, ...(d.data() as Omit<AppReviewItem, 'id'>) });
    });
    if (snap.docs.length > 0) {
      lastCursor = snap.docs[snap.docs.length - 1];
      hasMore = snap.docs.length === Math.min(25, Math.max(1, pageSize));
    }
  } catch {
    // ignore
  }

  const map = new Map<string, AppReviewItem>();
  remoteList.forEach((r) => map.set(r.id || `${r.userName}-${r.createdAt}`, r));
  localList.forEach((r) => {
    const key = r.id || `${r.userName}-${r.createdAt}`;
    if (!map.has(key)) map.set(key, r);
  });

  const mergedReviews = Array.from(map.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );

  saveLocalReviews(appSlug, mergedReviews);

  const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let totalScore = 0;

  const safeBaseRating = toSafeRatingNumber(initialBaseRating) ?? 0;
  const safeBaseCount = Number.isFinite(Number(initialBaseCount)) ? Number(initialBaseCount) : 0;

  mergedReviews.forEach((r) => {
    const safeR = toSafeRatingNumber(r.rating) ?? 5;
    const star = Math.max(1, Math.min(5, Math.round(safeR))) as 1 | 2 | 3 | 4 | 5;
    dist[star] = (dist[star] || 0) + 1;
    totalScore += safeR;
  });

  const totalUserCount = mergedReviews.length;
  let finalAverage = safeBaseRating;
  const finalTotalCount = safeBaseCount + totalUserCount;

  if (totalUserCount > 0) {
    finalAverage = Number(
      ((safeBaseRating * 10 + totalScore) / (10 + totalUserCount)).toFixed(1)
    );
  }

  return {
    reviews: mergedReviews,
    averageRating: finalAverage,
    totalRatings: finalTotalCount,
    distribution: dist,
    lastCursor,
    hasMore,
  };
}

export async function fetchMoreAppReviews(
  appSlug: string,
  cursor: DocumentSnapshot,
  pageSize = REVIEWS_PAGE_SIZE
): Promise<{ reviews: AppReviewItem[]; lastCursor: DocumentSnapshot | null; hasMore: boolean }> {
  try {
    const colRef = collection(db, 'apps', appSlug, 'reviews');
    const q = query(
      colRef,
      where('appSlug', '==', appSlug),
      orderBy('createdAt', 'desc'),
      startAfter(cursor),
      limit(Math.min(25, Math.max(1, pageSize)))
    );
    const snap = await getDocs(q);
    const items: AppReviewItem[] = [];
    snap.forEach((d) => {
      items.push({ id: d.id, ...(d.data() as Omit<AppReviewItem, 'id'>) });
    });
    return {
      reviews: items,
      lastCursor: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      hasMore: snap.docs.length === Math.min(25, Math.max(1, pageSize)),
    };
  } catch {
    return { reviews: [], lastCursor: null, hasMore: false };
  }
}

export async function submitReview(
  appSlug: string,
  review: {
    rating: number;
    userName: string;
    userEmail?: string;
    comment: string;
    userId?: string;
  }
): Promise<AppReviewItem> {
  const createdAt = new Date().toISOString();
  const newReview: AppReviewItem = {
    appSlug: String(appSlug).slice(0, 128),
    rating: Math.max(1, Math.min(5, Math.round(review.rating))),
    userName: (review.userName.trim() || 'Brother Store User').slice(0, 80),
    userEmail: review.userEmail?.trim(),
    comment: review.comment.trim().slice(0, 1200),
    userId: review.userId,
    createdAt,
  };

  // 1. Save locally immediately
  const localList = getLocalReviews(appSlug);
  saveLocalReviews(appSlug, [newReview, ...localList]);

  // 2. Submit to backend API so Admin Dashboard sees it directly
  try {
    const res = await fetch(`/api/apps/${encodeURIComponent(appSlug)}/reviews`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newReview),
    });
    if (res.ok) {
      const data = await res.json();
      if (data.review?.id) {
        newReview.id = data.review.id;
      }
    }
  } catch (err) {
    console.warn('Backend API review submission error:', err);
  }

  // 3. Persist PII-free public document to Firestore only when authenticated UID is present
  if (review.userId) {
    try {
      const colRef = collection(db, 'apps', appSlug, 'reviews');
      const firestorePayload = {
        appSlug: newReview.appSlug,
        rating: newReview.rating,
        userName: newReview.userName,
        comment: newReview.comment,
        userId: String(review.userId).slice(0, 128),
        createdAt,
      };
      const docRef = await addDoc(colRef, firestorePayload);
      newReview.id = newReview.id || docRef.id;
    } catch (err) {
      console.warn('Firestore review creation fallback:', err);
    }
  }

  return newReview;
}
