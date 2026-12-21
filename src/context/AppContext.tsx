import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase.ts';
import {
  SupportedLanguage,
  translate,
  localizeField,
} from '../i18n/translations.ts';
import {
  WishlistItem,
  getWishlist,
  addToWishlist as addToWishlistService,
  removeFromWishlist as removeFromWishlistService,
  syncLocalWishlistToFirestore,
} from '../services/wishlistService.ts';

export type ColorPaletteId =
  | 'neon_universe'
  | 'multicolor'
  | 'emerald'
  | 'violet'
  | 'cyan'
  | 'amber'
  | 'rose'
  | 'dark'
  | 'light'
  | 'bw';

export type PerformancePreset = 'ultra' | 'balanced' | 'lite';
export type BackgroundThemeStyle = 'digital_universe' | 'aurora_grid' | 'minimal_slate';
export type CardVisualStyle = 'glass_3d' | 'neon_border' | 'clean_solid';
export type AnimationIntensityLevel = 'full' | 'subtle' | 'minimal';

export interface CustomizationConfig {
  backgroundTheme: BackgroundThemeStyle;
  cardStyle: CardVisualStyle;
  animationIntensity: AnimationIntensityLevel;
  visualEffects: boolean;
}

export function getSystemThemePreference(): 'dark' | 'light' {
  if (typeof window !== 'undefined' && window.matchMedia) {
    return window.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }
  return 'dark';
}

export interface ColorPaletteOption {
  id: ColorPaletteId;
  label: string;
  swatchClass: string;
}

export const COLOR_PALETTES: ColorPaletteOption[] = [
  {
    id: 'neon_universe',
    label: 'Neon Universe',
    swatchClass: 'bg-gradient-to-tr from-[#0A0F1F] via-purple-500 to-cyan-400 border border-violet-400/60',
  },
  {
    id: 'multicolor',
    label: 'Prism Multi',
    swatchClass: 'bg-gradient-to-tr from-emerald-400 via-cyan-400 to-violet-500',
  },
  {
    id: 'violet',
    label: 'Neon Purple',
    swatchClass: 'bg-gradient-to-tr from-purple-600 to-fuchsia-400',
  },
  {
    id: 'cyan',
    label: 'Electric Blue',
    swatchClass: 'bg-gradient-to-tr from-blue-600 to-cyan-400',
  },
  {
    id: 'emerald',
    label: 'Emerald',
    swatchClass: 'bg-emerald-500',
  },
  {
    id: 'amber',
    label: 'Solar Gold',
    swatchClass: 'bg-amber-500',
  },
  {
    id: 'rose',
    label: 'Cyber Rose',
    swatchClass: 'bg-rose-500',
  },
  {
    id: 'bw',
    label: 'Monochrome',
    swatchClass: 'bg-gradient-to-tr from-black via-slate-400 to-white border border-slate-400',
  },
];

export interface AdminProfile {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  role: string;
  isActive: boolean;
}

export interface PublicUserProfile {
  id: number;
  email: string;
  displayName: string;
  gender?: 'male' | 'female' | 'other';
  avatarUrl?: string;
  twoFactorEnabled?: boolean;
  twoFactorSecret?: string;
  isPremium?: boolean;
  premiumPlan?: string;
  premiumExpiresAt?: string;
  createdAt: string;
  lastLoginAt?: string;
}

export interface UserDownloadHistoryItem {
  id: number;
  userId: number;
  userEmail: string;
  appId: number;
  appSlug: string;
  appName: string;
  packageName: string;
  iconUrl: string;
  releaseId: number;
  versionName: string;
  fileSize: number;
  packageFormat: string;
  downloadedAt: string;
}

export interface RotationAdItem {
  id: string;
  title: string;
  subtitle: string;
  ctaText: string;
  targetUrl: string;
  imageUrl?: string;
  placement: 'top' | 'download' | 'both';
  providerLabel: string;
  enabled: boolean;
  order: number;
}

export interface MonetagAdSettings {
  enabled: boolean;
  antiAdBlockEnabled: boolean;
  providerName: string;
  adsterraId?: string;
  adsterraPlacementId?: string;
  adsterraDirectLink?: string;
  monetagZoneId: string;
  monetagDirectLink: string;
  monetagInPagePushZoneId: string;
  customHeadScript: string;
  googleAdSenseClientId?: string;
  googleAdSenseSlotMarketplace?: string;
  googleAdSenseSlotDetail?: string;
  startIoAppId?: string;
  startIoVideoAdZoneId?: string;
  startIoEnabled?: boolean;
  requiredAdsPerDownload: number;
  adCountdownSeconds: number;
  popupEnabled: boolean;
  popupIntervalSeconds: number;
  bannerAdTitle: string;
  bannerAdSubtitle: string;
  bannerAdCtaText: string;
  topAdsEnabled?: boolean;
  topAdsLimit?: number;
  downloadAdsEnabled?: boolean;
  downloadAdsIntervalSeconds?: number;
  rotationAds?: RotationAdItem[];
  updatedAt: string;
}

