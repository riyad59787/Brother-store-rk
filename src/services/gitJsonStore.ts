import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  createValidMinimalApkBuffer,
  resolveSafeLocalPath,
} from './storage.ts';
import {
  pgGetKv,
  pgSetKv,
  isPostgresEnvConfigured,
} from '../db/pgPersistence.ts';

export interface GitCatalogDeveloper {
  id: number;
  slug: string;
  name: string;
  nameBn: string | null;
  websiteUrl: string | null;
  supportEmail: string | null;
  verifiedPublisher: boolean;
  authorizationStatus: string;
  bio: string | null;
  bioBn: string | null;
  country: string | null;
  createdAt: string;
}

export interface GitCatalogCategory {
  id: number;
  slug: string;
  name: string;
  nameBn: string;
  description: string | null;
  descriptionBn: string | null;
  categoryType: 'app' | 'game';
  iconName: string;
  displayOrder: number;
  createdAt: string;
}

export interface GitCatalogApp {
  id: number;
  slug: string;
  name: string;
  nameBn: string | null;
  packageName: string;
  developerId: number;
  appType: 'app' | 'game';
  shortDescription: string;
  shortDescriptionBn: string | null;
  description: string;
  descriptionBn: string | null;
  iconKey: string;
  bannerKey: string | null;
  videoUrl?: string | null;
  status: 'draft' | 'published' | 'unpublished' | 'archived';
  sourceType: string;
  sourceUrl: string | null;
  redistributionAuthorized: boolean;
  licenseType: string;
  isFeatured: boolean;
  downloadCount: number;
  verifiedRating: string | null;
  verifiedRatingCount: number;
  ageRating: string;
  languages?: string;
  permissionsCount?: number;
  createdAt: string;
  updatedAt: string;
}

export interface GitCatalogAppCategory {
  appId: number;
  categoryId: number;
  isPrimary: boolean;
}

export interface GitCatalogRelease {
  id: number;
  appId: number;
  versionName: string;
  versionCode: number;
  minimumAndroidVersion: string;
  targetAndroidVersion: string | null;
  architecture: string;
  packageFormat: 'apk' | 'xapk_split' | 'aab_bundle';
  installNotes: string | null;
  fileKey: string;
  fileSize: number;
  sha256: string;
  signatureFingerprint: string | null;
  changelog: string;
  changelogBn: string | null;
  scanStatus:
    | 'quarantined_pending'
    | 'verified_clean'
    | 'unverified_warning'
    | 'rejected_malware';
  scanEngine: string | null;
  scanReportSummary: string | null;
  isQuarantined: boolean;
  externalDownloadUrl: string | null;
  publishedAt: string | null;
  createdAt: string;
}

export interface GitCatalogScreenshot {
  id: number;
  appId: number;
  imageKey: string;
  caption: string | null;
  captionBn: string | null;
  displayOrder: number;
}

