import React, { Suspense, lazy, useEffect, useState } from 'react';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { GamingEffectsAndAds } from './components/GamingEffectsAndAds.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { HomePage } from './pages/CatalogPages.tsx';
import { EpicStoreBackdrop } from './components/EpicStoreBackdrop.tsx';
import { CyberCustomCursor } from './components/CyberCustomCursor.tsx';
import { AmbientPerimeterAndClickEffects } from './components/AmbientPerimeterAndClickEffects.tsx';
import { PWAInstallFloatBanner } from './components/PWAInstallComponents.tsx';
import { TopAdRotator } from './components/TopAdRotator.tsx';
import { Sparkles } from 'lucide-react';

// Route-based code splitting for fast initial homepage load
const MarketplaceListPage = lazy(() =>
  import('./pages/CatalogPages.tsx').then((m) => ({ default: m.MarketplaceListPage }))
);
const CategoriesPage = lazy(() =>
  import('./pages/CatalogPages.tsx').then((m) => ({ default: m.CategoriesPage }))
);
const DeveloperDetailPage = lazy(() =>
  import('./pages/CatalogPages.tsx').then((m) => ({ default: m.DeveloperDetailPage }))
);
const AppDetailPage = lazy(() =>
  import('./pages/AppDetailPage.tsx').then((m) => ({ default: m.AppDetailPage }))
);
const ApkSafetyPage = lazy(() =>
  import('./pages/InfoAndSafetyPages.tsx').then((m) => ({ default: m.ApkSafetyPage }))
);
const AboutPage = lazy(() =>
  import('./pages/InfoAndSafetyPages.tsx').then((m) => ({ default: m.AboutPage }))
);
const ContactAndTakedownPage = lazy(() =>
  import('./pages/InfoAndSafetyPages.tsx').then((m) => ({ default: m.ContactAndTakedownPage }))
);
const LegalPage = lazy(() =>
  import('./pages/InfoAndSafetyPages.tsx').then((m) => ({ default: m.LegalPage }))
);
const DeploymentAndTestsPage = lazy(() =>
  import('./pages/InfoAndSafetyPages.tsx').then((m) => ({ default: m.DeploymentAndTestsPage }))
);
const WishlistPage = lazy(() =>
  import('./pages/WishlistPage.tsx').then((m) => ({ default: m.WishlistPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage.tsx').then((m) => ({ default: m.AdminDashboardPage }))
);
const DeveloperConsolePage = lazy(() =>
  import('./pages/DeveloperConsolePage.tsx').then((m) => ({ default: m.DeveloperConsolePage }))
);
const ProActivationPage = lazy(() =>
  import('./pages/ProActivationPage.tsx').then((m) => ({ default: m.ProActivationPage }))
);
const WorkspacePage = lazy(() =>
  import('./pages/WorkspacePage.tsx').then((m) => ({ default: m.WorkspacePage }))
);
const ApkVerifierPage = lazy(() =>
  import('./pages/StandalonePages.tsx').then((m) => ({ default: m.ApkVerifierPage }))
);
const AiAssistantPage = lazy(() =>
  import('./pages/StandalonePages.tsx').then((m) => ({ default: m.AiAssistantPage }))
);
const SupportPage = lazy(() =>
  import('./pages/StandalonePages.tsx').then((m) => ({ default: m.SupportPage }))
);

// Lazy-loaded global overlays (mounted ONLY when needed so homepage JS stays tiny)
const UserAuthModal = lazy(() =>
  import('./components/UserAuthModal.tsx').then((m) => ({ default: m.UserAuthModal }))
);
const CustomDeveloperSupportModal = lazy(() =>
  import('./components/CustomDeveloperSupportModal.tsx').then((m) => ({
    default: m.CustomDeveloperSupportModal,
  }))
);
const ThemeCustomizerModal = lazy(() =>
  import('./components/ThemeCustomizerModal.tsx').then((m) => ({ default: m.ThemeCustomizerModal }))
);
const ApkSignatureVerifyModal = lazy(() =>
  import('./components/ApkSignatureVerifyModal.tsx').then((m) => ({
    default: m.ApkSignatureVerifyModal,
  }))
);
const NeonDownloadMeter = lazy(() =>
  import('./components/NeonDownloadMeter.tsx').then((m) => ({ default: m.NeonDownloadMeter }))
);
const AiAssistantModal = lazy(() =>
  import('./components/AiAssistantModal.tsx').then((m) => ({ default: m.AiAssistantModal }))
);

const RouteLoadingSkeleton: React.FC = () => {
  const { theme } = useApp();
  const isDark = theme === 'dark';
  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-5" aria-busy="true" aria-label="Loading page">
      <div className={`h-8 w-56 rounded-xl animate-pulse ${isDark ? 'bg-slate-800/80' : 'bg-slate-200'}`} />
      <div className={`h-44 w-full rounded-2xl animate-pulse ${isDark ? 'bg-slate-800/60' : 'bg-slate-200/90'}`} />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className={`h-52 rounded-2xl animate-pulse ${isDark ? 'bg-slate-800/50' : 'bg-slate-200/80'}`} />
        ))}
      </div>
    </div>
  );
};

