export interface StaticDeveloper {
  id: number;
  slug: string;
  name: string;
  nameBn: string;
  websiteUrl: string;
  supportEmail: string;
  verifiedPublisher: boolean;
  authorizationStatus: string;
  bio: string;
  bioBn: string;
  country: string;
  createdAt: string;
}

export interface StaticCategory {
  id: number;
  slug: string;
  name: string;
  nameBn: string;
  description: string;
  descriptionBn: string;
  categoryType: 'app' | 'game';
  iconName: string;
  displayOrder: number;
  createdAt: string;
}

export interface StaticRelease {
  id: number;
  appId: number;
  versionName: string;
  versionCode: number;
  minimumAndroidVersion: string;
  targetAndroidVersion: string;
  architecture: string;
  packageFormat: 'apk' | 'xapk_split';
  installNotes: string;
  fileKey: string;
  fileSize: number;
  sha256: string;
  signatureFingerprint: string;
  changelog: string;
  changelogBn: string;
  scanStatus: 'verified_clean' | 'unverified_warning' | 'quarantined_pending';
  scanEngine: string;
  scanReportSummary: string;
  isQuarantined: boolean;
  externalDownloadUrl: string | null;
  publishedAt: string | null;
  createdAt: string;
}

export interface StaticScreenshot {
  id: number;
  appId: number;
  imageKey: string;
  caption: string;
  captionBn: string;
  displayOrder: number;
}

export interface StaticAppCategory {
  appId: number;
  categoryId: number;
  isPrimary: boolean;
}