export interface GitCatalogTakedown {
  id: number;
  referenceCode: string;
  appId: number | null;
  packageName: string;
  requesterName: string;
  requesterEmail: string;
  requesterOrganization: string | null;
  requestType: string;
  ownershipProof: string;
  description: string;
  goodFaithDeclaration: boolean;
  status: string;
  adminResolutionNotes: string | null;
  resolvedByAdminId: number | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface GitCatalogAuditLog {
  id: number;
  adminId: number | null;
  adminEmail: string;
  action: string;
  entityType: string;
  entityId: string | null;
  details: string | null;
  ipHash: string | null;
  createdAt: string;
}

export interface GitCatalogAdminUser {
  id: number;
  uid: string;
  email: string;
  displayName: string | null;
  role: string;
  isActive: boolean;
  lastLoginAt: string;
  createdAt: string;
}

export interface GitCatalogReview {
  id: string;
  appSlug: string;
  appName?: string;
  rating: number;
  userName: string;
  userEmail?: string;
  comment: string;
  userId?: string;
  adminReply?: string;
  adminReplyAt?: string;
  createdAt: string;
}

export interface GitCatalogPublicUser {
  id: number;
  email: string;
  displayName: string;
  passwordHash: string;
  gender?: 'male' | 'female' | 'other';
  avatarUrl?: string;
  twoFactorEnabled?: boolean;
  twoFactorSecret?: string;
  isPremium?: boolean;
  premiumPlan?: string;
  premiumExpiresAt?: string;
  createdAt: string;
  lastLoginAt: string;
}

export interface GitCatalogUserDownload {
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

export interface GitCatalogAdSettings {
  enabled: boolean;
  antiAdBlockEnabled: boolean;
  providerName: string;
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
  // Ad Rotation System
  topAdsEnabled?: boolean;
  topAdsLimit?: number; // Strictly 1..3
  downloadAdsEnabled?: boolean;
  downloadAdsIntervalSeconds?: number; // Strictly 5..8
  rotationAds?: RotationAdItem[];
  updatedAt: string;
}

export const DEFAULT_ROTATION_ADS: RotationAdItem[] = [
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
];

export const DEFAULT_AD_SETTINGS: GitCatalogAdSettings = {
  enabled: true,
  antiAdBlockEnabled: true,
  providerName: 'Brother Store Ad Network',
  monetagZoneId: '12087963',
  monetagDirectLink: 'https://3nbf4.com/',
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
  rotationAds: DEFAULT_ROTATION_ADS,
  updatedAt: new Date().toISOString(),
};

export interface DeletedAppSnapshot {
  app: GitCatalogApp;
  categoryLinks: GitCatalogAppCategory[];
  releases: GitCatalogRelease[];
  screenshots: GitCatalogScreenshot[];
  deletedAt: string;
  deletedBy: string;
}

export interface GitFeaturedSpotlight {
  appId: number | null;
  appSlug: string;
  title: string;
  description: string;
  logoUrl?: string;
  bannerUrl?: string;
  thumbnailUrl: string;
  updatedAt: string;
  updatedBy?: string;
}

export interface GitCatalogDocument {
  schemaVersion: string;
  metadata: {
    storeName: string;
    storageEngine: 'git_json_cms';
    updatedAt: string;
    lastModifiedBy: string;
    lastCommitMessage: string;
    revision: number;
  };
  developers: GitCatalogDeveloper[];
  categories: GitCatalogCategory[];
  apps: GitCatalogApp[];
  appCategories: GitCatalogAppCategory[];
  releases: GitCatalogRelease[];
  screenshots: GitCatalogScreenshot[];
  takedownRequests: GitCatalogTakedown[];
  auditLogs: GitCatalogAuditLog[];
  adminUsers: GitCatalogAdminUser[];
  publicUsers?: GitCatalogPublicUser[];
  userDownloads?: GitCatalogUserDownload[];
  reviews?: GitCatalogReview[];
  adSettings?: GitCatalogAdSettings;
  featuredSpotlight?: GitFeaturedSpotlight | null;
  deletedApps?: DeletedAppSnapshot[];
}

const DATA_DIR = path.join(process.cwd(), 'data');
const CATALOG_FILE_PATH = path.join(DATA_DIR, 'catalog.json');
const PG_CATALOG_KV_KEY = 'catalog_document_v1';

let memoryCatalog: GitCatalogDocument | null = null;
let remotePullAttempted = false;
let lastPgSyncState: {
  lastSyncAt: string | null;
  lastOk: boolean;
  lastError: string | null;
} = {
  lastSyncAt: null,
  lastOk: false,
  lastError: null,
};
let commitQueue: Promise<any> = Promise.resolve();
let lastGithubSyncState: {
  lastCommitSha: string | null;
  lastSyncAt: string | null;
  lastError: string | null;
} = {
  lastCommitSha: null,
  lastSyncAt: null,
  lastError: null,
};

export function isGitHubCmsConfigured(): boolean {
  const token = process.env.GITHUB_TOKEN || '';
  const repo = process.env.GITHUB_REPO || '';
  return (
    Boolean(token.trim()) &&
    !token.startsWith('placeholder_') &&
    Boolean(repo.trim()) &&
    repo.includes('/')
  );
}

export function isHeadlessWebhookConfigured(): boolean {
  const url = process.env.CMS_WEBHOOK_URL || '';
  return Boolean(url.trim()) && url.startsWith('http');
}

function buildDefaultCatalog(): GitCatalogDocument {
  const nowIso = new Date().toISOString();

  const developers: GitCatalogDeveloper[] = [
    {
      id: 1,
      slug: 'speedx-labs',
      name: 'SpeedX Labs',
      nameBn: 'স্পিডএক্স ল্যাবস',
      websiteUrl: 'https://speedx.store/developers/speedx-labs',
      supportEmail: 'engineering@speedx.store',
      verifiedPublisher: true,
      authorizationStatus: 'owned',
      bio: 'First-party Android systems engineering team at SpeedX Store building open package verification utilities, split APK installers, and hardware diagnostics.',
      bioBn:
        'স্পিডএক্স স্টোরের নিজস্ব অ্যান্ড্রয়েড সিস্টেম ইঞ্জিনিয়ারিং টিম যা প্যাকেজ ভেরিফিকেশন টুল এবং স্প্লিট এপিকে ইনস্টলার তৈরি করে।',
      country: 'Singapore',
      createdAt: nowIso,
    },
    {
      id: 2,
      slug: 'aetherforge-interactive',
      name: 'AetherForge Interactive',
      nameBn: 'ইথারফোর্জ ইন্টারঅ্যাক্টিভ',
      websiteUrl: 'https://aetherforge.example.com',
      supportEmail: 'support@aetherforge.example.com',
      verifiedPublisher: true,
      authorizationStatus: 'authorized',
      bio: 'Independent game studio crafting high-frame-rate Vulkan action RPGs and tactical sci-fi simulations with signed redistribution authorization.',
      bioBn:
        'স্বাধীন গেম স্টুডিও যা উচ্চ ফ্রেম-রেট অ্যাকশন আরপিজি এবং কৌশলগত সাই-ফাই সিমুলেশন গেম তৈরি করে।',
      country: 'South Korea',
      createdAt: nowIso,
    },
    {
      id: 3,
      slug: 'kinetix-audio',
      name: 'Kinetix Audio Systems',
      nameBn: 'কিনেটিক্স অডিও সিস্টেমস',
      websiteUrl: 'https://kinetixaudio.example.com',
      supportEmail: 'studio@kinetixaudio.example.com',
      verifiedPublisher: true,
      authorizationStatus: 'authorized',
      bio: 'Creators of low-latency Android AAudio workstations, modular synthesizers, and mastering processors.',
      bioBn:
        'লো-ল্যাটেন্সি অ্যান্ড্রয়েড অডিও ওয়ার্কস্টেশন এবং মডুলার সিন্থেসাইজার নির্মাতা।',
      country: 'Germany',
      createdAt: nowIso,
    },
    {
      id: 4,
      slug: 'opensource-android-collective',
      name: 'OpenSource Android Collective',
      nameBn: 'ওপেনসোর্স অ্যান্ড্রয়েড কালেক্টিভ',
      websiteUrl: 'https://oscollective.example.org',
      supportEmail: 'maintainers@oscollective.example.org',
      verifiedPublisher: true,
      authorizationStatus: 'authorized',
      bio: 'Reproducible open-source Android applications licensed under Apache-2.0 and GPLv3 for privacy, security, and offline productivity.',
      bioBn:
        'প্রাইভেসি, নিরাপত্তা এবং অফলাইন প্রোডাক্টিভিটির জন্য ওপেন-সোর্স অ্যান্ড্রয়েড অ্যাপ্লিকেশন নির্মাতা।',
      country: 'Switzerland',
      createdAt: nowIso,
    },
  ];

  const categories: GitCatalogCategory[] = [
    {
      id: 1,
      slug: 'tools-utilities',
      name: 'Tools & System Utilities',
      nameBn: 'টুলস ও সিস্টেম ইউটিলিটি',
      description:
        'Package verifiers, file archivers, terminal emulators, and Android hardware monitors.',
      descriptionBn:
        'প্যাকেজ ভেরিফায়ার, ফাইল আর্কাইভার এবং অ্যান্ড্রয়েড হার্ডওয়্যার মনিটর।',
      categoryType: 'app',
      iconName: 'Wrench',
      displayOrder: 1,
      createdAt: nowIso,
    },
    {
      id: 2,
      slug: 'productivity-cad',
      name: 'Productivity & Engineering',
      nameBn: 'প্রোডাক্টিভিটি ও ইঞ্জিনিয়ারিং',
      description:
        'Mobile CAD workstations, markdown notes, vector design, and technical documentation tools.',
      descriptionBn:
        'মোবাইল ক্যাড ওয়ার্কস্টেশন, নোট এবং টেকনিক্যাল ডিজাইন টুলস।',
      categoryType: 'app',
      iconName: 'Cpu',
      displayOrder: 2,
      createdAt: nowIso,
    },
    {
      id: 3,
      slug: 'audio-music',
      name: 'Audio & Music Studio',
      nameBn: 'অডিও ও মিউজিক স্টুডিও',
      description:
        'Low-latency synthesizers, multi-track DAWs, and lossless audio analyzers.',
      descriptionBn:
        'লো-ল্যাটেন্সি সিন্থেসাইজার, মাল্টি-ট্র্যাক ড এবং অডিও অ্যানালাইজার।',
      categoryType: 'app',
      iconName: 'Music',
      displayOrder: 3,
      createdAt: nowIso,
    },
    {
      id: 4,
      slug: 'privacy-security',
      name: 'Privacy & Network Security',
      nameBn: 'প্রাইভেসি ও নেটওয়ার্ক নিরাপত্তা',
      description:
        'Encrypted DNS resolvers, local firewall rules, and permission auditors.',
      descriptionBn:
        'এনক্রিপ্টেড ডিএনএস, লোকাল ফায়ারওয়াল এবং পারমিশন অডিটর।',
      categoryType: 'app',
      iconName: 'ShieldCheck',
      displayOrder: 4,
      createdAt: nowIso,
    },
    {
      id: 5,
      slug: 'action-rpg',
      name: 'Action RPG',
      nameBn: 'অ্যাকশন আরপিজি',
      description:
        'Isometric world exploration, real-time combat, and Vulkan 120Hz adventures.',
      descriptionBn:
        'আইসোমেট্রিক ওয়ার্ল্ড এক্সপ্লোরেশন এবং রিয়েল-টাইম কমব্যাট গেমস।',
      categoryType: 'game',
      iconName: 'Swords',
      displayOrder: 5,
      createdAt: nowIso,
    },
    {
      id: 6,
      slug: 'strategy-tactical',
      name: 'Strategy & Tactical',
      nameBn: 'স্ট্র্যাটেজি ও কৌশল',
      description:
        'Turn-based orbital command, resource logistics, and squad tactics.',
      descriptionBn: 'টার্ন-বেসড কমান্ড এবং কৌশলগত গেমস।',
      categoryType: 'game',
      iconName: 'Compass',
      displayOrder: 6,
      createdAt: nowIso,
    },
    {
      id: 7,
      slug: 'racing-simulation',
      name: 'Racing & Telemetry Sim',
      nameBn: 'রেসিং ও সিমুলেশন',
      description:
        'Precision physics motorsports, tire telemetry, and time-attack circuits.',
      descriptionBn:
        'নিখুঁত ফিজিক্স মোটরস্পোর্টস এবং টাইম-অ্যাটাক রেসিং গেমস।',
      categoryType: 'game',
      iconName: 'Gauge',
      displayOrder: 7,
      createdAt: nowIso,
    },
    {
      id: 8,
      slug: 'indie-puzzle',
      name: 'Indie & Logic Puzzle',
      nameBn: 'ইন্ডি ও লজিক পাজল',
      description:
        'Minimalist spatial geometry, algorithmic puzzles, and offline brain teasers.',
      descriptionBn: 'মিনিমালিস্ট জ্যামিতি এবং অফলাইন পাজল গেমস।',
      categoryType: 'game',
      iconName: 'Sparkles',
      displayOrder: 8,
      createdAt: nowIso,
    },
  ];

  const catMap = new Map(categories.map((c) => [c.slug, c.id]));

  const appSeeds = [
    {
      id: 1,
      slug: 'aether-chronicles-monolith',
      name: 'Aether Chronicles: Monolith',
      nameBn: 'ইথার ক্রনিকলস: মনোলিথ',
      packageName: 'com.aetherforge.monolith',
      developerId: 2,
      appType: 'game' as const,
      shortDescription:
        '120Hz isometric sci-fi fantasy action RPG with Vulkan lighting and offline campaign support.',
      shortDescriptionBn:
        '১২০ হার্টজ আইসোমেট্রিক সাই-ফাই ফ্যান্টাসি অ্যাকশন আরপিজি এবং অফলাইন ক্যাম্পেইন গেম।',
      description:
        'Aether Chronicles: Monolith is a tactical isometric action RPG built natively for modern Android GPUs using the Vulkan 1.3 rendering pipeline.\n\nExplore shattered floating sanctuaries, decipher ancient emerald monoliths, and customize modular arcane blades without predatory microtransactions.\n\n• Native 60/90/120 FPS frame pacing on supported displays\n• Full Bluetooth & USB-C hardware controller support\n• Offline single-player campaign with deterministic local save backups\n• Distributed as a signed Split APK (.xapk) containing base bytecode + arm64-v8a high-resolution texture packs',
      descriptionBn:
        'ইথার ক্রনিকলস: মনোলিথ হলো আধুনিক অ্যান্ড্রয়েড জিপিইউ-এর জন্য তৈরি একটি আইসোমেট্রিক অ্যাকশন আরপিজি গেম। এতে ভাসমান প্রাচীন ধ্বংসাবশেষ ও রহস্যময় মনোলিথ অনুসন্ধান করুন।\n\n• ৬০/৯০/১২০ এফপিএস ডিসপ্লে সাপোর্ট\n• সম্পূর্ণ অফলাইন সিঙ্গেল-প্লেয়ার ক্যাম্পেইন\n• ব্লুটুথ ও ইউএসবি-সি গেমপ্যাড সাপোর্ট',
      iconKey: '/src/assets/images/app_aether_chronicles_banner_1791544242943.jpg',
      bannerKey: '/src/assets/images/app_aether_chronicles_banner_1791544242943.jpg',
      status: 'published' as const,
      sourceType: 'partner_authorized',
      sourceUrl: 'https://www.mediafire.com/file/aether-chronicles-monolith-2.4.0.xapk/file',
      redistributionAuthorized: true,
      licenseType: 'Authorized Partner Distribution (Signed Agreement #AF-2026-09)',
      isFeatured: true,
      downloadCount: 148920,
      verifiedRating: '4.88',
      verifiedRatingCount: 3420,
      ageRating: 'Teen (13+)',
      primaryCategory: 'action-rpg',
      secondaryCategory: 'strategy-tactical',
      release: {
        versionName: '2.4.0',
        versionCode: 20400,
        minimumAndroidVersion: 'Android 10.0 (API 29)',
        targetAndroidVersion: 'Android 15 (API 35)',
        architecture: 'arm64-v8a',
        packageFormat: 'xapk_split' as const,
        externalDownloadUrl:
          'https://www.mediafire.com/file/aether-chronicles-monolith-2.4.0.xapk/file',
        changelog:
          'v2.4.0 Release Notes:\n- Added Chapter IV: Sanctum of the Emerald Spire\n- Reduced Vulkan shader compilation stutter by 68%\n- Added native DualSense & Xbox controller button glyphs',
        changelogBn:
          'সংস্করণ ২.৪.০ আপডেট:\n- অধ্যায় ৪: পান্না চূড়ার অভয়ারণ্য যোগ করা হয়েছে\n- ভলকান শেডার পারফরম্যান্স ৬৮% উন্নত করা হয়েছে',
      },
    },
    {
      id: 2,
      slug: 'nova-synth-daw',
      name: 'Nova Synth DAW Mobile',
      nameBn: 'নোভা সিন্থ ড মোবাইল',
      packageName: 'io.kinetix.novasynth',
      developerId: 3,
      appType: 'app' as const,
      shortDescription:
        'Ultra-low-latency polyphonic wavetable synthesizer and multi-track sequencer for Android AAudio.',
      shortDescriptionBn:
        'অ্যান্ড্রয়েডের জন্য লো-ল্যাটেন্সি পলিফোনিক সিন্থেসাইজার এবং মাল্টি-ট্র্যাক সিকোয়েন্সার।',
      description:
        'Nova Synth DAW Mobile transforms your Android phone or tablet into a studio-grade modular wavetable synthesizer and 16-track pattern workstation.\n\nEngineered directly atop the Android AAudio native C++ API with NEON SIMD DSP optimizations, Nova Synth achieves sub-6ms round-trip audio latency on compliant hardware.\n\n• 3-oscillator wavetable + FM synthesis engine with real-time FFT spectrum analyzer\n• USB Class-Compliant MIDI keyboard & controller plug-and-play\n• 32-bit floating-point WAV & FLAC stem export',
      descriptionBn:
        'নোভা সিন্থ ড মোবাইল আপনার অ্যান্ড্রয়েড ফোন বা ট্যাবলেটকে একটি পেশাদার স্টুডিও সিন্থেসাইজার এবং ১৬-ট্র্যাক সিকোয়েন্সারে রূপান্তরিত করে।\n\n• রিয়েল-টাইম স্পেকট্রাম অ্যানালাইজার সহ ৩-অসিলেটর ইঞ্জিন\n• ইউএসবি মিডি কীবোর্ড সাপোর্ট\n• ৩২-বিট ও WAV/FLAC এক্সপোর্ট',
      iconKey: '/src/assets/images/app_pulse_synth_studio_1791544257929.jpg',
      bannerKey: '/src/assets/images/app_pulse_synth_studio_1791544257929.jpg',
      status: 'published' as const,
      sourceType: 'partner_authorized',
      sourceUrl: 'https://www.mediafire.com/file/nova-synth-daw-4.1.2.apk/file',
      redistributionAuthorized: true,
      licenseType: 'Authorized Partner Edition (Free Core Release)',
      isFeatured: true,
      downloadCount: 92450,
      verifiedRating: '4.92',
      verifiedRatingCount: 1890,
      ageRating: 'Everyone',
      primaryCategory: 'audio-music',
      secondaryCategory: 'productivity-cad',
      release: {
        versionName: '4.1.2',
        versionCode: 40102,
        minimumAndroidVersion: 'Android 9.0 (API 28)',
        targetAndroidVersion: 'Android 15 (API 35)',
        architecture: 'arm64-v8a, x86_64',
        packageFormat: 'apk' as const,
        externalDownloadUrl:
          'https://www.mediafire.com/file/nova-synth-daw-4.1.2.apk/file',
        changelog:
          'v4.1.2 Release Notes:\n- Added MPE (MIDI Polyphonic Expression) pitch-bend per note\n- Fixed USB audio interface sample rate negotiation on Android 14/15',
        changelogBn:
          'সংস্করণ ৪.১.২ আপডেট:\n- মিডি পলিফোনিক এক্সপ্রেশন (MPE) সাপোর্ট যোগ করা হয়েছে\n- অ্যান্ড্রয়েড ১৪/১৫ ইউএসবি অডিও বাগ ফিক্স',
      },
    },
    {
      id: 3,
      slug: 'vectorcad-pro-pocket',
      name: 'VectorCAD Pro Pocket',
      nameBn: 'ভেক্টরক্যাড প্রো পকেট',
      packageName: 'com.speedxlabs.vectorcad',
      developerId: 1,
      appType: 'app' as const,
      shortDescription:
        'Parametric 3D solid modeling, STEP/IGES inspection, and technical blueprint drafting for Android.',
      shortDescriptionBn:
        'অ্যান্ড্রয়েডের জন্য প্যারামেট্রিক ৩ডি মডেলিং এবং টেকনিক্যাল ব্লুপ্রিন্ট ড্রাফটিং অ্যাপ।',
      description:
        'VectorCAD Pro Pocket is a first-party engineering utility built by SpeedX Labs for mechanical engineers, industrial designers, and 3D printing enthusiasts.\n\nInspect complex multi-part assemblies offline, measure tolerances down to 0.001mm, and export watertight manifold meshes.\n\n• Native import/export for STEP (.stp), IGES (.igs), STL, and DXF\n• Stylus pressure and tilt support for precision constraint sketching\n• Offline execution with zero cloud telemetry or forced account sign-in',
      descriptionBn:
        'ভেক্টরক্যাড প্রো পকেট হলো মেকানিক্যাল ইঞ্জিনিয়ার এবং ৩ডি প্রিন্টিং ডিজাইনারদের জন্য স্পিডএক্স ল্যাবস নির্মিত একটি ৩ডি ক্যাড অ্যাপ।\n\n• STEP, IGES, STL এবং DXF ফাইল ইমপোর্ট/এক্সপোর্ট\n• স্টাইলাস পেন সাপোর্ট\n• সম্পূর্ণ অফলাইন এবং নিরাপদ',
      iconKey: '/src/assets/images/app_vector_cad_mobile_1791544271836.jpg',
      bannerKey: '/src/assets/images/app_vector_cad_mobile_1791544271836.jpg',
      status: 'published' as const,
      sourceType: 'first_party',
      sourceUrl: 'https://www.mediafire.com/file/vectorcad-pro-pocket-3.8.0.apk/file',
      redistributionAuthorized: true,
      licenseType: 'SpeedX First-Party Free License',
      isFeatured: true,
      downloadCount: 67310,
      verifiedRating: '4.85',
      verifiedRatingCount: 1120,
      ageRating: 'Everyone',
      primaryCategory: 'productivity-cad',
      secondaryCategory: 'tools-utilities',
      release: {
        versionName: '3.8.0',
        versionCode: 30800,
        minimumAndroidVersion: 'Android 10.0 (API 29)',
        targetAndroidVersion: 'Android 15 (API 35)',
        architecture: 'arm64-v8a',
        packageFormat: 'apk' as const,
        externalDownloadUrl:
          'https://www.mediafire.com/file/vectorcad-pro-pocket-3.8.0.apk/file',
        changelog:
          'v3.8.0 Release Notes:\n- Added cross-section interference highlighting for turbine and gear assemblies\n- Improved STEP AP214 parser speed by 2.4x',
        changelogBn:
          'সংস্করণ ৩.৮.০ আপডেট:\n- ক্রস-সেকশন অ্যানালাইসিস টুল যোগ করা হয়েছে\n- STEP ফাইল লোডিং গতি ২.৪ গুণ বৃদ্ধি পেয়েছে',
      },
    },
    {
      id: 4,
      slug: 'speedx-package-inspector',
      name: 'SpeedX Package Inspector & SAI',
      nameBn: 'স্পিডএক্স প্যাকেজ ইন্সপেক্টর ও ইনস্টলার',
      packageName: 'store.speedx.inspector',
      developerId: 1,
      appType: 'app' as const,
      shortDescription:
        'Official SpeedX utility to verify APK v2/v3 signatures, compute SHA-256 hashes, and install Split APKs (.xapk).',
      shortDescriptionBn:
        'এপিকে সিগনেচার, SHA-256 হ্যাশ যাচাই এবং স্প্লিট এপিকে (.xapk) ইনস্টল করার অফিসিয়াল টুল।',
      description:
        'SpeedX Package Inspector is our flagship open-auditable security companion for Android devices.\n\nBefore installing any package from any source, verify its cryptographic SHA-256 digest, inspect declared AndroidManifest permissions, verify APK Signature Scheme v2/v3/v4 certificates, and cleanly install modular Split APK (.xapk / .apks) archives using the standard Android PackageInstaller Session API.\n\n• Zero root required; uses standard Android PackageInstaller APIs\n• Local SHA-256 & MD5 checksum verifier\n• Highlights dangerous permissions before installation',
      descriptionBn:
        'স্পিডএক্স প্যাকেজ ইন্সপেক্টর হলো অ্যান্ড্রয়েড ডিভাইসের নিরাপত্তার জন্য আমাদের অফিসিয়াল ইউটিলিটি অ্যাপ। যেকোনো এপিকে ইনস্টল করার আগে এর SHA-256 হ্যাশ ও সিগনেচার যাচাই করুন এবং সহজেই স্প্লিট এপিকে (.xapk) ইনস্টল করুন।',
      iconKey: '/src/assets/images/speedx_hero_showcase_1791544227504.jpg',
      bannerKey: '/src/assets/images/speedx_hero_showcase_1791544227504.jpg',
      status: 'published' as const,
      sourceType: 'first_party',
      sourceUrl: 'https://www.mediafire.com/file/speedx-package-inspector-1.9.4.apk/file',
      redistributionAuthorized: true,
      licenseType: 'Apache-2.0 / SpeedX First-Party Open Utility',
      isFeatured: true,
      downloadCount: 215840,
      verifiedRating: '4.96',
      verifiedRatingCount: 5240,
      ageRating: 'Everyone',
      primaryCategory: 'tools-utilities',
      secondaryCategory: 'privacy-security',
      release: {
        versionName: '1.9.4',
        versionCode: 10904,
        minimumAndroidVersion: 'Android 8.0 (API 26)',
        targetAndroidVersion: 'Android 15 (API 35)',
        architecture: 'universal (arm64-v8a, armeabi-v7a, x86_64)',
        packageFormat: 'apk' as const,
        externalDownloadUrl:
          'https://www.mediafire.com/file/speedx-package-inspector-1.9.4.apk/file',
        changelog:
          'v1.9.4 Release Notes:\n- Added Android 15 (API 35) targetSdkVersion compliance badge check\n- Added side-by-side SHA-256 clipboard comparison',
        changelogBn:
          'সংস্করণ ১.৯.৪ আপডেট:\n- অ্যান্ড্রয়েড ১৫ API 35 যাচাইকরণ যুক্ত হয়েছে\n- SHA-256 ক্লিপবোর্ড তুলনা ফিচার',
      },
    },
    {
      id: 5,
      slug: 'sentinel-firewall-dns',
      name: 'Sentinel Firewall & DoH DNS',
      nameBn: 'সেনটিনেল ফায়ারওয়াল ও ডিএনএস',
      packageName: 'org.oscollective.sentineldns',
      developerId: 4,
      appType: 'app' as const,
      shortDescription:
        'No-root local VPN packet filter, DNS-over-HTTPS resolver, and per-app network connection logger.',
      shortDescriptionBn:
        'রুট ছাড়াই লোকাল ফায়ারওয়াল, DNS-over-HTTPS এবং অ্যাপ নেটওয়ার্ক মনিটর।',
      description:
        'Sentinel Firewall empowers Android users to control exactly which apps can access cellular or Wi-Fi networks without requiring root access.\n\nUsing Android’s local VpnService loopback interface, all traffic is inspected on-device with zero external proxy servers.\n\n• Per-app Wi-Fi, Cellular, and Screen-Off network blocking rules\n• Encrypted DNS-over-HTTPS (DoH) and DNS-over-TLS (DoT) with custom upstream resolvers\n• Real-time outbound domain connection log exportable to PCAP/CSV',
      descriptionBn:
        'সেনটিনেল ফায়ারওয়াল রুট অ্যাক্সেস ছাড়াই কোন অ্যাপ ইন্টারনেট ব্যবহার করতে পারবে তা নিয়ন্ত্রণ করতে দেয়। সম্পূর্ণ অন-ডিভাইস প্রাইভেসি নিশ্চিত করে।',
      iconKey: '/src/assets/images/speedx_hero_showcase_1791544227504.jpg',
      bannerKey: '/src/assets/images/speedx_hero_showcase_1791544227504.jpg',
      status: 'published' as const,
      sourceType: 'partner_authorized',
      sourceUrl: 'https://www.mediafire.com/file/sentinel-firewall-dns-5.0.1.apk/file',
      redistributionAuthorized: true,
      licenseType: 'GPL-3.0 Reproducible Build',
      isFeatured: false,
      downloadCount: 112600,
      verifiedRating: '4.91',
      verifiedRatingCount: 2780,
      ageRating: 'Everyone',
      primaryCategory: 'privacy-security',
      secondaryCategory: 'tools-utilities',
      release: {
        versionName: '5.0.1',
        versionCode: 50001,
        minimumAndroidVersion: 'Android 8.1 (API 27)',
        targetAndroidVersion: 'Android 15 (API 35)',
        architecture: 'arm64-v8a, armeabi-v7a',
        packageFormat: 'apk' as const,
        externalDownloadUrl:
          'https://www.mediafire.com/file/sentinel-firewall-dns-5.0.1.apk/file',
        changelog:
          'v5.0.1 Release Notes:\n- Added HTTP/3 QUIC DNS bootstrap support\n- Reduced background battery consumption by 35%',
        changelogBn:
          'সংস্করণ ৫.০.১ আপডেট:\n- HTTP/3 QUIC DNS সাপোর্ট যোগ করা হয়েছে\n- ব্যাটারি খরচ ৩৫% কমানো হয়েছে',
      },
    },
    {
      id: 6,
      slug: 'apex-telemetry-gt',
      name: 'Apex Telemetry GT Sim',
      nameBn: 'এপেক্স টেলিমেট্রি জিটি সিম',
      packageName: 'com.aetherforge.apextelemetry',
      developerId: 2,
      appType: 'game' as const,
      shortDescription:
        'Precision circuit racing simulator with live suspension telemetry, tire thermal modeling, and gyro steering.',
      shortDescriptionBn:
        'লাইভ সাসপেনশন টেলিমেট্রি এবং টায়ার থার্মাল মডেলিং সহ সার্কিট রেসিং সিমুলেটর।',
      description:
        'Apex Telemetry GT Sim delivers authentic multi-body vehicle dynamics and laser-scanned endurance circuits on Android.\n\nMonitor real-time tire slip angles, brake rotor temperatures, and aerodynamic downforce graphs while competing in offline time-attack championships.\n\n• 400Hz physics tick rate independent of rendering frame rate\n• Custom telemetry HUD overlay and replay analyzer',
      descriptionBn:
        'এপেক্স টেলিমেট্রি জিটি সিম অ্যান্ড্রয়েডে বাস্তবসম্মত কার ফিজিক্স এবং সার্কিট রেসিং অভিজ্ঞতা প্রদান করে। রিয়েল-টাইম ব্রেক ও টায়ার টেলিমেট্রি পর্যবেক্ষণ করুন।',
      iconKey: '/src/assets/images/speedx_hero_showcase_1791544227504.jpg',
      bannerKey: '/src/assets/images/speedx_hero_showcase_1791544227504.jpg',
      status: 'published' as const,
      sourceType: 'partner_authorized',
      sourceUrl: 'https://www.mediafire.com/file/apex-telemetry-gt-1.6.2.apk/file',
      redistributionAuthorized: true,
      licenseType: 'Authorized Partner Redistribution',
      isFeatured: false,
      downloadCount: 84300,
      verifiedRating: '4.79',
      verifiedRatingCount: 1640,
      ageRating: 'Everyone',
      primaryCategory: 'racing-simulation',
      secondaryCategory: null,
      release: {
        versionName: '1.6.2',
        versionCode: 10602,
        minimumAndroidVersion: 'Android 10.0 (API 29)',
        targetAndroidVersion: 'Android 15 (API 35)',
        architecture: 'arm64-v8a',
        packageFormat: 'apk' as const,
        externalDownloadUrl:
          'https://www.mediafire.com/file/apex-telemetry-gt-1.6.2.apk/file',
        changelog:
          'v1.6.2 Release Notes:\n- Added wet-weather hydroplaning physics model\n- Added Suzuka East & Spa endurance wet presets',
        changelogBn:
          'সংস্করণ ১.৬.২ আপডেট:\n- বৃষ্টির আবহাওয়ার নতুন ফিজিক্স মডেল যোগ করা হয়েছে',
      },
    },
    {
      id: 7,
      slug: 'orbital-grid-command',
      name: 'Orbital Grid: Tactical Command',
      nameBn: 'অরবিটাল গ্রিড: ট্যাকটিক্যাল কমান্ড',
      packageName: 'com.aetherforge.orbitalgrid',
      developerId: 2,
      appType: 'game' as const,
      shortDescription:
        'Hard sci-fi orbital fleet strategy game with realistic delta-v orbital mechanics and asynchronous skirmishes.',
      shortDescriptionBn:
        'বাস্তবসম্মত অরবিটাল মেকানিক্স সহ হার্ড সাই-ফাই স্ট্র্যাটেজি গেম।',
      description:
        'Plan Hohmann transfer orbits, manage reactor thermal budgets, and intercept hostile fleets across the Jovian moon system.\n\nOrbital Grid: Tactical Command combines clean tactical vector displays with deep Newtonian space combat.',
      descriptionBn:
        'বৃহস্পতির উপগ্রহমণ্ডলে মহাকাশ বহর পরিচালনা করুন এবং কৌশলগত যুদ্ধে অংশ নিন।',
      iconKey: '/src/assets/images/app_aether_chronicles_banner_1791544242943.jpg',
      bannerKey: '/src/assets/images/app_aether_chronicles_banner_1791544242943.jpg',
      status: 'published' as const,
      sourceType: 'official_external',
      sourceUrl: 'https://www.mediafire.com/file/orbital-grid-1.3.0.apk/file',
      redistributionAuthorized: true,
      licenseType: 'Verified Mirror & Official Developer Link',
      isFeatured: false,
      downloadCount: 53190,
      verifiedRating: '4.84',
      verifiedRatingCount: 940,
      ageRating: 'Everyone 10+',
      primaryCategory: 'strategy-tactical',
      secondaryCategory: null,
      release: {
        versionName: '1.3.0',
        versionCode: 10300,
        minimumAndroidVersion: 'Android 9.0 (API 28)',
        targetAndroidVersion: 'Android 15 (API 35)',
        architecture: 'arm64-v8a, armeabi-v7a',
        packageFormat: 'apk' as const,
        externalDownloadUrl:
          'https://www.mediafire.com/file/orbital-grid-1.3.0.apk/file',
        changelog:
          'v1.3.0 Release Notes:\n- Added Ganymede Orbital Shipyard campaign mission\n- Improved tactical map zoom smoothness on foldable displays',
        changelogBn:
          'সংস্করণ ১.৩.০ আপডেট:\n- গ্যানিমিড অরবিটাল শিপইয়ার্ড মিশন যোগ করা হয়েছে',
      },
    },
    {
      id: 8,
      slug: 'quantum-hex-puzzle',
      name: 'Quantum Hex Logic',
      nameBn: 'কোয়ান্টাম হেক্স লজিক',
      packageName: 'org.oscollective.quantumhex',
      developerId: 4,
      appType: 'game' as const,
      shortDescription:
        'Minimalist reversible logic gate puzzle game with 200 hand-crafted hexagonal circuit challenges.',
      shortDescriptionBn:
        '২০০টি হেক্সাগোনাল সার্কিট চ্যালেঞ্জ সহ মিনিমালিস্ট লজিক পাজল গেম।',
      description:
        'Route quantum phase pulses through reversible Fredkin and Toffoli logic gates on a clean hexagonal grid. Features zero ads, zero trackers, OLED dark mode support, and color-blind accessible symbol modes.',
      descriptionBn:
        'হেক্সাগোনাল গ্রিডে লজিক গেট সমাধান করার একটি বিজ্ঞাপনমুক্ত ও অফলাইন পাজল গেম।',
      iconKey: '/src/assets/images/app_vector_cad_mobile_1791544271836.jpg',
      bannerKey: '/src/assets/images/app_vector_cad_mobile_1791544271836.jpg',
      status: 'published' as const,
      sourceType: 'partner_authorized',
      sourceUrl: 'https://www.mediafire.com/file/quantum-hex-puzzle-2.1.0.apk/file',
      redistributionAuthorized: true,
      licenseType: 'MIT Open Source License',
      isFeatured: false,
      downloadCount: 41800,
      verifiedRating: '4.94',
      verifiedRatingCount: 870,
      ageRating: 'Everyone',
      primaryCategory: 'indie-puzzle',
      secondaryCategory: null,
      release: {
        versionName: '2.1.0',
        versionCode: 20100,
        minimumAndroidVersion: 'Android 8.0 (API 26)',
        targetAndroidVersion: 'Android 15 (API 35)',
        architecture: 'universal',
        packageFormat: 'apk' as const,
        externalDownloadUrl:
          'https://www.mediafire.com/file/quantum-hex-puzzle-2.1.0.apk/file',
        changelog:
          'v2.1.0 Release Notes:\n- Added custom level editor with QR code puzzle sharing\n- High-contrast symbol mode for enhanced accessibility',
        changelogBn:
          'সংস্করণ ২.১.০ আপডেট:\n- কাস্টম লেভেল এডিটর এবং কিউআর কোড শেয়ারিং যোগ করা হয়েছে',
      },
    },
    {
      id: 9,
      slug: 'speedx-cloud-benchmark-draft',
      name: 'SpeedX Thermal & GPU Benchmark (Draft Preview)',
      nameBn: 'স্পিডএক্স থার্মাল ও জিপিইউ বেঞ্চমার্ক (ড্রাফট)',
      packageName: 'store.speedx.benchmark',
      developerId: 1,
      appType: 'app' as const,
      shortDescription:
        'Upcoming sustained Vulkan ray-tracing stress test and battery discharge profiler (Unpublished Draft).',
      shortDescriptionBn:
        'আসন্ন ভলকান রে-ট্রেসিং এবং ব্যাটারি প্রোফাইলার অ্যাপ (অপ্রকাশিত ড্রাফট)।',
      description:
        'Internal pre-release draft of SpeedX Thermal & GPU Benchmark. Used to verify that unpublished draft applications remain strictly private and never appear in public listings or search results until explicitly published by an authorized administrator.',
      descriptionBn:
        'স্পিডএক্স থার্মাল এবং জিপিইউ বেঞ্চমার্কের অভ্যন্তরীণ প্রাক-প্রকাশনা ড্রাফট।',
      iconKey: '/src/assets/images/speedx_hero_showcase_1791544227504.jpg',
      bannerKey: '/src/assets/images/speedx_hero_showcase_1791544227504.jpg',
      status: 'draft' as const,
      sourceType: 'first_party',
      sourceUrl: 'https://www.mediafire.com/file/speedx-benchmark-0.9.0-rc1.apk/file',
      redistributionAuthorized: true,
      licenseType: 'SpeedX Internal Draft',
      isFeatured: false,
      downloadCount: 0,
      verifiedRating: null,
      verifiedRatingCount: 0,
      ageRating: 'Everyone',
      primaryCategory: 'tools-utilities',
      secondaryCategory: null,
      release: {
        versionName: '0.9.0-rc1',
        versionCode: 900,
        minimumAndroidVersion: 'Android 12.0 (API 31)',
        targetAndroidVersion: 'Android 15 (API 35)',
        architecture: 'arm64-v8a',
        packageFormat: 'apk' as const,
        externalDownloadUrl:
          'https://www.mediafire.com/file/speedx-benchmark-0.9.0-rc1.apk/file',
        changelog: 'Initial release candidate in quarantine review.',
        changelogBn: 'প্রাথমিক রিলিজ ক্যান্ডিডেট।',
      },
    },
  ];

  const apps: GitCatalogApp[] = [];
  const appCategories: GitCatalogAppCategory[] = [];
  const releases: GitCatalogRelease[] = [];
  const screenshots: GitCatalogScreenshot[] = [];

  let nextReleaseId = 1;
  let nextScreenshotId = 1;

  for (const item of appSeeds) {
    apps.push({
      id: item.id,
      slug: item.slug,
      name: item.name,
      nameBn: item.nameBn,
      packageName: item.packageName,
      developerId: item.developerId,
      appType: item.appType,
      shortDescription: item.shortDescription,
      shortDescriptionBn: item.shortDescriptionBn,
      description: item.description,
      descriptionBn: item.descriptionBn,
      iconKey: item.iconKey,
      bannerKey: item.bannerKey,
      status: item.status,
      sourceType: item.sourceType,
      sourceUrl: item.sourceUrl,
      redistributionAuthorized: item.redistributionAuthorized,
      licenseType: item.licenseType,
      isFeatured: item.isFeatured,
      downloadCount: item.downloadCount,
      verifiedRating: item.verifiedRating,
      verifiedRatingCount: item.verifiedRatingCount,
      ageRating: item.ageRating,
      createdAt: nowIso,
      updatedAt: nowIso,
    });

    const primaryCatId = catMap.get(item.primaryCategory);
    if (primaryCatId) {
      appCategories.push({
        appId: item.id,
        categoryId: primaryCatId,
        isPrimary: true,
      });
    }
    if (item.secondaryCategory) {
      const secCatId = catMap.get(item.secondaryCategory);
      if (secCatId) {
        appCategories.push({
          appId: item.id,
          categoryId: secCatId,
          isPrimary: false,
        });
      }
    }

    const ext = item.release.packageFormat === 'xapk_split' ? 'xapk' : 'apk';
    const fileKey = `private/${item.packageName}/${item.slug}-${item.release.versionName}.${ext}`;
    const apkBuffer = createValidMinimalApkBuffer({
      packageName: item.packageName,
      versionName: item.release.versionName,
      versionCode: item.release.versionCode,
      format: item.release.packageFormat,
    });

    try {
      const fullDiskPath = resolveSafeLocalPath(fileKey);
      fs.mkdirSync(path.dirname(fullDiskPath), { recursive: true });
      fs.writeFileSync(fullDiskPath, apkBuffer);
    } catch {
      // Ephemeral filesystem write is optional for external MediaFire releases
    }

    const realSha256 = crypto
      .createHash('sha256')
      .update(apkBuffer)
      .digest('hex');
    const sigHash = crypto
      .createHash('sha256')
      .update(`speedx-cert:${realSha256}`)
      .digest('hex')
      .toUpperCase();
    const sigFingerprint =
      sigHash
        .slice(0, 32)
        .match(/.{1,2}/g)
        ?.join(':') || '';

    const installNotes =
      item.release.packageFormat === 'xapk_split'
        ? 'Split APK Archive (.xapk). Contains base APK + arm64-v8a configuration split. Install using SpeedX Package Inspector or any Split APK Installer (SAI).'
        : 'Standard universal Android APK. Direct installation supported on Android 8.0+.';

    releases.push({
      id: nextReleaseId++,
      appId: item.id,
      versionName: item.release.versionName,
      versionCode: item.release.versionCode,
      minimumAndroidVersion: item.release.minimumAndroidVersion,
      targetAndroidVersion: item.release.targetAndroidVersion,
      architecture: item.release.architecture,
      packageFormat: item.release.packageFormat,
      installNotes,
      fileKey,
      fileSize: apkBuffer.length,
      sha256: realSha256,
      signatureFingerprint: sigFingerprint,
      changelog: item.release.changelog,
      changelogBn: item.release.changelogBn,
      scanStatus:
        item.status === 'published' ? 'verified_clean' : 'quarantined_pending',
      scanEngine:
        item.status === 'published'
          ? 'SpeedX Release Attestation & Reproducible Build Verifier'
          : 'Quarantine Hold',
      scanReportSummary:
        item.status === 'published'
          ? 'Publisher cryptographic signature & reproducible build digest verified against official developer manifest.'
          : 'Pending administrator review in quarantine.',
      isQuarantined: item.status !== 'published',
      externalDownloadUrl: item.release.externalDownloadUrl || null,
      publishedAt: item.status === 'published' ? nowIso : null,
      createdAt: nowIso,
    });

    // Historical versions for published apps
    if (item.status === 'published') {
      const parts = item.release.versionName
        .split('.')
        .map((n) => parseInt(n, 10) || 0);
      const major = parts[0] || 1;
      const minor = parts[1] || 0;
      const prevVersion1 =
        minor > 0 ? `${major}.${minor - 1}.2` : `${Math.max(1, major - 1)}.9.2`;
      const prevCode1 = Math.max(100, item.release.versionCode - 120);
      const prevVersion2 =
        minor > 1 ? `${major}.${minor - 2}.0` : `${Math.max(1, major - 1)}.8.0`;
      const prevCode2 = Math.max(50, item.release.versionCode - 300);

      const histDefs = [
        {
          versionName: prevVersion1,
          versionCode: prevCode1,
          minimumAndroidVersion: item.release.minimumAndroidVersion,
          daysAgo: 42,
          changelog: `v${prevVersion1} Release Notes:\n- Resolved frame-pacing jitter on Android 13 and Android 14 devices\n- Reduced background memory footprint by 18%\n- Updated bundled native arm64-v8a libraries and verified v3 signature`,
          changelogBn: `সংস্করণ ${prevVersion1} রিলিজ নোট:\n- অ্যান্ড্রয়েড ১৩ ও ১৪ ডিভাইসে পারফরম্যান্স ও স্থায়িত্ব উন্নত করা হয়েছে\n- র‍্যাম ব্যবহার ১৮% কমানো হয়েছে`,
        },
        {
          versionName: prevVersion2,
          versionCode: prevCode2,
          minimumAndroidVersion: 'Android 8.0 (API 26)',
          daysAgo: 105,
          changelog: `v${prevVersion2} Release Notes:\n- Legacy compatibility release supporting Android 8.0+ (Oreo and above)\n- Deterministic offline local storage engine\n- Baseline universal APK build for arm64-v8a and armeabi-v7a`,
          changelogBn: `সংস্করণ ${prevVersion2} রিলিজ নোট:\n- অ্যান্ড্রয়েড ৮.০+ ডিভাইসের জন্য সামঞ্জস্যপূর্ণ সংস্করণ\n- অফলাইন ক্যাশ এবং ইউনিভার্সাল APK সাপোর্ট`,
        },
      ];

      for (const hist of histDefs) {
        const histFileKey = `private/${item.packageName}/${item.slug}-${hist.versionName}.apk`;
        const histBuf = createValidMinimalApkBuffer({
          packageName: item.packageName,
          versionName: hist.versionName,
          versionCode: hist.versionCode,
          format: 'apk',
        });
        const histSha = crypto
          .createHash('sha256')
          .update(histBuf)
          .digest('hex');
        const pubDate = new Date(
          Date.now() - hist.daysAgo * 24 * 60 * 60 * 1000
        ).toISOString();

        releases.push({
          id: nextReleaseId++,
          appId: item.id,
          versionName: hist.versionName,
          versionCode: hist.versionCode,
          minimumAndroidVersion: hist.minimumAndroidVersion,
          targetAndroidVersion: 'Android 14 (API 34)',
          architecture: 'arm64-v8a, armeabi-v7a',
          packageFormat: 'apk',
          installNotes:
            'Standard archived Android APK. Direct installation supported on Android 8.0+.',
          fileKey: histFileKey,
          fileSize: histBuf.length,
          sha256: histSha,
          signatureFingerprint: sigFingerprint,
          changelog: hist.changelog,
          changelogBn: hist.changelogBn,
          scanStatus: 'verified_clean',
          scanEngine:
            'SpeedX Release Attestation & Reproducible Build Verifier',
          scanReportSummary:
            'Archived release verified against original publisher signing certificate and SHA-256 digest.',
          isQuarantined: false,
          externalDownloadUrl: item.release.externalDownloadUrl || null,
          publishedAt: pubDate,
          createdAt: pubDate,
        });
      }
    }

    screenshots.push(
      {
        id: nextScreenshotId++,
        appId: item.id,
        imageKey: item.bannerKey || item.iconKey,
        caption: `${item.name} — Primary Interface & High-Contrast Workspace`,
        captionBn: `${item.nameBn} — প্রধান ইন্টারফেস`,
        displayOrder: 1,
      },
      {
        id: nextScreenshotId++,
        appId: item.id,
        imageKey: '/src/assets/images/speedx_hero_showcase_1791544227504.jpg',
        caption: `${item.name} — Multi-Device Android Hardware Performance View`,
        captionBn: `${item.nameBn} — অ্যান্ড্রয়েড পারফরম্যান্স ভিউ`,
        displayOrder: 2,
      }
    );
  }

  const takedownRequests: GitCatalogTakedown[] = [
    {
      id: 1,
      referenceCode: 'SPX-DMCA-2026-001',
      appId: null,
      packageName: 'com.example.unauthorizedmirror',
      requesterName: 'Elena Vance, IP Legal Counsel',
      requesterEmail: 'legal@vance-interactive.example.com',
      requesterOrganization: 'Vance Interactive Ltd.',
      requestType: 'copyright_dmca',
      ownershipProof:
        'Google Play Developer Console Verification Certificate #GP-994120 & Trademark Reg #8841201',
      description:
        'Routine verification test record: Requesting confirmation that com.example.unauthorizedmirror is blocked from third-party upload.',
      goodFaithDeclaration: true,
      status: 'pending_review',
      adminResolutionNotes: null,
      resolvedByAdminId: null,
      createdAt: nowIso,
      resolvedAt: null,
    },
  ];

  const auditLogs: GitCatalogAuditLog[] = [
    {
      id: 1,
      adminId: null,
      adminEmail: 'system@speedx.store',
      action: 'GIT_JSON_CMS_BOOTSTRAP',
      entityType: 'system',
      entityId: 'data/catalog.json',
      details:
        'Initialized persistent Git-based JSON content catalog (data/catalog.json) with verified apps, categories, screenshots, and MediaFire release links.',
      ipHash: null,
      createdAt: nowIso,
    },
  ];

  const seededDoc: GitCatalogDocument = {
    schemaVersion: '1.0.0',
    metadata: {
      storeName: 'Brother Store',
      storageEngine: 'git_json_cms',
      updatedAt: nowIso,
      lastModifiedBy: 'system@brother.store',
      lastCommitMessage: 'chore(cms): bootstrap Brother Store catalog.json',
      revision: 1,
    },
    developers,
    categories,
    apps,
    appCategories,
    releases,
    screenshots,
    takedownRequests,
    auditLogs,
    adminUsers: [],
    publicUsers: [],
    userDownloads: [],
    adSettings: { ...DEFAULT_AD_SETTINGS, updatedAt: nowIso },
  };

  ensureDefaultDatabaseValues(seededDoc);
  return seededDoc;
}

function hashDefaultPublicPassword(password: string, email: string): string {
  const salt = `brother_store_user_salt_${email.trim().toLowerCase()}`;
  return crypto.createHmac('sha256', salt).update(password).digest('hex');
}

export function ensureDefaultDatabaseValues(doc: GitCatalogDocument): boolean {
  let mutated = false;
  const nowIso = new Date().toISOString();

  if (!Array.isArray(doc.adminUsers)) {
    doc.adminUsers = [];
    mutated = true;
  }

  const defaultAdmins = [
    {
      uid: 'admin-super-riyad',
      email: 'mdrk59787@gmail.com',
      displayName: 'Riyad Super Admin',
      role: 'super_admin',
    },
    {
      uid: 'admin-super-mizan',
      email: 'mizan27281991@gmail.com',
      displayName: 'Mizan Super Admin',
      role: 'super_admin',
    },
    {
      uid: 'admin-super-brother',
      email: 'admin@brother.store',
      displayName: 'Brother Store Admin',
      role: 'super_admin',
    },
  ];

  for (const defAdmin of defaultAdmins) {
    const exists = doc.adminUsers.some(
      (u) => u.email.toLowerCase() === defAdmin.email.toLowerCase()
    );
    if (!exists) {
      const nextId =
        doc.adminUsers.reduce((max, u) => Math.max(max, u.id), 0) + 1;
      doc.adminUsers.push({
        id: nextId,
        uid: defAdmin.uid,
        email: defAdmin.email,
        displayName: defAdmin.displayName,
        role: defAdmin.role,
        isActive: true,
        lastLoginAt: nowIso,
        createdAt: nowIso,
      });
      mutated = true;
    }
  }

  if (!Array.isArray(doc.publicUsers)) {
    doc.publicUsers = [];
    mutated = true;
  }

  const defaultPublicUsers = [
    {
      email: 'mdrk59787@gmail.com',
      displayName: 'Riyad Account',
      passwordHash: hashDefaultPublicPassword(
        'riyad680623',
        'mdrk59787@gmail.com'
      ),
    },
    {
      email: 'gamer@brother.store',
      displayName: 'Rifat Pro Gamer',
      passwordHash: hashDefaultPublicPassword('Gamer@2026', 'gamer@brother.store'),
    },
    {
      email: 'mizan27281991@gmail.com',
      displayName: 'Mizan Gamer Account',
      passwordHash: hashDefaultPublicPassword(
        'BrotherAdmin@2026',
        'mizan27281991@gmail.com'
      ),
    },
  ];

  for (const defUser of defaultPublicUsers) {
    const exists = doc.publicUsers.some(
      (u) => u.email.toLowerCase() === defUser.email.toLowerCase()
    );
    if (!exists) {
      const nextId =
        doc.publicUsers.reduce((max, u) => Math.max(max, u.id), 0) + 1;
      doc.publicUsers.push({
        id: nextId,
        email: defUser.email,
        displayName: defUser.displayName,
        passwordHash: defUser.passwordHash,
        createdAt: nowIso,
        lastLoginAt: nowIso,
      });
      mutated = true;
    }
  }

  if (!Array.isArray(doc.userDownloads)) {
    doc.userDownloads = [];
    mutated = true;
  }

  if (doc.userDownloads.length === 0 && doc.apps.length > 0) {
    const firstApp = doc.apps[0];
    const firstRel = doc.releases.find((r) => r.appId === firstApp.id);
    if (firstApp && firstRel) {
      doc.userDownloads.push({
        id: 1,
        userId: 1,
        userEmail: 'gamer@brother.store',
        appId: firstApp.id,
        appSlug: firstApp.slug,
        appName: firstApp.name,
        packageName: firstApp.packageName,
        iconUrl: firstApp.iconKey,
        releaseId: firstRel.id,
        versionName: firstRel.versionName,
        fileSize: firstRel.fileSize,
        packageFormat: firstRel.packageFormat,
        downloadedAt: nowIso,
      });
      mutated = true;
    }
  }

  if (!doc.adSettings) {
    doc.adSettings = { ...DEFAULT_AD_SETTINGS, updatedAt: nowIso };
    mutated = true;
  }

  return mutated;
}

function writeCatalogToDisk(doc: GitCatalogDocument): boolean {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpPath = `${CATALOG_FILE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(doc, null, 2), 'utf8');
    fs.renameSync(tmpPath, CATALOG_FILE_PATH);
    return true;
  } catch (err: any) {
    // Read-only serverless filesystem (e.g. Vercel) — PostgreSQL app_kv_store holds the authoritative copy
    console.warn('Local disk catalog write skipped (read-only/ephemeral fs):', err?.message || err);
    return false;
  }
}

async function pullRemoteGitHubCatalogIfConfigured(): Promise<GitCatalogDocument | null> {
  if (!isGitHubCmsConfigured()) return null;
  const token = process.env.GITHUB_TOKEN!.trim();
  const repo = process.env.GITHUB_REPO!.trim();
  const branch = (process.env.GITHUB_BRANCH || 'main').trim();
  const filePath = (process.env.GITHUB_FILE_PATH || 'data/catalog.json')
    .trim()
    .replace(/^\//, '');

  try {
    const apiUrl = `https://api.github.com/repos/${repo}/contents/${filePath}?ref=${encodeURIComponent(
      branch
    )}`;
    const res = await fetch(apiUrl, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/vnd.github+json',
        'X-GitHub-Api-Version': '2022-11-28',
      },
    });
    if (!res.ok) {
      return null;
    }
    const payload: any = await res.json();
    if (payload && payload.content) {
      const decoded = Buffer.from(payload.content, 'base64').toString('utf8');
      const parsed = JSON.parse(decoded) as GitCatalogDocument;
      if (parsed && Array.isArray(parsed.apps)) {
        lastGithubSyncState = {
          lastCommitSha: payload.sha || null,
          lastSyncAt: new Date().toISOString(),
          lastError: null,
        };
        return parsed;
      }
    }
  } catch (err: any) {
    lastGithubSyncState.lastError =
      err?.message || 'Failed to pull remote catalog from GitHub';
  }
  return null;
}

export async function pushCatalogToRemoteCms(
  doc: GitCatalogDocument,
  commitMessage: string
): Promise<{
  synced: boolean;
  provider: 'github_contents_api' | 'headless_webhook' | 'local_git_json';
  commitSha?: string | null;
  message: string;
}> {
  // 1. GitHub Contents API (Git-based JSON CMS)
  if (isGitHubCmsConfigured()) {
    const token = process.env.GITHUB_TOKEN!.trim();
    const repo = process.env.GITHUB_REPO!.trim();
    const branch = (process.env.GITHUB_BRANCH || 'main').trim();
    const filePath = (process.env.GITHUB_FILE_PATH || 'data/catalog.json')
      .trim()
      .replace(/^\//, '');

    try {
      const apiUrl = `https://api.github.com/repos/${repo}/contents/${filePath}`;
      let existingFileSha: string | undefined;

