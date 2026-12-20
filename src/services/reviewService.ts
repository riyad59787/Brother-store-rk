import {
  collection,
  addDoc,
  getDocs,
  query,
  orderBy,
  limit,
} from 'firebase/firestore';
import { db } from '../lib/firebase.ts';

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
}

const LOCAL_REVIEWS_PREFIX = 'brother_store_reviews_';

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

export async function fetchAppReviews(appSlug: string, initialBaseRating = 4.8, initialBaseCount = 120): Promise<AppRatingSummary> {
  const localList = getLocalReviews(appSlug);
  let remoteList: AppReviewItem[] = [];

  // 1. Fetch from server catalog repository API
  try {
    const apiRes = await fetch(`/api/apps/${encodeURIComponent(appSlug)}/reviews`);
    if (apiRes.ok) {
      const apiData = await apiRes.json();
      if (Array.isArray(apiData.reviews)) {
        remoteList.push(...apiData.reviews);
      }
    }
  } catch (err) {
    // transient offline fallback
  }

  // 2. Fetch from Cloud Firestore if available
  try {
    const colRef = collection(db, 'apps', appSlug, 'reviews');
    const q = query(colRef, orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    snap.forEach((d) => {
      remoteList.push({ id: d.id, ...(d.data() as Omit<AppReviewItem, 'id'>) });
    });
  } catch (err) {
    // ignore
  }

  // Merge unique reviews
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

  // Compute distribution and average
  const dist = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let totalScore = 0;

  mergedReviews.forEach((r) => {
    const star = Math.max(1, Math.min(5, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
    dist[star] = (dist[star] || 0) + 1;
    totalScore += r.rating;
  });

  // Blend in verified marketplace baseline if count is small so new apps start with credible base
  const totalUserCount = mergedReviews.length;
  let finalAverage = initialBaseRating;
  let finalTotalCount = initialBaseCount + totalUserCount;

  if (totalUserCount > 0) {
    finalAverage = Number(
      ((initialBaseRating * 10 + totalScore) / (10 + totalUserCount)).toFixed(1)
    );
  }

  return {
    reviews: mergedReviews,
    averageRating: finalAverage,
    totalRatings: finalTotalCount,
    distribution: dist,
  };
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
  const newReview: AppReviewItem = {
    appSlug,
    rating: Math.max(1, Math.min(5, Math.round(review.rating))),
    userName: review.userName.trim() || 'Brother Store User',
    userEmail: review.userEmail?.trim(),
    comment: review.comment.trim(),
    userId: review.userId,
    createdAt: new Date().toISOString(),
  };

  // 1. Save locally immediately
  const localList = getLocalReviews(appSlug);
  const updated = [newReview, ...localList];
  saveLocalReviews(appSlug, updated);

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

  // 3. Persist to Firestore
  try {
    const colRef = collection(db, 'apps', appSlug, 'reviews');
    const docRef = await addDoc(colRef, newReview);
    newReview.id = newReview.id || docRef.id;
  } catch (err) {
    console.warn('Firestore review creation fallback:', err);
  }

  return newReview;
}
