// Safe image URL normalization & fallback helpers for Brother Store RK.
// Ensures dev-only paths (/src/assets/images/...) resolve to production-safe
// /images/catalog/... assets, rejects temporary blob: URLs, and maps
// bannerUrl/bannerKey/iconUrl/iconKey consistently across PostgreSQL & Firestore.

const CATALOG_IMAGE_FILES = new Set([
  'app_aether_chronicles_banner_1791544242943.jpg',
  'app_pulse_synth_studio_1791544257929.jpg',
  'app_vector_cad_mobile_1791544271836.jpg',
  'speedx_hero_showcase_1791544227504.jpg',
]);

export const DEFAULT_CATALOG_BANNER =
  '/images/catalog/speedx_hero_showcase_1791544227504.jpg';

export function isTemporaryBlobUrl(url?: string | null): boolean {
  if (typeof url !== 'string') return false;
  return url.trim().toLowerCase().startsWith('blob:');
}

export function isLocalFilesystemPath(url?: string | null): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  // Windows drive path (C:\..., D:/...) or file:// URL
  if (/^[a-zA-Z]:[\\/]/.test(trimmed)) return true;
  if (trimmed.toLowerCase().startsWith('file://')) return true;
  return false;
}

export function normalizeAppImageUrl(raw?: string | null): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  // Reject temporary browser blob URLs and local disk paths that break after deploy
  if (isTemporaryBlobUrl(trimmed) || isLocalFilesystemPath(trimmed)) {
    return null;
  }

  // Convert dev-only Vite source paths to public production catalog paths
  if (trimmed.startsWith('/src/assets/images/')) {
    const filename = trimmed.slice('/src/assets/images/'.length);
    if (CATALOG_IMAGE_FILES.has(filename)) {
      return `/images/catalog/${filename}`;
    }
    return `/images/catalog/${filename}`;
  }

  // Convert bare relative src/assets/images/ paths too
  if (trimmed.startsWith('src/assets/images/')) {
    const filename = trimmed.slice('src/assets/images/'.length);
    return `/images/catalog/${filename}`;
  }

  // Accept valid HTTP(S), data:image/*, and rooted app paths (/api/media/..., /images/..., /uploads/..., /assets/...)
  if (
    trimmed.startsWith('https://') ||
    trimmed.startsWith('http://') ||
    trimmed.startsWith('/api/media/') ||
    trimmed.startsWith('/images/') ||
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/assets/') ||
    trimmed.startsWith('/')
  ) {
    return trimmed;
  }

  if (trimmed.startsWith('data:image/')) {
    return trimmed;
  }

  // Handle bare domain/path or reject malformed strings
  if (trimmed.includes(' ') && !trimmed.startsWith('http')) {
    return null;
  }

  return trimmed;
}

export function resolveAppBannerUrl(app?: {
  bannerUrl?: string | null;
  bannerKey?: string | null;
  iconUrl?: string | null;
  iconKey?: string | null;
} | null): string | null {
  if (!app) return null;
  return (
    normalizeAppImageUrl(app.bannerUrl) ||
    normalizeAppImageUrl(app.bannerKey) ||
    normalizeAppImageUrl(app.iconUrl) ||
    normalizeAppImageUrl(app.iconKey) ||
    null
  );
}

export function resolveAppIconUrl(app?: {
  iconUrl?: string | null;
  iconKey?: string | null;
  bannerUrl?: string | null;
  bannerKey?: string | null;
} | null): string | null {
  if (!app) return null;
  return (
    normalizeAppImageUrl(app.iconUrl) ||
    normalizeAppImageUrl(app.iconKey) ||
    normalizeAppImageUrl(app.bannerUrl) ||
    normalizeAppImageUrl(app.bannerKey) ||
    null
  );
}

export function getAppInitials(name?: string | null): string {
  if (!name || !name.trim()) return 'BS';
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase();
  }
  return words[0].slice(0, 2).toUpperCase();
}