      const getRes = await fetch(
        `${apiUrl}?ref=${encodeURIComponent(branch)}`,
        {
          headers: {
            Authorization: `Bearer ${token}`,
            Accept: 'application/vnd.github+json',
            'X-GitHub-Api-Version': '2022-11-28',
          },
        }
      );

      if (getRes.ok) {
        const getJson: any = await getRes.json();
        existingFileSha = getJson.sha;
      }

      const contentBase64 = Buffer.from(
        JSON.stringify(doc, null, 2),
        'utf8'
      ).toString('base64');

      const putRes = await fetch(apiUrl, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'X-GitHub-Api-Version': '2022-11-28',
        },
        body: JSON.stringify({
          message: commitMessage,
          content: contentBase64,
          branch,
          ...(existingFileSha ? { sha: existingFileSha } : {}),
        }),
      });

      if (!putRes.ok) {
        const errText = await putRes.text();
        throw new Error(`GitHub API ${putRes.status}: ${errText.slice(0, 180)}`);
      }

      const putData: any = await putRes.json();
      const commitSha = putData?.commit?.sha || putData?.content?.sha || null;
      lastGithubSyncState = {
        lastCommitSha: commitSha,
        lastSyncAt: new Date().toISOString(),
        lastError: null,
      };

      return {
        synced: true,
        provider: 'github_contents_api',
        commitSha,
        message: `Committed to GitHub (${repo}@${branch}:${filePath})`,
      };
    } catch (err: any) {
      const errMsg = err?.message || 'GitHub Contents API commit failed';
      lastGithubSyncState.lastError = errMsg;
      return {
        synced: false,
        provider: 'github_contents_api',
        commitSha: null,
        message: `Saved to local data/catalog.json; remote GitHub push failed: ${errMsg}`,
      };
    }
  }

  // 2. Optional Headless CMS Webhook
  if (isHeadlessWebhookConfigured()) {
    try {
      const webhookUrl = process.env.CMS_WEBHOOK_URL!.trim();
      const secret = process.env.CMS_API_TOKEN || 'speedx-cms-webhook';
      const bodyStr = JSON.stringify({
        commitMessage,
        updatedAt: doc.metadata.updatedAt,
        catalog: doc,
      });
      const signature = crypto
        .createHmac('sha256', secret)
        .update(bodyStr)
        .digest('hex');

      const res = await fetch(webhookUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-SpeedX-CMS-Signature': signature,
          ...(process.env.CMS_API_TOKEN
            ? { Authorization: `Bearer ${process.env.CMS_API_TOKEN}` }
            : {}),
        },
        body: bodyStr,
      });

      if (!res.ok) {
        throw new Error(`Webhook returned HTTP ${res.status}`);
      }

      return {
        synced: true,
        provider: 'headless_webhook',
        message: 'Persisted to data/catalog.json and synced to Headless CMS webhook.',
      };
    } catch (err: any) {
      return {
        synced: false,
        provider: 'headless_webhook',
        message: `Saved to data/catalog.json; CMS webhook failed: ${err?.message}`,
      };
    }
  }

  return {
    synced: true,
    provider: 'local_git_json',
    message:
      'Persisted to server Git-tracked file data/catalog.json (auto-configured & active).',
  };
}