export interface StaticApp {
  id: number;
  slug: string;
  name: string;
  nameBn: string;
  packageName: string;
  developerId: number;
  appType: 'app' | 'game';
  shortDescription: string;
  shortDescriptionBn: string;
  description: string;
  descriptionBn: string;
  iconKey: string;
  bannerKey: string;
  status: 'published' | 'draft' | 'unpublished';
  sourceType: string;
  sourceUrl: string;
  redistributionAuthorized: boolean;
  licenseType: string;
  isFeatured: boolean;
  downloadCount: number;
  verifiedRating: string | null;
  verifiedRatingCount: number;
  ageRating: string;
  languages: string;
  permissionsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface StaticTakedown {
  id: number;
  referenceCode: string;
  appId: number | null;
  packageName: string;
  requesterName: string;
  requesterEmail: string;
  requesterOrganization: string;
  requestType: string;
  ownershipProof: string;
  description: string;
  goodFaithDeclaration: boolean;
  status: string;
  adminResolutionNotes: string | null;
  createdAt: string;
  resolvedAt: string | null;
}

export interface MonetagAdSettings {
  enabled: boolean;
  antiAdBlockEnabled: boolean;
  providerName: string;
  monetagZoneId: string;
  monetagDirectLink: string;
  monetagInPagePushZoneId: string;
  customHeadScript: string;
  requiredAdsPerDownload: number;
  adCountdownSeconds: number;
  popupEnabled: boolean;
  popupIntervalSeconds: number;
  bannerAdTitle: string;
  bannerAdSubtitle: string;
  bannerAdCtaText: string;
  updatedAt: string;
}

export interface StaticCatalogStore {
  developers: StaticDeveloper[];
  categories: StaticCategory[];
  apps: StaticApp[];
  appCategories: StaticAppCategory[];
  releases: StaticRelease[];
  screenshots: StaticScreenshot[];
  takedownRequests: StaticTakedown[];
  adSettings: MonetagAdSettings;
}

const NOW_ISO = '2026-10-12T00:00:00.000Z';

export const DEFAULT_STATIC_AD_SETTINGS: MonetagAdSettings = {
  enabled: true,
  antiAdBlockEnabled: true,
  providerName: 'Brother Store Ad Network',
  monetagZoneId: '12087963',
  monetagDirectLink: 'https://3nbf4.com/',
  monetagInPagePushZoneId: '12076759',
  customHeadScript: '',
  requiredAdsPerDownload: 2,
  adCountdownSeconds: 20,
  popupEnabled: true,
  popupIntervalSeconds: 45,
  bannerAdTitle: 'Brother Store Featured Partner',
  bannerAdSubtitle:
    'Complete quick ad verification to unlock full-speed Android APK & XAPK installation.',
  bannerAdCtaText: 'Open Offer',
  updatedAt: NOW_ISO,
};

function generateDeterministicHex(seed: string, length: number): string {
  let hash = 2166136261;
  let result = '';
  let idx = 0;
  while (result.length < length) {
    const ch = seed.charCodeAt(idx % seed.length) ^ (idx * 31);
    hash ^= ch;
    hash = Math.imul(hash, 16777619);
    result += (hash >>> 0).toString(16).padStart(8, '0');
    idx++;
  }
  return result.slice(0, length);
}

function buildInitialStaticCatalog(): StaticCatalogStore {
  const developers: StaticDeveloper[] = [
    {
      id: 1,
      slug: 'speedx-labs',
      name: 'Brother Store Labs',
      nameBn: 'ব্রাদার স্টোর ল্যাবস',
      websiteUrl: 'https://brother.store/developer/speedx-labs',
      supportEmail: 'engineering@brother.store',
      verifiedPublisher: true,
      authorizationStatus: 'owned',
      bio: 'First-party Android systems engineering team at Brother Store building open package verification utilities, split APK installers, and hardware diagnostics.',
      bioBn:
        'ব্রাদার স্টোরের নিজস্ব অ্যান্ড্রয়েড সিস্টেম ইঞ্জিনিয়ারিং টিম যা প্যাকেজ ভেরিফিকেশন টুল এবং স্প্লিট এপিকে ইনস্টলার তৈরি করে।',
      country: 'Singapore',
      createdAt: NOW_ISO,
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
      createdAt: NOW_ISO,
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
      createdAt: NOW_ISO,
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
      createdAt: NOW_ISO,
    },
  ];

  const categories: StaticCategory[] = [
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
      createdAt: NOW_ISO,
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
      createdAt: NOW_ISO,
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
      createdAt: NOW_ISO,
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
      createdAt: NOW_ISO,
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
      createdAt: NOW_ISO,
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
      createdAt: NOW_ISO,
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
      createdAt: NOW_ISO,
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
      createdAt: NOW_ISO,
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
      sourceUrl:
        'https://www.mediafire.com/file/aether-chronicles-monolith-2.4.0.xapk/file',
      redistributionAuthorized: true,
      licenseType:
        'Authorized Partner Distribution (Signed Agreement #AF-2026-09)',
      isFeatured: true,
      downloadCount: 148920,
      verifiedRating: '4.88',
      verifiedRatingCount: 3420,
      ageRating: 'Teen (13+)',
      languages: 'English, বাংলা, 日本語, 한국어 + 68 more',
      permissionsCount: 14,
      fileSizeBytes: 648 * 1024 * 1024,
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
      languages: 'English, বাংলা, Deutsch, Français + 45 more',
      permissionsCount: 11,
      fileSizeBytes: 84 * 1024 * 1024,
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
        'VectorCAD Pro Pocket is a first-party engineering utility built by Brother Store Labs for mechanical engineers, industrial designers, and 3D printing enthusiasts.\n\nInspect complex multi-part assemblies offline, measure tolerances down to 0.001mm, and export watertight manifold meshes.\n\n• Native import/export for STEP (.stp), IGES (.igs), STL, and DXF\n• Stylus pressure and tilt support for precision constraint sketching\n• Offline execution with zero cloud telemetry or forced account sign-in',
      descriptionBn:
        'ভেক্টরক্যাড প্রো পকেট হলো মেকানিক্যাল ইঞ্জিনিয়ার এবং ৩ডি প্রিন্টিং ডিজাইনারদের জন্য নির্মিত একটি ৩ডি ক্যাড অ্যাপ।\n\n• STEP, IGES, STL এবং DXF ফাইল ইমপোর্ট/এক্সপোর্ট\n• স্টাইলাস পেন সাপোর্ট\n• সম্পূর্ণ অফলাইন এবং নিরাপদ',
      iconKey: '/src/assets/images/app_vector_cad_mobile_1791544271836.jpg',
      bannerKey: '/src/assets/images/app_vector_cad_mobile_1791544271836.jpg',
      status: 'published' as const,
      sourceType: 'first_party',
      sourceUrl:
        'https://www.mediafire.com/file/vectorcad-pro-pocket-3.8.0.apk/file',
      redistributionAuthorized: true,
      licenseType: 'Brother Store First-Party Free License',
      isFeatured: true,
      downloadCount: 67310,
      verifiedRating: '4.85',
      verifiedRatingCount: 1120,
      ageRating: 'Everyone',
      languages: 'English, বাংলা + 72 more',
      permissionsCount: 8,
      fileSizeBytes: 56 * 1024 * 1024,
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
      name: 'Brother Package Inspector & SAI',
      nameBn: 'ব্রাদার প্যাকেজ ইন্সপেক্টর ও ইনস্টলার',
      packageName: 'store.brother.inspector',
      developerId: 1,
      appType: 'app' as const,
      shortDescription:
        'Official Brother Store utility to verify APK v2/v3 signatures, compute SHA-256 hashes, and install Split APKs (.xapk).',
      shortDescriptionBn:
        'এপিকে সিগনেচার, SHA-256 হ্যাশ যাচাই এবং স্প্লিট এপিকে (.xapk) ইনস্টল করার অফিসিয়াল টুল।',
      description:
        'Brother Package Inspector is our flagship open-auditable security companion for Android devices.\n\nBefore installing any package from any source, verify its cryptographic SHA-256 digest, inspect declared AndroidManifest permissions, verify APK Signature Scheme v2/v3/v4 certificates, and cleanly install modular Split APK (.xapk / .apks) archives using the standard Android PackageInstaller Session API.\n\n• Zero root required; uses standard Android PackageInstaller APIs\n• Local SHA-256 & MD5 checksum verifier\n• Highlights dangerous permissions before installation',
      descriptionBn:
        'ব্রাদার প্যাকেজ ইন্সপেক্টর হলো অ্যান্ড্রয়েড ডিভাইসের নিরাপত্তার জন্য আমাদের অফিসিয়াল ইউটিলিটি অ্যাপ। যেকোনো এপিকে ইনস্টল করার আগে এর SHA-256 হ্যাশ ও সিগনেচার যাচাই করুন এবং সহজেই স্প্লিট এপিকে (.xapk) ইনস্টল করুন।',
      iconKey: '/src/assets/images/speedx_hero_showcase_1791544227504.jpg',
      bannerKey: '/src/assets/images/speedx_hero_showcase_1791544227504.jpg',
      status: 'published' as const,
      sourceType: 'first_party',
      sourceUrl:
        'https://www.mediafire.com/file/speedx-package-inspector-1.9.4.apk/file',
      redistributionAuthorized: true,
      licenseType: 'Apache-2.0 / Brother Store Open Utility',
      isFeatured: true,
      downloadCount: 215840,
      verifiedRating: '4.96',
      verifiedRatingCount: 5240,
      ageRating: 'Everyone',
      languages: 'English, বাংলা + 72 more',
      permissionsCount: 9,
      fileSizeBytes: 18 * 1024 * 1024,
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
      sourceUrl:
        'https://www.mediafire.com/file/sentinel-firewall-dns-5.0.1.apk/file',
      redistributionAuthorized: true,
      licenseType: 'GPL-3.0 Reproducible Build',
      isFeatured: false,
      downloadCount: 112600,
      verifiedRating: '4.91',
      verifiedRatingCount: 2780,
      ageRating: 'Everyone',
      languages: 'English, বাংলা + 54 more',
      permissionsCount: 7,
      fileSizeBytes: 24 * 1024 * 1024,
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
      sourceUrl:
        'https://www.mediafire.com/file/apex-telemetry-gt-1.6.2.apk/file',
      redistributionAuthorized: true,
      licenseType: 'Authorized Partner Redistribution',
      isFeatured: false,
      downloadCount: 84300,
      verifiedRating: '4.79',
      verifiedRatingCount: 1640,
      ageRating: 'Everyone',
      languages: 'English, বাংলা + 38 more',
      permissionsCount: 12,
      fileSizeBytes: 412 * 1024 * 1024,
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
      languages: 'English, বাংলা + 30 more',
      permissionsCount: 10,
      fileSizeBytes: 195 * 1024 * 1024,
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
      sourceUrl:
        'https://www.mediafire.com/file/quantum-hex-puzzle-2.1.0.apk/file',
      redistributionAuthorized: true,
      licenseType: 'MIT Open Source License',
      isFeatured: false,
      downloadCount: 41800,
      verifiedRating: '4.94',
      verifiedRatingCount: 870,
      ageRating: 'Everyone',
      languages: 'English, বাংলা + 60 more',
      permissionsCount: 5,
      fileSizeBytes: 32 * 1024 * 1024,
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
      name: 'Brother Thermal & GPU Benchmark (Draft Preview)',
      nameBn: 'ব্রাদার থার্মাল ও জিপিইউ বেঞ্চমার্ক (ড্রাফট)',
      packageName: 'store.brother.benchmark',
      developerId: 1,
      appType: 'app' as const,
      shortDescription:
        'Upcoming sustained Vulkan ray-tracing stress test and battery discharge profiler (Unpublished Draft).',
      shortDescriptionBn:
        'আসন্ন ভলকান রে-ট্রেসিং এবং ব্যাটারি প্রোফাইলার অ্যাপ (অপ্রকাশিত ড্রাফট)।',
      description:
        'Internal pre-release draft of Brother Thermal & GPU Benchmark. Used to verify that unpublished draft applications remain private until explicitly published in the studio.',
      descriptionBn:
        'ব্রাদার থার্মাল এবং জিপিইউ বেঞ্চমার্কের অভ্যন্তরীণ প্রাক-প্রকাশনা ড্রাফট।',
      iconKey: '/src/assets/images/speedx_hero_showcase_1791544227504.jpg',
      bannerKey: '/src/assets/images/speedx_hero_showcase_1791544227504.jpg',
      status: 'draft' as const,
      sourceType: 'first_party',
      sourceUrl:
        'https://www.mediafire.com/file/speedx-benchmark-0.9.0-rc1.apk/file',
      redistributionAuthorized: true,
      licenseType: 'Brother Store Internal Draft',
      isFeatured: false,
      downloadCount: 0,
      verifiedRating: null,
      verifiedRatingCount: 0,
      ageRating: 'Everyone',
      languages: 'English, বাংলা',
      permissionsCount: 6,
      fileSizeBytes: 28 * 1024 * 1024,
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

  const apps: StaticApp[] = [];
  const appCategories: StaticAppCategory[] = [];
  const releases: StaticRelease[] = [];
  const screenshots: StaticScreenshot[] = [];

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
      languages: item.languages,
      permissionsCount: item.permissionsCount,
      createdAt: NOW_ISO,
      updatedAt: NOW_ISO,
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
    const fileKey = `static/${item.packageName}/${item.slug}-${item.release.versionName}.${ext}`;
    const sha256 = generateDeterministicHex(
      `${item.packageName}:${item.release.versionName}`,
      64
    );
    const sigRaw = generateDeterministicHex(
      `cert:${item.packageName}`,
      32
    ).toUpperCase();
    const sigFingerprint = sigRaw.match(/.{1,2}/g)?.join(':') || '';

    const installNotes =
      item.release.packageFormat === 'xapk_split'
        ? 'Split APK Archive (.xapk). Contains base APK + arm64-v8a configuration split. Install using Brother Package Inspector or any Split APK Installer (SAI).'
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
      fileSize: item.fileSizeBytes,
      sha256,
      signatureFingerprint: sigFingerprint,
      changelog: item.release.changelog,
      changelogBn: item.release.changelogBn,
      scanStatus:
        item.status === 'published' ? 'verified_clean' : 'quarantined_pending',
      scanEngine:
        item.status === 'published'
          ? 'Brother Release Attestation & Reproducible Build Verifier'
          : 'Quarantine Hold',
      scanReportSummary:
        item.status === 'published'
          ? 'Publisher cryptographic signature & reproducible build digest verified against official developer manifest.'
          : 'Pending review in studio.',
      isQuarantined: item.status !== 'published',
      externalDownloadUrl: item.release.externalDownloadUrl || null,
      publishedAt: item.status === 'published' ? NOW_ISO : null,
      createdAt: NOW_ISO,
    });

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
          publishedAt: '2026-08-28T10:00:00.000Z',
          changelog: `v${prevVersion1} Release Notes:\n- Resolved frame-pacing jitter on Android 13 and Android 14 devices\n- Reduced background memory footprint by 18%\n- Updated bundled native arm64-v8a libraries and verified v3 signature`,
          changelogBn: `সংস্করণ ${prevVersion1} রিলিজ নোট:\n- অ্যান্ড্রয়েড ১৩ ও ১৪ ডিভাইসে পারফরম্যান্স ও স্থায়িত্ব উন্নত করা হয়েছে\n- র‍্যাম ব্যবহার ১৮% কমানো হয়েছে`,
        },
        {
          versionName: prevVersion2,
          versionCode: prevCode2,
          minimumAndroidVersion: 'Android 8.0 (API 26)',
          publishedAt: '2026-06-15T10:00:00.000Z',
          changelog: `v${prevVersion2} Release Notes:\n- Legacy compatibility release supporting Android 8.0+ (Oreo and above)\n- Deterministic offline local storage engine\n- Baseline universal APK build for arm64-v8a and armeabi-v7a`,
          changelogBn: `সংস্করণ ${prevVersion2} রিলিজ নোট:\n- অ্যান্ড্রয়েড ৮.০+ ডিভাইসের জন্য সামঞ্জস্যপূর্ণ সংস্করণ\n- অফলাইন ক্যাশ এবং ইউনিভার্সাল APK সাপোর্ট`,
        },
      ];

      for (const hist of histDefs) {
        const histSha = generateDeterministicHex(
          `${item.packageName}:${hist.versionName}`,
          64
        );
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
          fileKey: `static/${item.packageName}/${item.slug}-${hist.versionName}.apk`,
          fileSize: Math.round(item.fileSizeBytes * 0.92),
          sha256: histSha,
          signatureFingerprint: sigFingerprint,
          changelog: hist.changelog,
          changelogBn: hist.changelogBn,
          scanStatus: 'verified_clean',
          scanEngine:
            'Brother Release Attestation & Reproducible Build Verifier',
          scanReportSummary:
            'Archived release verified against original publisher signing certificate and SHA-256 digest.',
          isQuarantined: false,
          externalDownloadUrl: item.release.externalDownloadUrl || null,
          publishedAt: hist.publishedAt,
          createdAt: hist.publishedAt,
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

  return {
    developers,
    categories,
    apps,
    appCategories,
    releases,
    screenshots,
    takedownRequests: [
      {
        id: 1,
        referenceCode: 'BS-DMCA-2026-001',
        appId: null,
        packageName: 'com.example.unauthorizedmirror',
        requesterName: 'Elena Vance, IP Legal Counsel',
        requesterEmail: 'legal@vance-interactive.example.com',
        requesterOrganization: 'Vance Interactive Ltd.',
        requestType: 'copyright_dmca',
        ownershipProof:
          'Google Play Developer Console Verification Certificate #GP-994120 & Trademark Reg #8841201',
        description:
          'Routine verification record: Confirming that com.example.unauthorizedmirror is blocked from third-party redistribution.',
        goodFaithDeclaration: true,
        status: 'pending_review',
        adminResolutionNotes: null,
        createdAt: NOW_ISO,
        resolvedAt: null,
      },
    ],
    adSettings: { ...DEFAULT_STATIC_AD_SETTINGS },
  };
}