interface AppContextValue {
  lang: SupportedLanguage;
  setLang: (lang: SupportedLanguage) => void;
  t: (key: string) => string;
  loc: (item: any, field: string) => string;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  colorPalette: ColorPaletteId;
  setColorPalette: (palette: ColorPaletteId) => void;
  gamingFxEnabled: boolean;
  setGamingFxEnabled: (enabled: boolean) => void;
  triggerGamingFlyby: () => void;
  flybyTriggerCount: number;
  currentPath: string;
  searchParams: URLSearchParams;
  navigate: (to: string) => void;
  user: User | null;
  adminProfile: AdminProfile | null;
  authLoading: boolean;
  authError: string | null;
  signInAdmin: () => Promise<void>;
  signInAdminWithCredentials: (
    email: string,
    password: string
  ) => Promise<boolean>;
  signOutAdmin: () => Promise<void>;
  adminFetch: (url: string, options?: RequestInit) => Promise<Response>;

  // Public User Account & Download History
  publicUser: PublicUserProfile | null;
  isPremiumActive: boolean;
  shouldShowAds: boolean;
  userToken: string | null;
  userDownloads: UserDownloadHistoryItem[];
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  registerUser: (
    displayName: string,
    email: string,
    password: string,
    gender?: 'male' | 'female'
  ) => Promise<{ ok: boolean; error?: string }>;
  loginUser: (
    email: string,
    password: string
  ) => Promise<{ ok: boolean; error?: string }>;
  loginUserWithGoogle: () => Promise<{ ok: boolean; error?: string }>;
  logoutUser: () => void;
  updateUserProfile: (updates: {
    displayName?: string;
    gender?: 'male' | 'female' | 'other';
    avatarUrl?: string;
    twoFactorEnabled?: boolean;
    twoFactorSecret?: string;
  }) => Promise<{ ok: boolean; error?: string; user?: PublicUserProfile }>;
  activateVipPremium: (
    plan: '7d' | '30d' | '365d'
  ) => Promise<{ ok: boolean; error?: string }>;
  premiumModalOpen: boolean;
  setPremiumModalOpen: (open: boolean) => void;
  supportModalOpen: boolean;
  setSupportModalOpen: (open: boolean) => void;
  refreshUserDownloads: () => Promise<void>;
  clearUserDownloads: () => Promise<void>;

  // Ad Settings & Anti-AdBlocker
  adSettings: MonetagAdSettings;
  refreshAdSettings: () => Promise<void>;
  simulateAdBlock: boolean;
  setSimulateAdBlock: (sim: boolean) => void;
  // Wishlist (Dual persistence: Firestore if authenticated, localStorage if not)
  wishlist: WishlistItem[];
  addToWishlist: (item: WishlistItem) => Promise<void>;
  removeFromWishlist: (appSlug: string) => Promise<void>;
  isInWishlist: (appSlug: string) => boolean;
  wishlistCount: number;

  // App Launch Transition & Adaptive 3-Tier Performance Engine + Customization
  launchingApp: { slug: string; name?: string; iconUrl?: string } | null;
  navigateToApp: (
    slug: string,
    meta?: { name?: string; iconUrl?: string }
  ) => void;
  cancelAppLaunch: () => void;
  performanceMode: 'turbo' | 'lite';
  setPerformanceMode: (mode: 'turbo' | 'lite') => void;
  perfPreset: PerformancePreset;
  setPerfPreset: (preset: PerformancePreset) => void;
  perfAutoAdjusted: boolean;
  customization: CustomizationConfig;
  updateCustomization: (patch: Partial<CustomizationConfig>) => void;
  customizerOpen: boolean;
  setCustomizerOpen: (open: boolean) => void;

  updatePageSeo: (meta: {
    title: string;
    description: string;
    canonicalPath?: string;
    jsonLd?: Record<string, any>;
    noindex?: boolean;
  }) => void;
}