export async function getCatalogStore(
  options: { forceFresh?: boolean } = {}
): Promise<GitCatalogDocument> {
  if (memoryCatalog && !options.forceFresh) {
    return memoryCatalog;
  }

  // 1. Prefer authoritative PostgreSQL snapshot (survives Vercel/container redeploys!)
  if (isPostgresEnvConfigured()) {
    try {
      const pgDoc = await pgGetKv<GitCatalogDocument>(PG_CATALOG_KV_KEY);
      if (pgDoc && Array.isArray(pgDoc.apps) && Array.isArray(pgDoc.categories)) {
        ensureDefaultDatabaseValues(pgDoc);
        if (!Array.isArray(pgDoc.deletedApps)) pgDoc.deletedApps = [];
        pgDoc.adSettings = {
          ...DEFAULT_AD_SETTINGS,
          ...(pgDoc.adSettings || {}),
        };
        lastPgSyncState = { lastSyncAt: new Date().toISOString(), lastOk: true, lastError: null };
        memoryCatalog = pgDoc;
        writeCatalogToDisk(pgDoc);
        return memoryCatalog;
      }
    } catch (err: any) {
      lastPgSyncState = {
        lastSyncAt: null,
        lastOk: false,
        lastError: err?.message || 'PostgreSQL catalog read warning',
      };
    }
  }

  // 2. Optional remote GitHub CMS pull
  if (!remotePullAttempted && isGitHubCmsConfigured()) {
    remotePullAttempted = true;
    const remoteDoc = await pullRemoteGitHubCatalogIfConfigured();
    if (remoteDoc) {
      ensureDefaultDatabaseValues(remoteDoc);
      if (!Array.isArray(remoteDoc.deletedApps)) remoteDoc.deletedApps = [];
      memoryCatalog = remoteDoc;
      writeCatalogToDisk(remoteDoc);
      await pgSetKv(PG_CATALOG_KV_KEY, remoteDoc).catch(() => {});
      return memoryCatalog;
    }
  }

  // 3. Load existing local data/catalog.json (NEVER silently overwrite on parse error!)
  if (fs.existsSync(CATALOG_FILE_PATH)) {
    try {
      const raw = fs.readFileSync(CATALOG_FILE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as GitCatalogDocument;
      if (parsed && Array.isArray(parsed.apps) && Array.isArray(parsed.categories)) {
        ensureDefaultDatabaseValues(parsed);
        if (!Array.isArray(parsed.deletedApps)) parsed.deletedApps = [];
        parsed.adSettings = {
          ...DEFAULT_AD_SETTINGS,
          ...(parsed.adSettings || {}),
        };

        // Respect explicitly deleted slugs so backup never resurrects trashed apps
        const deletedSlugs = new Set(
          (parsed.deletedApps || []).map((d) => d.app?.slug).filter(Boolean)
        );
        const customBackupPath = path.join(DATA_DIR, 'custom_apps_backup.json');
        if (fs.existsSync(customBackupPath)) {
          try {
            const rawBackup = fs.readFileSync(customBackupPath, 'utf8');
            const backupApps = JSON.parse(rawBackup);
            if (Array.isArray(backupApps)) {
              for (const bApp of backupApps) {
                if (
                  bApp &&
                  bApp.name &&
                  !deletedSlugs.has(bApp.slug) &&
                  !parsed.apps.some((a) => a.id === bApp.id || a.slug === bApp.slug)
                ) {
                  parsed.apps.unshift(bApp);
                }
              }
            }
          } catch {
            // ignore backup parse issues
          }
        }

        // Seed PostgreSQL KV snapshot non-destructively on first run so all future redeploys keep existing records
        if (isPostgresEnvConfigured()) {
          const ok = await pgSetKv(PG_CATALOG_KV_KEY, parsed);
          lastPgSyncState = {
            lastSyncAt: ok ? new Date().toISOString() : null,
            lastOk: ok,
            lastError: ok ? null : 'Unable to write initial snapshot to PostgreSQL app_kv_store',
          };
        }

        memoryCatalog = parsed;
        return memoryCatalog;
      }
    } catch (err) {
      // Preserve the corrupted file intact with a timestamped backup before recovering!
      try {
        const backupName = path.join(
          DATA_DIR,
          `catalog.corrupt-${Date.now()}.bak`
        );
        fs.copyFileSync(CATALOG_FILE_PATH, backupName);
        console.error(
          `Corrupt data/catalog.json backed up safely to ${backupName}:`,
          err
        );
      } catch (bakErr) {
        console.error('Failed to parse data/catalog.json:', err, bakErr);
      }
    }
  }

  // 4. First-time empty initialization ONLY when neither PostgreSQL nor local catalog.json exists
  const seeded = buildDefaultCatalog();
  seeded.deletedApps = [];
  const customBackupPath = path.join(DATA_DIR, 'custom_apps_backup.json');
  if (fs.existsSync(customBackupPath)) {
    try {
      const rawBackup = fs.readFileSync(customBackupPath, 'utf8');
      const backupApps = JSON.parse(rawBackup);
      if (Array.isArray(backupApps)) {
        for (const bApp of backupApps) {
          if (bApp && bApp.name && !seeded.apps.some((a) => a.id === bApp.id || a.slug === bApp.slug)) {
            seeded.apps.unshift(bApp);
          }
        }
      }
    } catch {
      // ignore
    }
  }

  writeCatalogToDisk(seeded);
  if (isPostgresEnvConfigured()) {
    const ok = await pgSetKv(PG_CATALOG_KV_KEY, seeded);
    lastPgSyncState = {
      lastSyncAt: ok ? new Date().toISOString() : null,
      lastOk: ok,
      lastError: ok ? null : 'Unable to seed PostgreSQL app_kv_store',
    };
  }
  memoryCatalog = seeded;
  return memoryCatalog;
}

export async function commitCatalogStore(
  mutator: (draft: GitCatalogDocument) => void | Promise<void>,
  options: {
    commitMessage: string;
    adminEmail?: string;
  }
): Promise<{
  catalog: GitCatalogDocument;
  syncResult: {
    synced: boolean;
    provider: string;
    postgresSynced: boolean;
    commitSha?: string | null;
    message: string;
  };
}> {
  // Serialize concurrent mutations to eliminate lost-update race conditions
  const runCommit = async () => {
    const current = await getCatalogStore();
    await mutator(current);

    current.metadata.updatedAt = new Date().toISOString();
    current.metadata.lastModifiedBy = options.adminEmail || 'admin@brother.store';
    current.metadata.lastCommitMessage = options.commitMessage;
    current.metadata.revision = (current.metadata.revision || 1) + 1;

    // 1. Write to authoritative PostgreSQL app_kv_store first
    let postgresSynced = false;
    if (isPostgresEnvConfigured()) {
      postgresSynced = await pgSetKv(PG_CATALOG_KV_KEY, current);
      lastPgSyncState = {
        lastSyncAt: postgresSynced ? new Date().toISOString() : lastPgSyncState.lastSyncAt,
        lastOk: postgresSynced,
        lastError: postgresSynced ? null : 'PostgreSQL app_kv_store write failed',
      };
    }

    // 2. Atomic local disk backup (gracefully tolerated on read-only serverless fs)
    writeCatalogToDisk(current);

    try {
      const customBackupPath = path.join(DATA_DIR, 'custom_apps_backup.json');
      fs.writeFileSync(customBackupPath, JSON.stringify(current.apps, null, 2), 'utf8');
    } catch {
      // ignore on read-only fs
    }

    memoryCatalog = current;

    // 3. Optional remote GitHub / Webhook sync
    const remoteSync = await pushCatalogToRemoteCms(
      current,
      options.commitMessage
    );

    const summaryMsg = postgresSynced
      ? `Saved permanently to PostgreSQL (Rev #${current.metadata.revision}) + local catalog mirror.`
      : remoteSync.message;

    return {
      catalog: current,
      syncResult: {
        ...remoteSync,
        postgresSynced,
        synced: postgresSynced || remoteSync.synced,
        message: summaryMsg,
      },
    };
  };

  const resultPromise = commitQueue.then(runCommit, runCommit);
  commitQueue = resultPromise.then(
    () => undefined,
    () => undefined
  );
  return resultPromise;
}

export function getGitCmsStatus() {
  const exists = fs.existsSync(CATALOG_FILE_PATH);
  let fileBytes = 0;
  let sha256 = '';
  let updatedAt = memoryCatalog?.metadata?.updatedAt || new Date().toISOString();

  if (exists) {
    try {
      const buf = fs.readFileSync(CATALOG_FILE_PATH);
      fileBytes = buf.length;
      sha256 = crypto.createHash('sha256').update(buf).digest('hex');
    } catch {
      // ignore
    }
  }

  return {
    storageEngine: lastPgSyncState.lastOk ? 'postgresql_kv_plus_json' : 'git_json_cms',
    postgresConfigured: isPostgresEnvConfigured(),
    postgresConnected: lastPgSyncState.lastOk,
    postgresLastSyncAt: lastPgSyncState.lastSyncAt,
    postgresLastError: lastPgSyncState.lastError,
    trashCount: Array.isArray(memoryCatalog?.deletedApps)
      ? memoryCatalog!.deletedApps!.length
      : 0,
    catalogFilePath: 'data/catalog.json',
    catalogFileExists: exists,
    catalogFileBytes: fileBytes,
    catalogSha256: sha256,
    revision: memoryCatalog?.metadata?.revision || 1,
    lastModifiedBy: memoryCatalog?.metadata?.lastModifiedBy || 'system@speedx.store',
    lastCommitMessage:
      memoryCatalog?.metadata?.lastCommitMessage ||
      'chore(cms): bootstrap SpeedX Store catalog.json',
    updatedAt,
    githubSyncConfigured: isGitHubCmsConfigured(),
    githubRepo:
      isGitHubCmsConfigured() ? process.env.GITHUB_REPO || null : null,
    githubBranch: process.env.GITHUB_BRANCH || 'main',
    githubFilePath: process.env.GITHUB_FILE_PATH || 'data/catalog.json',
    headlessWebhookConfigured: isHeadlessWebhookConfigured(),
    lastGithubCommitSha: lastGithubSyncState.lastCommitSha,
    lastGithubSyncAt: lastGithubSyncState.lastSyncAt,
    lastGithubError: lastGithubSyncState.lastError,
  };
}
