/**
 * Safe rating conversion and formatting utilities for Brother Store RK.
 *
 * Handles inconsistent rating shapes from Firestore, PostgreSQL, or legacy JSON:
 * - valid numbers (e.g. 4.5, 5)
 * - valid numeric strings (e.g. "4.5", " 4.88 ")
 * - object-shaped records (e.g. { value: 4.5 }, { rating: "4.8" }, { average: 4.7 }, { avg: 4.6 }, { averageRating: 4.9 }, { score: 4.4 })
 * - null, undefined, NaN, Infinity, empty strings, booleans, invalid objects -> null / fallback
 */

const RATING_OBJECT_KEYS = [
  'value',
  'rating',
  'average',
  'avg',
  'averageRating',
  'score',
] as const;

export function toSafeRatingNumber(value: unknown, depth = 0): number | null {
  if (depth > 3 || value === null || value === undefined || typeof value === 'boolean') {
    return null;
  }

  if (typeof value === 'number') {
    return Number.isFinite(value) && value >= 0 && value <= 5 ? value : null;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return null;
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) && parsed >= 0 && parsed <= 5 ? parsed : null;
  }

  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    for (const key of RATING_OBJECT_KEYS) {
      if (Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined && obj[key] !== null) {
        const extracted = toSafeRatingNumber(obj[key], depth + 1);
        if (extracted !== null) return extracted;
      }
    }
  }

  return null;
}

export function formatSafeRating(
  value: unknown,
  decimals = 1,
  fallback = 'N/A'
): string {
  const num = toSafeRatingNumber(value);
  if (num === null) return fallback;
  return num.toFixed(decimals);
}

export function hasPositiveRating(value: unknown): boolean {
  const num = toSafeRatingNumber(value);
  return num !== null && num > 0;
}