const DEFAULT_CLIENT_AD_SETTINGS: MonetagAdSettings = {
  enabled: true,
  antiAdBlockEnabled: true,
  providerName: 'Brother Store Ad Network',
  adsterraId: '286064493b1ba918ed27b1bc2ece903f',
  adsterraPlacementId: '41b1acc5fbb4a03ab06055d66e6d26b5',
  adsterraDirectLink: 'https://ardance.org/4/f50429df5b3ae359492920281521fbf8',
  monetagZoneId: '12087963',
  monetagDirectLink: 'https://ardance.org/4/f50429df5b3ae359492920281521fbf8',
  monetagInPagePushZoneId: '12076759',
  customHeadScript: '',
  googleAdSenseClientId: 'ca-pub-0000000000000000',
  googleAdSenseSlotMarketplace: '1234567890',
  googleAdSenseSlotDetail: '9876543210',
  startIoAppId: '209591447',
  startIoVideoAdZoneId: 'video_interstitial_download',
  startIoEnabled: true,
  requiredAdsPerDownload: 2,
  adCountdownSeconds: 20,
  popupEnabled: true,
  popupIntervalSeconds: 45,
  bannerAdTitle: 'Brother Store Featured Partner',
  bannerAdSubtitle:
    '২০ সেকেন্ডের ২টি বিজ্ঞাপন সম্পন্ন করে সরাসরি হাই-স্পিড APK ডাউনলোড আনলক করুন।',
  bannerAdCtaText: 'Open Offer',
  topAdsEnabled: true,
  topAdsLimit: 3,
  downloadAdsEnabled: true,
  downloadAdsIntervalSeconds: 6,
  rotationAds: [
    {
      id: 'rot-top-partner-1',
      title: 'Sponsored Partner · Fast Android Utilities',
      subtitle: 'Discover verified tools curated for Brother Store RK visitors.',
      ctaText: 'Learn More',
      targetUrl: 'https://3nbf4.com/',
      placement: 'top',
      providerLabel: 'Sponsored',
      enabled: true,
      order: 1,
    },
    {
      id: 'rot-dl-partner-1',
      title: 'Support Brother Store RK',
      subtitle: 'Explore partner offers while your file downloads safely in Chrome.',
      ctaText: 'Visit Sponsor',
      targetUrl: 'https://3nbf4.com/',
      placement: 'download',
      providerLabel: 'Sponsored Ad',
      enabled: true,
      order: 1,
    },
    {
      id: 'rot-dl-partner-2',
      title: 'Partner Spotlight · Mobile Security Guide',
      subtitle: 'Learn how to verify Android APK signatures before installing.',
      ctaText: 'Read Guide',
      targetUrl: '/apk-safety',
      placement: 'download',
      providerLabel: 'Partner Info',
      enabled: true,
      order: 2,
    },
  ],
  updatedAt: new Date().toISOString(),
};