export const INITIAL_STATIC_CATALOG: StaticCatalogStore =
  buildInitialStaticCatalog();

// =========================================================
// STATIC QUERY HELPERS (Pure Frontend — Zero Backend Calls)
// =========================================================

function getLatestActiveRelease(
  store: StaticCatalogStore,
  appId: number
): StaticRelease | undefined {
  const candidates = store.releases
    .filter((r) => r.appId === appId && !r.isQuarantined)
    .sort((a, b) => {
      if (b.versionCode !== a.versionCode) return b.versionCode - a.versionCode;
      return b.id - a.id;
    });
  return candidates[0];
}

function getLatestAnyRelease(
  store: StaticCatalogStore,
  appId: number
): StaticRelease | undefined {
  const candidates = store.releases
    .filter((r) => r.appId === appId)
    .sort((a, b) => {
      if (b.versionCode !== a.versionCode) return b.versionCode - a.versionCode;
      return b.id - a.id;
    });
  return candidates[0];
}

export function queryStaticPublicApps(
  store: StaticCatalogStore,
  filters: {
    search?: string;
    categorySlug?: string;
    appType?: string;
    sort?: string;
    featuredOnly?: boolean;
    limit?: number;
  }
) {
  const devMap = new Map(store.developers.map((d) => [d.id, d]));
  const catMap = new Map(store.categories.map((c) => [c.id, c]));

  let results = store.apps
    .filter((app) => app.status === 'published' && app.redistributionAuthorized)
    .map((app) => {
      const dev = devMap.get(app.developerId);
      const latestRelease = getLatestActiveRelease(store, app.id);
      const links = store.appCategories.filter((ac) => ac.appId === app.id);
      const cats = links
        .map((l) => {
          const c = catMap.get(l.categoryId);
          return c ? { ...c, isPrimary: l.isPrimary } : null;
        })
        .filter(Boolean) as Array<StaticCategory & { isPrimary: boolean }>;

      return {
        id: app.id,
        slug: app.slug,
        name: app.name,
        nameBn: app.nameBn,
        packageName: app.packageName,
        appType: app.appType,
        shortDescription: app.shortDescription,
        shortDescriptionBn: app.shortDescriptionBn,
        iconKey: app.iconKey,
        bannerKey: app.bannerKey,
        sourceType: app.sourceType,
        isFeatured: app.isFeatured,
        downloadCount: app.downloadCount,
        verifiedRating: app.verifiedRating,
        verifiedRatingCount: app.verifiedRatingCount,
        ageRating: app.ageRating,
        updatedAt: app.updatedAt,
        createdAt: app.createdAt,
        developerName: dev?.name || 'Brother Store Publisher',
        developerNameBn: dev?.nameBn || dev?.name || 'ব্রাদার স্টোর পাবলিশার',
        developerSlug: dev?.slug || 'speedx-labs',
        verifiedPublisher: dev?.verifiedPublisher ?? true,
        categories: cats,
        primaryCategory: cats.find((c) => c.isPrimary) || cats[0] || null,
        latestRelease: latestRelease
          ? {
              id: latestRelease.id,
              versionName: latestRelease.versionName,
              versionCode: latestRelease.versionCode,
              fileSize: latestRelease.fileSize,
              sha256: latestRelease.sha256,
              packageFormat: latestRelease.packageFormat,
              minimumAndroidVersion: latestRelease.minimumAndroidVersion,
              scanStatus: latestRelease.scanStatus,
              externalDownloadUrl: latestRelease.externalDownloadUrl || null,
              publishedAt: latestRelease.publishedAt,
            }
          : null,
      };
    });

  if (filters.appType && (filters.appType === 'app' || filters.appType === 'game')) {
    results = results.filter((a) => a.appType === filters.appType);
  }

  if (filters.featuredOnly) {
    results = results.filter((a) => a.isFeatured);
  }

  if (filters.categorySlug) {
    results = results.filter((a) =>
      a.categories.some((c) => c.slug === filters.categorySlug)
    );
  }

  if (filters.search && filters.search.trim()) {
    const q = filters.search.trim().toLowerCase();
    results = results.filter((a) => {
      const catMatch = a.categories.some(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          (c.nameBn && c.nameBn.toLowerCase().includes(q))
      );
      return (
        a.name.toLowerCase().includes(q) ||
        (a.nameBn && a.nameBn.toLowerCase().includes(q)) ||
        a.packageName.toLowerCase().includes(q) ||
        a.developerName.toLowerCase().includes(q) ||
        a.shortDescription.toLowerCase().includes(q) ||
        catMatch
      );
    });
  }

  switch (filters.sort) {
    case 'newest':
      results.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      break;
    case 'updated':
      results.sort(
        (a, b) =>
          new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
      );
      break;
    case 'alphabetical':
      results.sort((a, b) => a.name.localeCompare(b.name));
      break;
    case 'downloads':
    default:
      results.sort((a, b) => b.downloadCount - a.downloadCount);
      break;
  }

  if (filters.limit && filters.limit > 0) {
    results = results.slice(0, filters.limit);
  }

  return results;
}

