export type SupportedLanguage = 'en' | 'bn';

export const translations: Record<SupportedLanguage, Record<string, string>> = {
  en: {
    // Brand & Top Navigation (3-Zone Contract)
    'nav.discover': 'Discover',
    'nav.apps': 'Apps',
    'nav.games': 'Games',
    'nav.categories': 'Categories',
    'nav.apkSafety': 'APK Safety',
    'nav.adminConsole': 'Admin Console',

    // Sub-toolbar & Discovery Links
    'nav.trending': 'Trending Apps',
    'nav.popularGames': 'Popular Games',
    'nav.recentlyAdded': 'Recently Added',
    'nav.recentlyUpdated': 'Recently Updated',
    'nav.deploymentTests': 'Deployment & Tests',
    'search.placeholder': 'Search apps, games, or package name (e.g. io.kinetix.novasynth)...',
    'search.button': 'Search',
    'search.noResults': 'No published applications matched your query.',
    'search.tryReset': 'Clear search filters',

    // Hero Section
    'hero.kicker': 'CRYPTOGRAPHICALLY VERIFIED ANDROID MARKETPLACE',
    'hero.title': 'Authorized Android packages verified to the byte.',
    'hero.subtitle':
      'Brother Store distributes first-party utilities, partner-authorized Android apps, and high-frame-rate games. Every release is validated for manifest integrity, signed certificates, and SHA-256 checksums before leaving private quarantine.',
    'hero.exploreApps': 'Explore Published Catalog',
    'hero.verifyGuide': 'APK Verification Architecture',
    'hero.stat.verified': '100% SHA-256 Attested Releases',
    'hero.stat.storage': 'Short-Lived Signed Object Delivery',
    'hero.stat.sources': 'Authorized & Open-Source Publishers',
    'hero.stat.split': 'Native APK & Split XAPK Support',

    // Sections
    'section.featured': 'Featured Applications & Games',
    'section.FeaturedSub': 'Curated releases with verified developer signatures and reproducible package digests.',
    'section.trending': 'Most Downloaded Releases',
    'section.recentlyUpdated': 'Recently Updated Packages',
    'section.categories': 'Browse by Category',
    'section.viewAll': 'View All',

    // Filters & Sorting
    'filter.all': 'All Types',
    'filter.apps': 'Apps Only',
    'filter.games': 'Games Only',
    'sort.mostDownloaded': 'Most Downloaded',
    'sort.newest': 'Newest Releases',
    'sort.recentlyUpdated': 'Recently Updated',
    'pagination.prev': 'Previous',
    'pagination.next': 'Next',
    'pagination.pageOf': 'Page',

    // App Details
    'app.verifiedPublisher': 'Verified Publisher',
    'app.packageName': 'Package Name',
    'app.version': 'Current Version',
    'app.minAndroid': 'Minimum Android',
    'app.targetAndroid': 'Target SDK',
    'app.fileSize': 'Package Size',
    'app.downloads': 'Verified Downloads',
    'app.updatedAt': 'Last Updated',
    'app.sourceType': 'Authorization Source',
    'app.sha256Title': 'SHA-256 Checksum & Security Verification',
    'app.copyHash': 'Copy SHA-256',
    'app.copied': 'Copied',
    'app.downloadApk': 'Download Verified APK',
    'app.downloadXapk': 'Download Split APK (.xapk)',
    'app.externalDownload': 'Official Developer Download',
    'app.generatingLink': 'Signing Ephemeral URL...',
    'app.splitNoticeTitle': 'Split APK Archive (.xapk) Installation Required',
    'app.splitNoticeBody':
      'This release uses modular Android Split APKs (base APK + architecture/DPI configuration splits). Install using Brother Package Inspector or a standard Split APK Installer (SAI).',
    'app.unverifiedWarningTitle': 'Security Notice: External AV Scan Not Configured',
    'app.unverifiedWarningBody':
      'While this file’s ZIP structure, AndroidManifest.xml, and SHA-256 hash were verified on our server, an external multi-engine malware scanner was not active when this build was uploaded. Verify the publisher before installing.',
    'app.verifiedCleanBadge': 'Structure, Certificate & SHA-256 Verified',
    'app.aboutApp': 'Application Overview',
    'app.changelog': 'Release Changelog',
    'app.screenshots': 'Interface Captures',
    'app.versionHistory': 'Published Release History',
    'app.versionHistoryTitle': 'Version History & Previous Releases',
    'app.versionHistorySubtitle':
      'Every historical build is preserved with its original cryptographic SHA-256 digest, release notes, and short-lived signed download link.',
    'app.latestBadge': 'Latest Release',
    'app.previousBadge': 'Previous Release',
    'app.releaseNotes': 'Release Notes',
    'app.downloadVersion': 'Download',
    'app.inspectVersion': 'Inspect Build',
    'app.activeInspect': 'Inspecting',
    'app.relatedApps': 'Related Applications',
    'app.reportIssue': 'Report Copyright / Security Issue',

    // Footer
    'footer.tagline':
      'Production-ready Android application marketplace with private S3-compatible quarantine storage, server-side SHA-256 calculation, and authorized developer distribution.',
    'footer.marketplace': 'Marketplace',
    'footer.trustSafety': 'Trust, Legal & Safety',
    'footer.about': 'About Brother Store',
    'footer.contact': 'Contact & DMCA Takedown',
    'footer.privacy': 'Privacy Policy',
    'footer.terms': 'Terms of Service',
    'footer.apkSafety': 'APK Safety & SHA-256 Guide',
    'footer.deployment': 'Deployment Guide & Test Suite',
    'footer.rights': 'All rights reserved. Android is a trademark of Google LLC.',
  },
  bn: {
    // Brand & Top Navigation
    'nav.discover': 'ডিসকভার',
    'nav.apps': 'অ্যাপস',
    'nav.games': 'গেমস',
    'nav.categories': 'ক্যাটাগরি',
    'nav.apkSafety': 'এপিকে নিরাপত্তা',
    'nav.adminConsole': 'অ্যাডমিন প্যানেল',

    // Sub-toolbar & Discovery Links
    'nav.trending': 'ট্রেন্ডিং অ্যাপস',
    'nav.popularGames': 'জনপ্রিয় গেমস',
    'nav.recentlyAdded': 'নতুন সংযোজিত',
    'nav.recentlyUpdated': 'সম্প্রতি আপডেটেড',
    'nav.deploymentTests': 'ডিপ্লয়মেন্ট ও টেস্ট',
    'search.placeholder': 'অ্যাপ, গেম বা প্যাকেজ নাম খুঁজুন (যেমন io.kinetix.novasynth)...',
    'search.button': 'খুঁজুন',
    'search.noResults': 'আপনার অনুসন্ধানের সাথে মিলে এমন কোনো প্রকাশিত অ্যাপ পাওয়া যায়নি।',
    'search.tryReset': 'ফিল্টার মুছুন',

    // Hero Section
    'hero.kicker': 'ক্রিপ্টোগ্রাফিক্যালি যাচাইকৃত অ্যান্ড্রয়েড মার্কেটপ্লেস',
    'hero.title': 'অনুমোদিত এবং SHA-256 যাচাইকৃত অ্যান্ড্রয়েড অ্যাপ স্টোর।',
    'hero.subtitle':
      'ব্রাদার স্টোর (Brother Store) নিজস্ব ইউটিলিটি, অনুমোদিত ডেভেলপার অ্যাপ এবং হাই-ফ্রেম-রেট গেম সরবরাহ করে। প্রতিটি রিলিজ প্রাইভেট স্টোরেজ থেকে প্রকাশের আগে ম্যানিফেস্ট, সিগনেচার এবং SHA-256 হ্যাশ দ্বারা যাচাই করা হয়।',
    'hero.exploreApps': 'প্রকাশিত অ্যাপ দেখুন',
    'hero.verifyGuide': 'এপিকে নিরাপত্তা নির্দেশিকা',
    'hero.stat.verified': '১০০% SHA-256 যাচাইকৃত রিলিজ',
    'hero.stat.storage': 'স্বল্পমেয়াদী স্বাক্ষরিত ডাউনলোড লিংক',
    'hero.stat.sources': 'অনুমোদিত এবং ওপেন-সোর্স পাবলিশার',
    'hero.stat.split': 'স্ট্যান্ডার্ড APK ও Split XAPK সাপোর্ট',

    // Sections
    'section.featured': 'নির্বাচিত অ্যাপস এবং গেমস',
    'section.FeaturedSub': 'যাচাইকৃত ডেভেলপার সিগনেচার এবং SHA-256 হ্যাশ সহ নির্বাচিত রিলিজ।',
    'section.trending': 'সর্বাধিক ডাউনলোডকৃত রিলিজ',
    'section.recentlyUpdated': 'সম্প্রতি আপডেট হওয়া প্যাকেজ',
    'section.categories': 'ক্যাটাগরি অনুযায়ী দেখুন',
    'section.viewAll': 'সব দেখুন',

    // Filters & Sorting
    'filter.all': 'সবগুলো',
    'filter.apps': 'শুধু অ্যাপস',
    'filter.games': 'শুধু গেমস',
    'sort.mostDownloaded': 'সর্বাধিক ডাউনলোড',
    'sort.newest': 'নতুন প্রকাশিত',
    'sort.recentlyUpdated': 'সম্প্রতি আপডেটেড',
    'pagination.prev': 'পূর্ববর্তী',
    'pagination.next': 'পরবর্তী',
    'pagination.pageOf': 'পৃষ্ঠা',

    // App Details
    'app.verifiedPublisher': 'যাচাইকৃত পাবলিশার',
    'app.packageName': 'প্যাকেজ নাম',
    'app.version': 'বর্তমান সংস্করণ',
    'app.minAndroid': 'ন্যূনতম অ্যান্ড্রয়েড',
    'app.targetAndroid': 'টার্গেট এসডিকে',
    'app.fileSize': 'ফাইলের আকার',
    'app.downloads': 'মোট ডাউনলোড',
    'app.updatedAt': 'সর্বশেষ আপডেট',
    'app.sourceType': 'অনুমোদনের উৎস',
    'app.sha256Title': 'SHA-256 হ্যাশ এবং নিরাপত্তা যাচাইকরণ',
    'app.copyHash': 'SHA-256 কপি করুন',
    'app.copied': 'কপি হয়েছে',
    'app.downloadApk': 'ভেরিফায়েড APK ডাউনলোড করুন',
    'app.downloadXapk': 'Split APK (.xapk) ডাউনলোড করুন',
    'app.externalDownload': 'অফিসিয়াল ডেভেলপার ডাউনলোড',
    'app.generatingLink': 'সুরক্ষিত লিংক তৈরি হচ্ছে...',
    'app.splitNoticeTitle': 'Split APK (.xapk) ইনস্টলেশন নির্দেশিকা',
    'app.splitNoticeBody':
      'এই রিলিজটি মডুলার Split APK ফরম্যাটে রয়েছে। এটি ইনস্টল করতে Brother Package Inspector অথবা যেকোনো Split APK Installer (SAI) ব্যবহার করুন।',
    'app.unverifiedWarningTitle': 'সতর্কবার্তা: বাহ্যিক অ্যান্টিভাইরাস স্ক্যান কনফিগার করা নেই',
    'app.unverifiedWarningBody':
      'এই ফাইলের ZIP কাঠামো, AndroidManifest.xml এবং SHA-256 হ্যাশ আমাদের সার্ভারে যাচাই করা হয়েছে, তবে আপলোডের সময় বাহ্যিক ম্যালওয়্যার স্ক্যানার সক্রিয় ছিল না। ইনস্টল করার আগে পাবলিশার যাচাই করুন।',
    'app.verifiedCleanBadge': 'কাঠামো, সার্টিফিকেট এবং SHA-256 যাচাইকৃত',
    'app.aboutApp': 'অ্যাপের বিস্তারিত বিবরণ',
    'app.changelog': 'সংস্করণ পরিবর্তনের তালিকা (Changelog)',
    'app.screenshots': 'স্ক্রিনশট',
    'app.versionHistory': 'প্রকাশিত সংস্করণের ইতিহাস',
    'app.versionHistoryTitle': 'সংস্করণের ইতিহাস এবং পূর্ববর্তী রিলিজসমূহ',
    'app.versionHistorySubtitle':
      'প্রতিটি পুরাতন সংস্করণ তার আসল SHA-256 হ্যাশ, রিলিজ নোট এবং স্বল্পমেয়াদী স্বাক্ষরিত ডাউনলোড লিংকসহ সংরক্ষিত আছে।',
    'app.latestBadge': 'সর্বশেষ সংস্করণ',
    'app.previousBadge': 'পূর্ববর্তী সংস্করণ',
    'app.releaseNotes': 'রিলিজ নোট',
    'app.downloadVersion': 'ডাউনলোড',
    'app.inspectVersion': 'বিস্তারিত দেখুন',
    'app.activeInspect': 'নির্বাচিত',
    'app.relatedApps': 'সম্পর্কিত অন্যান্য অ্যাপস',
    'app.reportIssue': 'কপিরাইট বা নিরাপত্তা রিপোর্ট করুন',

    // Footer
    'footer.tagline':
      'প্রাইভেট S3-কম্প্যাটিবল স্টোরেজ, সার্ভার-সাইড SHA-256 যাচাইকরণ এবং অনুমোদিত ডেভেলপার ডিস্ট্রিবিউশন সহ প্রোডাকশন-রেডি অ্যান্ড্রয়েড মার্কেটপ্লেস।',
    'footer.marketplace': 'মার্কেটপ্লেস',
    'footer.trustSafety': 'নিরাপত্তা ও আইনি তথ্য',
    'footer.about': 'ব্রাদার স্টোর সম্পর্কে',
    'footer.contact': 'যোগাযোগ ও DMCA টেকডাউন',
    'footer.privacy': 'প্রাইভেসি পলিসি',
    'footer.terms': 'ব্যবহারের শর্তাবলী',
    'footer.apkSafety': 'এপিকে নিরাপত্তা ও SHA-256 গাইড',
    'footer.deployment': 'ডিপ্লয়মেন্ট গাইড ও অটোমেটেড টেস্ট',
    'footer.rights': 'সর্বস্বত্ব সংরক্ষিত। Android হলো Google LLC-এর একটি ট্রেডমার্ক।',
  },
};

export function translate(lang: SupportedLanguage, key: string): string {
  return translations[lang]?.[key] || translations.en[key] || key;
}

export function localizeField<T extends Record<string, any>>(
  item: T | null | undefined,
  field: string,
  lang: SupportedLanguage
): string {
  if (!item) return '';
  if (lang === 'bn') {
    const bnField = `${field}Bn`;
    if (item[bnField] && String(item[bnField]).trim().length > 0) {
      return String(item[bnField]);
    }
  }
  return item[field] ? String(item[field]) : '';
}

export function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