export function checkIsPremiumActive(
  user?: { isPremium?: boolean; premiumExpiresAt?: string | null } | null,
  nowMs: number = Date.now()
): boolean {
  if (!user || user.isPremium !== true) return false;
  if (!user.premiumExpiresAt || typeof user.premiumExpiresAt !== 'string') {
    return false;
  }
  const expiresMs = new Date(user.premiumExpiresAt).getTime();
  return Number.isFinite(expiresMs) && expiresMs > nowMs;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [lang, setLang] = useState<SupportedLanguage>('en');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const stored = localStorage.getItem('brother_store_theme');
      if (stored === 'dark' || stored === 'light') return stored;
    } catch {}
    return getSystemThemePreference();
  });
  const [colorPalette, setColorPalette] = useState<ColorPaletteId>(() => {
    try {
      const stored = localStorage.getItem('brother_store_palette');
      if (stored) return stored as ColorPaletteId;
    } catch {}
    return getSystemThemePreference() === 'dark' ? 'neon_universe' : 'light';
  });
  const [gamingFxEnabled, setGamingFxEnabled] = useState<boolean>(true);
  const [flybyTriggerCount, setFlybyTriggerCount] = useState<number>(0);

  // Listen for user OS/system preference changes for dark/light mode
  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const handleSystemChange = (e: MediaQueryListEvent) => {
      const detected = e.matches ? 'dark' : 'light';
      // Sync if user hasn't explicitly set a custom theme in localStorage
      if (!localStorage.getItem('brother_store_theme')) {
        setTheme(detected);
      }
      if (!localStorage.getItem('brother_store_palette')) {
        setColorPalette(detected as ColorPaletteId);
      }
    };

    mediaQuery.addEventListener('change', handleSystemChange);
    return () => mediaQuery.removeEventListener('change', handleSystemChange);
  }, []);

  const readRouteFromLocation = useCallback(() => {
    if (typeof window === 'undefined') return { path: '/', search: '' };
    const rawHash = window.location.hash || '';
    if (rawHash.startsWith('#/')) {
      const hashBody = rawHash.slice(1);
      const qIdx = hashBody.indexOf('?');
      if (qIdx >= 0) {
        return {
          path: hashBody.slice(0, qIdx) || '/',
          search: hashBody.slice(qIdx) || '',
        };
      }
      return { path: hashBody || '/', search: '' };
    }
    return {
      path: window.location.pathname || '/',
      search: window.location.search || '',
    };
  }, []);

  const [currentPath, setCurrentPath] = useState<string>(
    () => readRouteFromLocation().path
  );
  const [searchStr, setSearchStr] = useState<string>(
    () => readRouteFromLocation().search
  );

  // Admin Auth state (tokens stored in memory)
  const [user, setUser] = useState<User | null>(null);
  const [idTokenMemory, setIdTokenMemory] = useState<string | null>(null);
  const idTokenRef = useRef<string | null>(null);
  idTokenRef.current = idTokenMemory;
  const [adminProfile, setAdminProfile] = useState<AdminProfile | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authError, setAuthError] = useState<string | null>(null);

  // Public User Account & Download History state
  // Store ONLY the server-signed HMAC session token (never editable isPremium flags) so refresh always re-verifies with backend
  const [publicUser, setPublicUser] = useState<PublicUserProfile | null>(null);
  const [userToken, setUserTokenState] = useState<string | null>(() => {
    try {
      return localStorage.getItem('brother_store_user_token') || null;
    } catch {
      return null;
    }
  });
  const setUserToken = useCallback((token: string | null) => {
    setUserTokenState(token);
    try {
      if (token) {
        localStorage.setItem('brother_store_user_token', token);
      } else {
        localStorage.removeItem('brother_store_user_token');
      }
    } catch {}
  }, []);
  const [userDownloads, setUserDownloads] = useState<UserDownloadHistoryItem[]>(
    []
  );
  const [authModalOpen, setAuthModalOpen] = useState<boolean>(false);
  const [premiumModalOpen, setPremiumModalOpen] = useState<boolean>(false);
  const [supportModalOpen, setSupportModalOpen] = useState<boolean>(false);

  // Ad Settings state
  const [adSettings, setAdSettings] = useState<MonetagAdSettings>(
    DEFAULT_CLIENT_AD_SETTINGS
  );
  const [simulateAdBlock, setSimulateAdBlock] = useState<boolean>(false);

  const triggerGamingFlyby = useCallback(() => {
    setFlybyTriggerCount((c) => c + 1);
  }, []);

  const refreshAdSettings = useCallback(async () => {
    try {
      const res = await fetch('/api/ads/config');
      if (res.ok) {
        const data = await res.json();
        if (data.adSettings) {
          setAdSettings(data.adSettings);
          try {
            localStorage.setItem(
              'brother_store_ad_settings',
              JSON.stringify(data.adSettings)
            );
          } catch {}
        }
      }
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    refreshAdSettings();
  }, [refreshAdSettings]);

  useEffect(() => {
    const root = document.documentElement;
    // Apply system preference for dark/light mode as default data-palette attribute
    const effectivePalette = colorPalette || getSystemThemePreference();
    root.setAttribute('data-palette', effectivePalette);

    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
      document.body.className =
        'bg-[#05070B] text-slate-100 antialiased selection:bg-emerald-500/30 selection:text-emerald-200';
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
      document.body.className =
        'bg-white text-slate-950 antialiased selection:bg-emerald-500/20 selection:text-emerald-900';
    }
  }, [theme, colorPalette]);

  useEffect(() => {
    const syncRoute = () => {
      const next = readRouteFromLocation();
      setCurrentPath(next.path);
      setSearchStr(next.search);
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, [readRouteFromLocation]);

  const navigate = useCallback((to: string) => {
    const normalized = to.startsWith('/#/')
      ? to.slice(2)
      : to.startsWith('#/')
      ? to.slice(1)
      : to;
    const url = new URL(normalized, window.location.origin);
    window.history.pushState({}, '', `${url.pathname}${url.search}`);
    setCurrentPath(url.pathname);
    setSearchStr(url.search);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Adaptive 3-Tier Performance Engine ('ultra' | 'balanced' | 'lite')
  const [perfPreset, setPerfPresetState] = useState<PerformancePreset>(() => {
    try {
      const savedPreset = localStorage.getItem('brother_store_perf_preset');
      if (savedPreset === 'ultra' || savedPreset === 'balanced' || savedPreset === 'lite') {
        return savedPreset;
      }
      const legacySaved = localStorage.getItem('brother_store_perf_mode');
      if (legacySaved === 'lite') return 'lite';
      if (typeof window !== 'undefined' && typeof navigator !== 'undefined') {
        const ua = (navigator.userAgent || '').toLowerCase();
        const isLegacyBrowser =
          /opera mini|ucbrowser|ucweb|samsungbrowser\/[0-9]\.|android [4-7]\.|miuibrowser/.test(ua);
        const noBackdrop =
          typeof CSS === 'undefined' ||
          !CSS.supports ||
          !CSS.supports('backdrop-filter', 'blur(8px)');
        const noColorMix =
          typeof CSS === 'undefined' ||
          !CSS.supports ||
          !CSS.supports('background', 'color-mix(in srgb, #fff 50%, transparent)');
        const prefersReducedMotion =
          window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const cores = navigator.hardwareConcurrency || 4;
        const memory = (navigator as any).deviceMemory || 4;
        const saveData = Boolean((navigator as any).connection?.saveData);
        if (
          isLegacyBrowser ||
          noBackdrop ||
          noColorMix ||
          prefersReducedMotion ||
          cores <= 2 ||
          memory <= 2 ||
          saveData
        ) {
          return 'lite';
        }
        const isSmallMobile = window.innerWidth < 768;
        if (cores <= 4 || memory <= 4 || isSmallMobile) {
          return 'balanced';
        }
      }
    } catch {}
    return 'ultra';
  });
  const [perfAutoAdjusted, setPerfAutoAdjusted] = useState<boolean>(false);
  const perfManualLockedRef = useRef<boolean>((() => {
    try {
      return Boolean(
        localStorage.getItem('brother_store_perf_preset') ||
          localStorage.getItem('brother_store_perf_mode')
      );
    } catch {
      return false;
    }
  })());

  const [customization, setCustomizationState] = useState<CustomizationConfig>(() => {
    try {
      const raw = localStorage.getItem('brother_store_customization_v1');
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          backgroundTheme: parsed.backgroundTheme || 'digital_universe',
          cardStyle: parsed.cardStyle || 'glass_3d',
          animationIntensity: parsed.animationIntensity || 'full',
          visualEffects: parsed.visualEffects !== false,
        };
      }
    } catch {}
    return {
      backgroundTheme: 'digital_universe',
      cardStyle: 'glass_3d',
      animationIntensity: 'full',
      visualEffects: true,
    };
  });
  const [customizerOpen, setCustomizerOpen] = useState<boolean>(false);

  const updateCustomization = useCallback((patch: Partial<CustomizationConfig>) => {
    setCustomizationState((prev) => {
      const next = { ...prev, ...patch };
      try {
        localStorage.setItem('brother_store_customization_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const setPerfPreset = useCallback((preset: PerformancePreset) => {
    perfManualLockedRef.current = true;
    setPerfAutoAdjusted(false);
    setPerfPresetState(preset);
    try {
      localStorage.setItem('brother_store_perf_preset', preset);
      localStorage.setItem('brother_store_perf_mode', preset === 'lite' ? 'lite' : 'turbo');
    } catch {}
  }, []);

  const performanceMode: 'turbo' | 'lite' = perfPreset === 'lite' ? 'lite' : 'turbo';

  const setPerformanceMode = useCallback(
    (mode: 'turbo' | 'lite') => {
      setPerfPreset(mode === 'lite' ? 'lite' : 'ultra');
    },
    [setPerfPreset]
  );

  // Non-blocking adaptive frame-health guard: steps down automatically on sustained frame drops if user hasn't locked preset
  useEffect(() => {
    if (perfManualLockedRef.current || perfPreset === 'lite') return;
    if (typeof window === 'undefined' || typeof performance === 'undefined') return;
    let rafId = 0;
    let lastTs = performance.now();
    let slowStreak = 0;
    let frameSamples = 0;
    const monitor = (now: number) => {
      const delta = now - lastTs;
      lastTs = now;
      frameSamples += 1;
      if (frameSamples > 6 && !document.hidden) {
        if (delta > 95 && delta < 1200) {
          slowStreak += 1;
          if (slowStreak >= 5) {
            setPerfPresetState((curr) => (curr === 'ultra' ? 'balanced' : 'lite'));
            setPerfAutoAdjusted(true);
            return;
          }
        } else {
          slowStreak = Math.max(0, slowStreak - 1);
        }
      }
      if (frameSamples < 140) {
        rafId = window.requestAnimationFrame(monitor);
      }
    };
    rafId = window.requestAnimationFrame(monitor);
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, [perfPreset]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('perf-ultra', 'perf-balanced', 'perf-lite');
    root.classList.add(`perf-${perfPreset}`);
    if (perfPreset === 'lite' || customization.animationIntensity === 'minimal' || !customization.visualEffects) {
      root.classList.add('lite-mode', 'low-browser-safe');
    } else {
      root.classList.remove('lite-mode', 'low-browser-safe');
    }
    root.setAttribute('data-card-style', customization.cardStyle);
    root.setAttribute('data-bg-style', customization.backgroundTheme);
    root.setAttribute('data-anim-intensity', customization.animationIntensity);
  }, [perfPreset, customization]);

  // Animated App Launch Transition State
  const [launchingApp, setLaunchingApp] = useState<{
    slug: string;
    name?: string;
    iconUrl?: string;
  } | null>(null);

  const navigateToApp = useCallback(
    (slug: string, _meta?: { name?: string; iconUrl?: string }) => {
      setLaunchingApp(null);
      navigate(`/app/${slug}`);
    },
    [navigate]
  );

  const handleSetPremiumModalOpen = useCallback(
    (open: boolean) => {
      if (open) {
        setPremiumModalOpen(false);
        navigate('/pro-activation');
      } else {
        setPremiumModalOpen(false);
      }
    },
    [navigate]
  );

  const cancelAppLaunch = useCallback(() => {
    setLaunchingApp(null);
  }, []);

  const updatePageSeo = useCallback(
    (meta: {
      title: string;
      description: string;
      canonicalPath?: string;
      jsonLd?: Record<string, any>;
      noindex?: boolean;
    }) => {
      document.title = meta.title;

      const setMetaContent = (selector: string, content: string) => {
        const el = document.querySelector(selector);
        if (el) el.setAttribute('content', content);
      };

      setMetaContent('meta[name="description"]', meta.description);
      setMetaContent('meta[property="og:title"]', meta.title);
      setMetaContent('meta[property="og:description"]', meta.description);
      setMetaContent('meta[name="twitter:title"]', meta.title);
      setMetaContent('meta[name="twitter:description"]', meta.description);

      const canonicalEl = document.getElementById('canonical-link');
      if (canonicalEl) {
        const fullCanonical = `${window.location.origin}${
          meta.canonicalPath || window.location.pathname
        }`;
        canonicalEl.setAttribute('href', fullCanonical);
      }

      let robotsMeta = document.querySelector('meta[name="robots"]');
      if (meta.noindex) {
        if (!robotsMeta) {
          robotsMeta = document.createElement('meta');
          robotsMeta.setAttribute('name', 'robots');
          document.head.appendChild(robotsMeta);
        }
        robotsMeta.setAttribute('content', 'noindex, nofollow');
      } else if (robotsMeta) {
        robotsMeta.setAttribute('content', 'index, follow');
      }

      if (meta.jsonLd) {
        const schemaEl = document.getElementById('schema-jsonld');
        if (schemaEl) {
          schemaEl.textContent = JSON.stringify(meta.jsonLd);
        }
      }
    },
    []
  );

  // Sync Firebase Auth user and verify Admin profile + Public User profile
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (!firebaseUser) {
        setAuthLoading(false);
        return;
      }

      try {
        setAuthLoading(true);
        setAuthError(null);
        const token = await firebaseUser.getIdToken();
        setIdTokenMemory(token);

        // Also sync public user account for download history if email exists
        if (firebaseUser.email) {
          fetch('/api/users/google-sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              email: firebaseUser.email,
              displayName: firebaseUser.displayName,
            }),
          })
            .then((r) => r.json())
            .then((uData) => {
              if (uData.token && uData.user) {
                setUserToken(uData.token);
                setPublicUser(uData.user);
                setUserDownloads(uData.downloads || []);
              }
            })
            .catch(() => {});
        }

        const res = await fetch('/api/admin/me', {
          headers: {
            Authorization: `Bearer ${token}`,
            'X-SpeedX-CSRF': 'speedx-verified-client',
          },
        });

        if (res.ok) {
          const data = await res.json();
          setAdminProfile(data.admin);
        } else {
          const errData = await res.json().catch(() => ({}));
          setAuthError(
            errData.error || 'Failed to verify administrator permissions.'
          );
          setAdminProfile(null);
        }
      } catch (err: any) {
        setAuthError(err.message || 'Authentication verification failed.');
      } finally {
        setAuthLoading(false);
      }
    });

    return () => unsubscribe();
  }, []);

  const registerUser = useCallback(
    async (
      displayName: string,
      email: string,
      password: string,
      gender?: 'male' | 'female'
    ) => {
      try {
        const res = await fetch('/api/users/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            displayName,
            email,
            password,
            gender: gender || 'male',
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { ok: false, error: data.error || 'Registration failed.' };
        }
        setUserToken(data.token);
        setPublicUser(data.user);
        setUserDownloads(data.downloads || []);
        return { ok: true };
      } catch (err: any) {
        return { ok: false, error: err.message || 'Registration failed.' };
      }
    },
    []
  );

  const loginUser = useCallback(async (email: string, password: string) => {
    try {
      const res = await fetch('/api/users/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || 'Login failed.' };
      }
      setUserToken(data.token);
      setPublicUser(data.user);
      setUserDownloads(data.downloads || []);
      return { ok: true };
    } catch (err: any) {
      return { ok: false, error: err.message || 'Login failed.' };
    }
  }, []);

  const loginUserWithGoogle = useCallback(async () => {
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      if (cred.user?.email) {
        const res = await fetch('/api/users/google-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: cred.user.email,
            displayName: cred.user.displayName,
          }),
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data.token) {
          setUserToken(data.token);
          setPublicUser(data.user);
          setUserDownloads(data.downloads || []);
          return { ok: true };
        }
      }
      return { ok: false, error: 'Google sign-in could not complete.' };
    } catch (err: any) {
      return {
        ok: false,
        error: err.message || 'Google Sign-In was cancelled or failed.',
      };
    }
  }, []);

  const logoutUser = useCallback(() => {
    setUserToken(null);
    setPublicUser(null);
    setUserDownloads([]);
  }, []);

  const updateUserProfile = useCallback(
    async (updates: {
      displayName?: string;
      gender?: 'male' | 'female' | 'other';
      avatarUrl?: string;
      twoFactorEnabled?: boolean;
      twoFactorSecret?: string;
    }) => {
      if (!userToken) {
        return { ok: false, error: 'Not signed in.' };
      }
      try {
        const res = await fetch('/api/users/profile', {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${userToken}`,
          },
          body: JSON.stringify(updates),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { ok: false, error: data.error || 'Failed to update profile.' };
        }
        if (data.user) {
          setPublicUser(data.user);
        }
        return { ok: true, user: data.user };
      } catch (err: any) {
        return { ok: false, error: err.message || 'Failed to update profile.' };
      }
    },
    [userToken]
  );

  const activateVipPremium = useCallback(
    async (plan: '7d' | '30d' | '365d') => {
      if (!userToken) {
        return { ok: false, error: 'Please sign in first to subscribe to VIP Premium.' };
      }
      try {
        const res = await fetch('/api/users/premium/subscribe', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${userToken}`,
          },
          body: JSON.stringify({ plan }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          return { ok: false, error: data.error || 'Failed to activate VIP Premium.' };
        }
        setPublicUser((prev) =>
          prev
            ? {
                ...prev,
                isPremium: true,
                premiumPlan: plan,
                premiumExpiresAt: data.premiumExpiresAt,
              }
            : null
        );
        return { ok: true };
      } catch (err: any) {
        return { ok: false, error: err.message || 'Failed to activate VIP Premium.' };
      }
    },
    [userToken]
  );

  const refreshUserDownloads = useCallback(async () => {
    if (!userToken) return;
    try {
      const res = await fetch('/api/users/me', {
        headers: {
          Authorization: `Bearer ${userToken}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        if (data.user) setPublicUser(data.user);
        if (Array.isArray(data.downloads)) setUserDownloads(data.downloads);
      } else if (res.status === 401) {
        setPublicUser(null);
        setUserToken(null);
      }
    } catch {
      // ignore
    }
  }, [userToken]);

  // Re-verify server-side BIP/Premium status immediately on mount (if session token exists),
  // when returning to tab/refocusing window, or when another tab refreshes auth/VIP state
  useEffect(() => {
    if (!userToken) return;
    refreshUserDownloads();
    const handleFocus = () => {
      if (document.visibilityState === 'visible') {
        refreshUserDownloads();
      }
    };
    const handleStorage = (e: StorageEvent) => {
      if (e.key === 'brother_store_user_token') {
        if (!e.newValue) {
          setPublicUser(null);
          setUserTokenState(null);
          setUserDownloads([]);
        } else {
          setUserTokenState(e.newValue);
        }
      } else if (e.key === 'brother_store_vip_sync_ts') {
        refreshUserDownloads();
      }
    };
    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleFocus);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleFocus);
      window.removeEventListener('storage', handleStorage);
    };
  }, [userToken, refreshUserDownloads]);

  // Centralized BIP/Premium expiration clock (fires exactly once at expiration, never polls)
  const [premiumClockTick, setPremiumClockTick] = useState<number>(0);
  useEffect(() => {
    if (!publicUser?.isPremium || !publicUser?.premiumExpiresAt) return;
    const expiresMs = new Date(publicUser.premiumExpiresAt).getTime();
    if (!Number.isFinite(expiresMs)) return;
    const remaining = expiresMs - Date.now();
    if (remaining <= 0) return;
    // Cap setTimeout to max safe 32-bit int (~24.8 days)
    const delay = Math.min(remaining + 250, 2147483000);
    const timer = window.setTimeout(() => {
      setPremiumClockTick((t) => t + 1);
      refreshUserDownloads();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [publicUser?.isPremium, publicUser?.premiumExpiresAt, premiumClockTick, refreshUserDownloads]);

  const isPremiumActive = useMemo(() => {
    void premiumClockTick;
    return checkIsPremiumActive(publicUser, Date.now());
  }, [publicUser, premiumClockTick]);

  const isAdminRoutePath =
    currentPath.startsWith('/admin') ||
    currentPath.startsWith('/brother-control-portal') ||
    currentPath.startsWith('/secure-admin-portal');

  const shouldShowAds = useMemo(() => {
    if (isAdminRoutePath) return false;
    if (isPremiumActive) return false;
    return Boolean(adSettings?.enabled);
  }, [isAdminRoutePath, isPremiumActive, adSettings?.enabled]);

  const clearUserDownloads = useCallback(async () => {
    if (!userToken) return;
    try {
      const res = await fetch('/api/users/downloads', {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${userToken}`,
        },
      });
      if (res.ok) {
        setUserDownloads([]);
      }
    } catch {
      // ignore
    }
  }, [userToken]);

  const signInAdmin = useCallback(async () => {
    try {
      setAuthError(null);
      setAuthLoading(true);
      await signInWithPopup(auth, googleAuthProvider);
    } catch (err: any) {
      setAuthError(err.message || 'Google Sign-In was cancelled or failed.');
      setAuthLoading(false);
    }
  }, []);

  const signInAdminWithCredentials = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      try {
        setAuthError(null);
        setAuthLoading(true);
        const res = await fetch('/api/admin/auth/login', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-SpeedX-CSRF': 'speedx-verified-client',
          },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          setAuthError(
            data.error || 'Invalid administrator email or password.'
          );
          return false;
        }
        setIdTokenMemory(data.token);
        setAdminProfile(data.admin);
        return true;
      } catch (err: any) {
        setAuthError(err.message || 'Administrator sign-in failed.');
        return false;
      } finally {
        setAuthLoading(false);
      }
    },
    []
  );

  const signOutAdmin = useCallback(async () => {
    try {
      await signOut(auth);
    } catch {
      // ignore if signed in via server session token only
    }
    setIdTokenMemory(null);
    setAdminProfile(null);
  }, []);

  const adminFetch = useCallback(
    async (url: string, options: RequestInit = {}) => {
      let currentToken = idTokenRef.current;
      if (
        auth.currentUser &&
        (!currentToken || !currentToken.startsWith('spx_admin.'))
      ) {
        currentToken = await auth.currentUser.getIdToken();
        if (currentToken !== idTokenRef.current) {
          idTokenRef.current = currentToken;
          setIdTokenMemory(currentToken);
        }
      }

      const headers = new Headers(options.headers || {});
      if (currentToken) {
        headers.set('Authorization', `Bearer ${currentToken}`);
      }
      headers.set('X-SpeedX-CSRF', 'speedx-verified-client');
      if (
        options.body &&
        typeof options.body === 'string' &&
        !headers.has('Content-Type')
      ) {
        headers.set('Content-Type', 'application/json');
      }

      return fetch(url, {
        ...options,
        headers,
      });
    },
    []
  );

  const t = useCallback((key: string) => translate(lang, key), [lang]);

  const loc = useCallback(
    (item: any, field: string) => localizeField(item, field, lang),
    [lang]
  );

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      try {
        localStorage.setItem('brother_store_theme', next);
      } catch {}
      return next;
    });
  }, []);

  const handleSetColorPalette = useCallback((p: ColorPaletteId) => {
    setColorPalette(p);
    try {
      localStorage.setItem('brother_store_palette', p);
    } catch {}
  }, []);

  // Wishlist state & dual persistence (Firestore if authenticated, localStorage if not)
  const [wishlist, setWishlist] = useState<WishlistItem[]>([]);
  const activeUserId =
    user?.uid || (publicUser?.id ? String(publicUser.id) : null);

  useEffect(() => {
    let active = true;
    getWishlist(activeUserId).then((items) => {
      if (active) setWishlist(items);
    });
    return () => {
      active = false;
    };
  }, [activeUserId]);

  // Sync local wishlist with Firestore whenever user logs in
  useEffect(() => {
    if (activeUserId) {
      syncLocalWishlistToFirestore(activeUserId).then((merged) => {
        setWishlist(merged);
      });
    }
  }, [activeUserId]);

  const addToWishlist = useCallback(
    async (item: WishlistItem) => {
      const updated = await addToWishlistService(item, activeUserId);
      setWishlist(updated);
    },
    [activeUserId]
  );

  const removeFromWishlist = useCallback(
    async (appSlug: string) => {
      const updated = await removeFromWishlistService(appSlug, activeUserId);
      setWishlist(updated);
    },
    [activeUserId]
  );

  const isInWishlist = useCallback(
    (appSlug: string) => {
      return wishlist.some((x) => x.appSlug === appSlug);
    },
    [wishlist]
  );

  const searchParams = useMemo(() => new URLSearchParams(searchStr), [searchStr]);

  const contextValue = useMemo<AppContextValue>(
    () => ({
      lang,
      setLang,
      t,
      loc,
      theme,
      toggleTheme,
      colorPalette,
      setColorPalette: handleSetColorPalette,
      gamingFxEnabled,
      setGamingFxEnabled,
      triggerGamingFlyby,
      flybyTriggerCount,
      currentPath,
      searchParams,
      navigate,
      user,
      adminProfile,
      authLoading,
      authError,
      signInAdmin,
      signInAdminWithCredentials,
      signOutAdmin,
      adminFetch,
      publicUser,
      isPremiumActive,
      shouldShowAds,
      userToken,
      userDownloads,
      authModalOpen,
      setAuthModalOpen,
      premiumModalOpen,
      setPremiumModalOpen: handleSetPremiumModalOpen,
      supportModalOpen,
      setSupportModalOpen,
      registerUser,
      loginUser,
      loginUserWithGoogle,
      logoutUser,
      updateUserProfile,
      activateVipPremium,
      refreshUserDownloads,
      clearUserDownloads,
      adSettings,
      refreshAdSettings,
      simulateAdBlock,
      setSimulateAdBlock,
      wishlist,
      addToWishlist,
      removeFromWishlist,
      isInWishlist,
      wishlistCount: wishlist.length,
      launchingApp,
      navigateToApp,
      cancelAppLaunch,
      performanceMode,
      setPerformanceMode,
      perfPreset,
      setPerfPreset,
      perfAutoAdjusted,
      customization,
      updateCustomization,
      customizerOpen,
      setCustomizerOpen,
      updatePageSeo,
    }),
    [
      lang,
      t,
      loc,
      theme,
      toggleTheme,
      colorPalette,
      handleSetColorPalette,
      gamingFxEnabled,
      triggerGamingFlyby,
      flybyTriggerCount,
      currentPath,
      searchParams,
      navigate,
      user,
      adminProfile,
      authLoading,
      authError,
      signInAdmin,
      signInAdminWithCredentials,
      signOutAdmin,
      adminFetch,
      publicUser,
      isPremiumActive,
      shouldShowAds,
      userToken,
      userDownloads,
      authModalOpen,
      premiumModalOpen,
      handleSetPremiumModalOpen,
      supportModalOpen,
      registerUser,
      loginUser,
      loginUserWithGoogle,
      logoutUser,
      updateUserProfile,
      activateVipPremium,
      refreshUserDownloads,
      clearUserDownloads,
      adSettings,
      refreshAdSettings,
      simulateAdBlock,
      wishlist,
      addToWishlist,
      removeFromWishlist,
      isInWishlist,
      launchingApp,
      navigateToApp,
      cancelAppLaunch,
      performanceMode,
      setPerformanceMode,
      perfPreset,
      setPerfPreset,
      perfAutoAdjusted,
      customization,
      updateCustomization,
      customizerOpen,
      updatePageSeo,
    ]
  );

  return (
    <AppContext.Provider value={contextValue}>
      {children}
    </AppContext.Provider>
  );
};

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useApp must be used inside AppProvider');
  }
  return ctx;
}