export function queryStaticSearchSuggestions(
  store: StaticCatalogStore,
  query: string
) {
  if (!query || query.trim().length < 1) return [];
  return queryStaticPublicApps(store, { search: query, limit: 6 }).map((a) => ({
    slug: a.slug,
    name: a.name,
    nameBn: a.nameBn,
    packageName: a.packageName,
    appType: a.appType,
    iconKey: a.iconKey,
    developerName: a.developerName,
    versionName: a.latestRelease?.versionName || '1.0.0',
  }));
}

export function queryStaticAppDetailBySlug(
  store: StaticCatalogStore,
  slug: string
) {
  const app = store.apps.find(
    (a) =>
      a.slug === slug && a.status === 'published' && a.redistributionAuthorized
  );
  if (!app) return null;

  const dev = store.developers.find((d) => d.id === app.developerId);
  const catMap = new Map(store.categories.map((c) => [c.id, c]));
  const categories = store.appCategories
    .filter((ac) => ac.appId === app.id)
    .map((ac) => {
      const c = catMap.get(ac.categoryId);
      return c ? { ...c, isPrimary: ac.isPrimary } : null;
    })
    .filter(Boolean) as Array<StaticCategory & { isPrimary: boolean }>;

  const releases = store.releases
    .filter((r) => r.appId === app.id && !r.isQuarantined)
    .sort((a, b) => {
      if (b.versionCode !== a.versionCode) return b.versionCode - a.versionCode;
      return b.id - a.id;
    });

  const screenshots = store.screenshots
    .filter((s) => s.appId === app.id)
    .sort((a, b) => a.displayOrder - b.displayOrder);

  const primaryCatId = categories[0]?.id;
  const relatedApps = primaryCatId
    ? queryStaticPublicApps(store, {
        categorySlug: categories[0].slug,
        limit: 5,
      }).filter((r) => r.id !== app.id)
    : [];

  return {
    id: app.id,
    slug: app.slug,
    name: app.name,
    nameBn: app.nameBn,
    packageName: app.packageName,
    appType: app.appType,
    shortDescription: app.shortDescription,
    shortDescriptionBn: app.shortDescriptionBn,
    description: app.description,
    descriptionBn: app.descriptionBn,
    iconKey: app.iconKey,
    bannerKey: app.bannerKey,
    status: app.status,
    sourceType: app.sourceType,
    sourceUrl: app.sourceUrl,
    redistributionAuthorized: app.redistributionAuthorized,
    licenseType: app.licenseType,
    isFeatured: app.isFeatured,
    downloadCount: app.downloadCount,
    verifiedRating: app.verifiedRating,
    verifiedRatingCount: app.verifiedRatingCount,
    ageRating: app.ageRating || 'Everyone',
    languages: app.languages || 'English, বাংলা + 72 more',
    permissionsCount: app.permissionsCount || 11,
    createdAt: app.createdAt,
    updatedAt: app.updatedAt,
    developer: dev
      ? {
          id: dev.id,
          slug: dev.slug,
          name: dev.name,
          nameBn: dev.nameBn,
          websiteUrl: dev.websiteUrl,
          supportEmail: dev.supportEmail,
          verifiedPublisher: dev.verifiedPublisher,
          authorizationStatus: dev.authorizationStatus,
          country: dev.country,
        }
      : {
          id: 1,
          slug: 'speedx-labs',
          name: 'Brother Store Labs',
          nameBn: 'ব্রাদার স্টোর ল্যাবস',
          websiteUrl: 'https://brother.store',
          supportEmail: 'engineering@brother.store',
          verifiedPublisher: true,
          authorizationStatus: 'owned',
          country: 'Singapore',
        },
    categories,
    releases,
    latestRelease: releases[0] || null,
    screenshots,
    relatedApps: relatedApps.slice(0, 4),
  };
}