// Lightweight floating Gemini trigger that lazily loads the heavy AI drawer ONLY when clicked
const LazyAiFloatingEntry: React.FC = () => {
  const { currentPath, lang } = useApp();
  const [aiMounted, setAiMounted] = useState(false);

  useEffect(() => {
    const onOpen = () => setAiMounted(true);
    window.addEventListener('open-brother-ai-agent', onOpen);
    return () => window.removeEventListener('open-brother-ai-agent', onOpen);
  }, []);

  const isAdminArea =
    currentPath.startsWith('/admin') ||
    currentPath.startsWith('/brother-control-portal') ||
    currentPath.startsWith('/secure-admin-portal');
  if (isAdminArea || currentPath === '/ai') {
    return null;
  }

  if (aiMounted) {
    return (
      <Suspense fallback={null}>
        <AiAssistantModal />
      </Suspense>
    );
  }

  return (
    <div className="fixed bottom-16 md:bottom-4 right-4 z-40">
      <button
        type="button"
        onClick={() => {
          setAiMounted(true);
          window.setTimeout(() => {
            window.dispatchEvent(new CustomEvent('open-brother-ai-agent'));
          }, 120);
        }}
        className="flex items-center gap-2 px-3.5 py-2 rounded-full brand-gradient-bg text-slate-950 font-bold text-xs shadow-xl shadow-emerald-500/25 border border-white/40 cursor-pointer"
        aria-label="Open Google Gemini AI Assistant"
      >
        <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-950 text-emerald-400">
          <Sparkles className="w-3.5 h-3.5" />
        </span>
        <span className="font-display font-extrabold text-xs pr-1">
          {lang === 'bn' ? 'Gemini এআই' : 'Gemini AI'}
        </span>
      </button>
    </div>
  );
};

// Mount heavy modal bundles only once triggered
const LazyGlobalModals: React.FC = () => {
  const { authModalOpen, supportModalOpen, customizerOpen } = useApp();
  const [apkVerifierMounted, setApkVerifierMounted] = useState(false);
  const [dlMeterMounted, setDlMeterMounted] = useState(false);

  useEffect(() => {
    const onVerify = () => setApkVerifierMounted(true);
    const onDl = () => setDlMeterMounted(true);
    window.addEventListener('open-apk-hash-verifier', onVerify);
    window.addEventListener('brother-store:start-in-app-download', onDl);
    return () => {
      window.removeEventListener('open-apk-hash-verifier', onVerify);
      window.removeEventListener('brother-store:start-in-app-download', onDl);
    };
  }, []);

  return (
    <Suspense fallback={null}>
      {authModalOpen && <UserAuthModal />}
      {supportModalOpen && <CustomDeveloperSupportModal />}
      {customizerOpen && <ThemeCustomizerModal />}
      {apkVerifierMounted && <ApkSignatureVerifyModal />}
      {dlMeterMounted && <NeonDownloadMeter />}
    </Suspense>
  );
};

