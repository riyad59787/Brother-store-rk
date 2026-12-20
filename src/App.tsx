import React from 'react';
import { AppProvider, useApp } from './context/AppContext.tsx';
import { Navbar } from './components/Navbar.tsx';
import { Footer } from './components/Footer.tsx';
import { UserAuthModal } from './components/UserAuthModal.tsx';
import { GamingEffectsAndAds } from './components/GamingEffectsAndAds.tsx';
import { AiAssistantModal } from './components/AiAssistantModal.tsx';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import {
  HomePage,
  MarketplaceListPage,
  CategoriesPage,
  DeveloperDetailPage,
} from './pages/CatalogPages.tsx';
import { AppDetailPage } from './pages/AppDetailPage.tsx';
import {
  ApkSafetyPage,
  AboutPage,
  ContactAndTakedownPage,
  LegalPage,
  DeploymentAndTestsPage,
} from './pages/InfoAndSafetyPages.tsx';
import { WishlistPage } from './pages/WishlistPage.tsx';
import { AdminDashboardPage } from './pages/AdminDashboardPage.tsx';
import { DeveloperConsolePage } from './pages/DeveloperConsolePage.tsx';
import { ProActivationPage } from './pages/ProActivationPage.tsx';
import { PremiumModal } from './components/PremiumModal.tsx';
import { AmbientPerimeterAndClickEffects } from './components/AmbientPerimeterAndClickEffects.tsx';
import { AppLaunchOverlay } from './components/AppLaunchOverlay.tsx';
import { CyberCustomCursor } from './components/CyberCustomCursor.tsx';
import { PWAInstallFloatBanner } from './components/PWAInstallComponents.tsx';
import { CustomDeveloperSupportModal } from './components/CustomDeveloperSupportModal.tsx';
import { EpicStoreBackdrop } from './components/EpicStoreBackdrop.tsx';
import { ThemeCustomizerModal } from './components/ThemeCustomizerModal.tsx';
import { ApkSignatureVerifyModal } from './components/ApkSignatureVerifyModal.tsx';
import { InitialLaunchSplash } from './components/InitialLaunchSplash.tsx';
import { NeonDownloadMeter } from './components/NeonDownloadMeter.tsx';
import { TopAdRotator } from './components/TopAdRotator.tsx';

const RouterView: React.FC = () => {
  const { currentPath } = useApp();

  const renderComponent = () => {
    if (currentPath === '/' || currentPath === '') {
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
    if (currentPath.startsWith('/developer/')) {
      const slug = decodeURIComponent(
        currentPath.replace('/developer/', '').split('/')[0]
      );
      return <DeveloperDetailPage slug={slug} />;
    }
    if (currentPath === '/apk-safety') {
      return <ApkSafetyPage />;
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

  return <div className="w-full">{renderComponent()}</div>;
};

export default function App() {
  return (
    <AppProvider>
      <div className="min-h-screen flex flex-col gaming-cyber-grid relative w-full max-w-full overflow-x-clip">
        <InitialLaunchSplash />
        <EpicStoreBackdrop />
        <CyberCustomCursor />
        <AmbientPerimeterAndClickEffects />
        <AppLaunchOverlay />
        <Navbar />
        <TopAdRotator />
        <GamingEffectsAndAds />
        <PWAInstallFloatBanner />
        <UserAuthModal />
        <PremiumModal />
        <CustomDeveloperSupportModal />
        <ThemeCustomizerModal />
        <ApkSignatureVerifyModal />
        <NeonDownloadMeter />
        <AiAssistantModal />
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