export function queryStaticCategoriesWithCounts(store: StaticCatalogStore) {
  const publishedAppIds = new Set(
    store.apps
      .filter((a) => a.status === 'published' && a.redistributionAuthorized)
      .map((a) => a.id)
  );

  return [...store.categories]
    .sort((a, b) => a.displayOrder - b.displayOrder)
    .map((cat) => {
      const count = store.appCategories.filter(
        (ac) => ac.categoryId === cat.id && publishedAppIds.has(ac.appId)
      ).length;
      return {
        ...cat,
        appCount: count,
      };
    });
}

export function queryStaticDeveloperBySlug(
  store: StaticCatalogStore,
  slug: string
) {
  const dev = store.developers.find((d) => d.slug === slug);
  if (!dev) return null;
  const allPub = queryStaticPublicApps(store, { sort: 'downloads' });
  const devApps = allPub.filter((a) => a.developerSlug === slug);
  return {
    ...dev,
    apps: devApps,
  };
}

export function buildStaticAdminDashboardSummary(store: StaticCatalogStore) {
  const devMap = new Map(store.developers.map((d) => [d.id, d]));
  const catMap = new Map(store.categories.map((c) => [c.id, c]));

  const appsList = [...store.apps]
    .sort(
      (a, b) =>
        new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    )
    .map((a) => {
      const dev = devMap.get(a.developerId);
      const latestRel = getLatestAnyRelease(store, a.id);
      const appCats = store.appCategories.filter((ac) => ac.appId === a.id);
      const primaryCatLink =
        appCats.find((ac) => ac.isPrimary) || appCats[0] || null;
      const primaryCat = primaryCatLink
        ? catMap.get(primaryCatLink.categoryId)
        : null;
      const appScreenshots = store.screenshots
        .filter((s) => s.appId === a.id)
        .sort((x, y) => x.displayOrder - y.displayOrder)
        .map((s) => s.imageKey);

      return {
        id: a.id,
        slug: a.slug,
        name: a.name,
        nameBn: a.nameBn || '',
        packageName: a.packageName,
        appType: a.appType,
        status: a.status,
        sourceType: a.sourceType,
        sourceUrl: a.sourceUrl || '',
        redistributionAuthorized: a.redistributionAuthorized,
        licenseType: a.licenseType || '',
        downloadCount: a.downloadCount,
        isFeatured: a.isFeatured,
        updatedAt: a.updatedAt,
        developerId: a.developerId,
        developerName: dev?.name || 'Unknown',
        shortDescription: a.shortDescription,
        shortDescriptionBn: a.shortDescriptionBn || '',
        description: a.description,
        descriptionBn: a.descriptionBn || '',
        iconKey: a.iconKey,
        bannerKey: a.bannerKey || a.iconKey,
        categoryId: primaryCat?.id || store.categories[0]?.id || 1,
        categoryName: primaryCat?.name || 'Uncategorized',
        categorySlug: primaryCat?.slug || '',
        versionName: latestRel?.versionName || '1.0.0',
        versionCode: latestRel?.versionCode || 100,
        packageFormat: latestRel?.packageFormat || 'apk',
        minimumAndroidVersion:
          latestRel?.minimumAndroidVersion || 'Android 8.0 (API 26)',
        targetAndroidVersion:
          latestRel?.targetAndroidVersion || 'Android 15 (API 35)',
        architecture: latestRel?.architecture || 'universal (arm64-v8a)',
        fileSize: latestRel?.fileSize || 25165824,
        sha256: latestRel?.sha256 || '',
        signatureFingerprint:
          latestRel?.signatureFingerprint ||
          'AE:4F:99:12:C4:08:7B:E1:55:20:3A:8D:9F:11:4C:7E',
        ageRating: a.ageRating || 'Everyone',
        languages: a.languages || 'English, বাংলা + 72 more',
        permissionsCount: a.permissionsCount || 11,
        mediafireUrl: latestRel?.externalDownloadUrl || a.sourceUrl || '',
        changelog: latestRel?.changelog || '',
        screenshotUrls: appScreenshots,
        latestRelease: latestRel || null,
      };
    });

  return {
    metrics: {
      totalApps: store.apps.length,
      publishedApps: store.apps.filter((a) => a.status === 'published').length,
      draftApps: store.apps.filter((a) => a.status !== 'published').length,
      totalReleases: store.releases.length,
      pendingTakedowns: store.takedownRequests.filter(
        (t) => t.status === 'pending_review'
      ).length,
    },
    apps: appsList,
    developers: store.developers,
    categories: [...store.categories].sort(
      (a, b) => a.displayOrder - b.displayOrder
    ),
    takedowns: [...store.takedownRequests].sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    cmsStatus: {
      engine: 'static_frontend',
      localCatalogPath: 'src/data/staticCatalog.ts',
      revision: 1,
      updatedAt: new Date().toISOString(),
      lastModifiedBy: 'Static Studio',
      lastCommitMessage: 'Purely static frontend state',
      githubConfigured: false,
      githubRepo: null,
      githubBranch: 'main',
      webhookConfigured: false,
      lastCommitSha: null,
      lastSyncAt: null,
      lastError: null,
    },
  };
}