const RouterView: React.FC = () => {
  const { currentPath } = useApp();

  const renderComponent = () => {
    if (currentPath === '/' || currentPath === '' || currentPath === '/discover') {
      return <HomePage />;
    }
    if (currentPath === '/apps') {
      return <MarketplaceListPage presetMode="apps" />;
    }
    if (currentPath === '/games') {
      return <MarketplaceListPage presetMode="games" />;
    }
    if (currentPath === '/trending') {
      return <MarketplaceListPage presetMode="trending" />;
    }
    if (currentPath === '/popular-games') {
      return <MarketplaceListPage presetMode="popular-games" />;
    }
    if (currentPath === '/recently-added') {
      return <MarketplaceListPage presetMode="recently-added" />;
    }
    if (currentPath === '/recently-updated') {
      return <MarketplaceListPage presetMode="recently-updated" />;
    }
    if (currentPath === '/search') {
      return <MarketplaceListPage presetMode="search" />;
    }
    if (currentPath === '/categories') {
      return <CategoriesPage />;
    }
    if (currentPath.startsWith('/categories/')) {
      const slug = decodeURIComponent(
        currentPath.replace('/categories/', '').split('/')[0]
      );
      return <CategoriesPage activeCategorySlug={slug} />;
    }
    if (currentPath.startsWith('/app/')) {
      const slug = decodeURIComponent(
        currentPath.replace('/app/', '').split('/')[0]
      );
      return <AppDetailPage slug={slug} />;
    }
    if (currentPath.startsWith('/download/')) {
      const slug = decodeURIComponent(
        currentPath.replace('/download/', '').split('/')[0]
      );
      return <AppDetailPage slug={slug} focusDownload />;
    }
    if (currentPath.startsWith('/developer/')) {
      const slug = decodeURIComponent(
        currentPath.replace('/developer/', '').split('/')[0]
      );
      return <DeveloperDetailPage slug={slug} />;
    }
    if (currentPath === '/apk-safety') {
      return <ApkSafetyPage />;
    }
    if (currentPath === '/apk-verifier') {
      return <ApkVerifierPage />;
    }
    if (currentPath === '/ai') {
      return <AiAssistantPage />;
    }
    if (currentPath === '/support') {
      return <SupportPage />;
    }
    if (currentPath === '/workspace') {
      return <WorkspacePage />;
    }
    if (currentPath === '/about') {
      return <AboutPage />;
    }
    if (currentPath === '/contact') {
      return <ContactAndTakedownPage />;
    }
    if (currentPath === '/privacy') {
      return <LegalPage mode="privacy" />;
    }
    if (currentPath === '/terms') {
      return <LegalPage mode="terms" />;
    }
    if (currentPath === '/deployment' || currentPath === '/tests') {
      return <DeploymentAndTestsPage />;
    }
    if (currentPath === '/wishlist') {
      return <WishlistPage />;
    }
    if (
      currentPath === '/pro-activation' ||
      currentPath === '/vip' ||
      currentPath === '/premium'
    ) {
      return <ProActivationPage />;
    }
    if (
      currentPath === '/developer-mode' ||
      currentPath === '/developer-panel' ||
      currentPath === '/developer-console'
    ) {
      return <DeveloperConsolePage />;
    }
    if (
      currentPath.startsWith('/brother-control-portal') ||
      currentPath.startsWith('/secure-admin-portal') ||
      currentPath.startsWith('/admin')
    ) {
      return <AdminDashboardPage />;
    }

    return <HomePage />;
  };

  return (
    <div className="w-full">
      <Suspense fallback={<RouteLoadingSkeleton />}>{renderComponent()}</Suspense>
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <div className="min-h-screen flex flex-col gaming-cyber-grid relative w-full max-w-full overflow-x-clip">
        <EpicStoreBackdrop />
        <CyberCustomCursor />
        <AmbientPerimeterAndClickEffects />
        <Navbar />
        <TopAdRotator />
        <GamingEffectsAndAds />
        <PWAInstallFloatBanner />
        <LazyGlobalModals />
        <LazyAiFloatingEntry />
        <main className="flex-1 relative z-10 overflow-x-clip">
          <ErrorBoundary>
            <RouterView />
          </ErrorBoundary>
        </main>
        <Footer />
      </div>
    </AppProvider>
  );
}
