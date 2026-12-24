import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { Routes, Route, useLocation, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { AnimatePresence } from 'framer-motion';
import { Sidebar } from './components/layout/Sidebar';
import { BottomNav } from './components/layout/BottomNav';
import { AudioPlayer } from './components/player/AudioPlayer';
import { MiniTVPlayer } from './components/player/MiniTVPlayer';
import { OfflineIndicator } from './components/common/OfflineIndicator';
import { NovaLogo } from './components/common/NovaLogo';
import { VPNBadge } from './components/common/VPNBadge';
import { CastBadge } from './components/common/CastBadge';
import { DuoBadge } from './components/common/DuoBadge';
import { useAppStore } from './store/useAppStore';
import { useAuthStore } from './store/useAuthStore';
import { useAudioStore } from './store/useAudioStore';
import { useMiniPlayerStore } from './store/useMiniPlayerStore';
import { useSleepTimerStore } from './store/useSleepTimerStore';
import { useTVRemoteNavigation } from './hooks/useTVRemoteNavigation';
import { useWakeLock } from './hooks/useWakeLock';
import { SplashScreen } from './components/common/SplashScreen';
import { ErrorBoundary } from './components/common/ErrorBoundary';
import { AuthGate } from './components/auth/AuthGate';
import { AuthWidget } from './components/auth/AuthWidget';
import { UserTour } from './components/common/UserTour';
import { InterstitialAdModal } from './components/common/InterstitialAdModal';
import { AdminAnnouncementBanner } from './components/common/AdminAnnouncementBanner';
import { UpdateNotificationModal } from './components/common/UpdateNotificationModal';
import { TVEditionShell } from './components/tv/TVEditionShell';
import { lazyWithRetry } from './utils/lazyWithRetry';

const Home = lazyWithRetry(() => import('./pages/Home'));
const TVHomePage = lazyWithRetry(() => import('./pages/TVHomePage'));
const LiveTV = lazyWithRetry(() => import('./pages/LiveTV'));
const RadioPage = lazyWithRetry(() => import('./pages/Radio'));
const Library = lazyWithRetry(() => import('./pages/Library'));
const PortalBrowser = lazyWithRetry(() => import('./pages/PortalBrowser'));
const VPNPage = lazyWithRetry(() => import('./pages/VPNPage'));
const DuoPage = lazyWithRetry(() => import('./pages/DuoPage'));
const SettingsPage = lazyWithRetry(() => import('./pages/SettingsPage'));
const MultiViewPage = lazyWithRetry(() => import('./pages/MultiViewPage'));
const AdminPage = lazyWithRetry(() => import('./pages/AdminPage'));

export default function App() {
  const location = useLocation();
  const {
    tvMode,
    isInterfaceVisible,
    subscriptionPlan,
    subscriptionExpiresAt,
    setSubscriptionPlan,
    incrementFreeWatchSeconds
  } = useAppStore();
  const { user, isAdmin, loading, initAuth } = useAuthStore();
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [splashDone, setSplashDone] = useState(() => {
    try {
      return sessionStorage.getItem('novastream_splash_done') === '1';
    } catch {
      return false;
    }
  });

  const handleSplashComplete = useCallback(() => {
    try {
      sessionStorage.setItem('novastream_splash_done', '1');
    } catch {}
    setSplashDone(true);
  }, []);

  const isPlayingMedia = /^\/tv\/[^/]+$/.test(location.pathname) || location.pathname === '/multiview';
  const isWatchingStream = isPlayingMedia || (location.pathname === '/browser' && !isInterfaceVisible);

  // Periodic subscription auto-expiration check:
  // If subscription expiration timestamp has passed, automatically downgrade to free plan
  useEffect(() => {
    if (subscriptionPlan !== 'premium' || !subscriptionExpiresAt) return;
    const verifyExpiration = async () => {
      if (Date.now() > subscriptionExpiresAt) {
        setSubscriptionPlan('free', null);
        if (user?.uid) {
          const { updateUserSubscription } = await import('./services/analyticsService');
          updateUserSubscription(user.uid, 'free', null);
        }
      }
    };
    verifyExpiration();
    const interval = setInterval(verifyExpiration, 30000);
    return () => clearInterval(interval);
  }, [subscriptionPlan, subscriptionExpiresAt, setSubscriptionPlan, user]);

  // Accumulate watch time for free users when watching media
  useEffect(() => {
    if (!splashDone || subscriptionPlan !== 'free' || !isWatchingStream) return;
    const interval = setInterval(() => {
      incrementFreeWatchSeconds(1);
    }, 1000);
    return () => clearInterval(interval);
  }, [splashDone, subscriptionPlan, isWatchingStream, incrementFreeWatchSeconds]);

  // Initialize Firebase Auth listener
  useEffect(() => {
    initAuth();
  }, [initAuth]);

  // Global Sleep Timer tick & progressive volume fade-out handler
  const sleepEndTime = useSleepTimerStore((s) => s.endTime);
  const sleepCompletedMsg = useSleepTimerStore((s) => s.completedMessage);
  const clearSleepMsg = useSleepTimerStore((s) => s.clearCompletedMessage);

  useEffect(() => {
    if (!sleepEndTime) return;
    const interval = setInterval(() => {
      const { expired } = useSleepTimerStore.getState().tick();
      if (expired) {
        try {
          useAudioStore.getState().pause();
          useMiniPlayerStore.getState().setPlaying(false);
          document.querySelectorAll('video, audio').forEach((el) => {
            const media = el as HTMLMediaElement;
            if (!media.paused) media.pause();
          });
        } catch {}
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [sleepEndTime]);

  useEffect(() => {
    if (!sleepCompletedMsg) return;
    const t = setTimeout(() => clearSleepMsg(), 6000);
    return () => clearTimeout(t);
  }, [sleepCompletedMsg, clearSleepMsg]);

  // Enable TV remote control navigation when TV mode is active
  useTVRemoteNavigation();

  // Prevent screen sleep / standby mode across computers, phones, tablets, and smart TVs
  useWakeLock();

  // Scroll to top on page navigation
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // 1. Single Unified Splash Screen: Stays visible smoothly until splash animation is done AND session is initialized
  if (!splashDone || loading) {
    return <SplashScreen onComplete={handleSplashComplete} isInitializing={loading} />;
  }

  // 2. Mandatory Authentication: Non-authenticated users redirected to AuthGate
  if (!user) {
    return <AuthGate />;
  }

  const showTVShell = tvMode && !isPlayingMedia && isInterfaceVisible;

  const appRoutes = (
    <ErrorBoundary>
      <Suspense
        fallback={
          <div className="flex items-center justify-center min-h-[40vh] text-sm text-zinc-500">
            Chargement...
          </div>
        }
      >
        <Routes>
          <Route path="/" element={tvMode ? <TVHomePage /> : <Home />} />
          <Route path="/tv" element={<LiveTV />} />
          <Route path="/tv/:id" element={<LiveTV />} />
          <Route path="/multiview" element={<MultiViewPage />} />
          <Route path="/radio" element={<RadioPage />} />
          <Route path="/library" element={<Library />} />
          <Route path="/browser" element={<PortalBrowser />} />
          <Route path="/vpn" element={<SettingsPage />} />
          <Route path="/duo" element={<DuoPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={tvMode ? <TVHomePage /> : <Home />} />
        </Routes>
      </Suspense>
    </ErrorBoundary>
  );

  return (
    <div className={`min-h-screen flex text-white relative ${tvMode ? 'tv-mode' : ''}`}>
      <UserTour />

      {/* Network offline banner */}
      <OfflineIndicator />

      {showTVShell ? (
        <TVEditionShell>{appRoutes}</TVEditionShell>
      ) : (
        <>
          {/* Desktop Sidebar - hidden when playing media or interface hidden */}
          {!isPlayingMedia && isInterfaceVisible && (
            <Sidebar
              isCollapsed={isSidebarCollapsed}
              onToggleCollapse={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
            />
          )}

          {/* Main View Area */}
          <div className="flex-1 min-w-0 flex flex-col bg-[#050507]">
            {/* Mobile Top Bar - compact single row */}
            {!isPlayingMedia && isInterfaceVisible && (
              <header className="md:hidden sticky top-0 z-20 h-14 px-4 bg-[#09090d]/95 border-b border-white/[0.08] flex items-center justify-between gap-3 backdrop-blur-xl">
                <Link to="/" className="shrink-0">
                  <NovaLogo size="xs" showText={true} />
                </Link>
                <div className="flex items-center gap-1.5 shrink-0">
                  <DuoBadge />
                  <CastBadge />
                  <VPNBadge compact={true} />
                  <AuthWidget collapsed={true} />
                </div>
              </header>
            )}

            {/* Free Plan Notice - clean understated hairline strip */}
            {subscriptionPlan === 'free' && !isPlayingMedia && isInterfaceVisible && (
              <div className="bg-[#0d0d12] border-b border-white/[0.07] px-4 md:px-8 py-2 flex items-center justify-between gap-3 text-xs text-zinc-300 z-10">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="font-semibold text-amber-400 shrink-0">Offre gratuite</span>
                  <span className="text-zinc-600 shrink-0" aria-hidden="true">·</span>
                  <span className="text-zinc-400 truncate">
                    Passez à NovaStream Sans Pub (5 $/mois) pour supprimer les coupures.
                  </span>
                </div>
                <Link
                  to="/settings"
                  className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black font-semibold text-xs transition-colors shrink-0 whitespace-nowrap"
                >
                  Sans Pub
                </Link>
              </div>
            )}

            {/* Admin Announcements & Communications Banner */}
            {!isPlayingMedia && isInterfaceVisible && <AdminAnnouncementBanner />}

            <main className="flex-1 min-w-0">{appRoutes}</main>
          </div>
        </>
      )}

      {/* Persistent Background / Mini Audio Player - hidden when playing video media */}
      {!isPlayingMedia && isInterfaceVisible && <AudioPlayer />}

      {/* Persistent Floating Mini TV Player (PiP) - hidden when already inside full video player */}
      {!isPlayingMedia && isInterfaceVisible && <MiniTVPlayer />}

      {/* Mobile Bottom Navigation - hidden when playing media or in Smart TV shell */}
      {!isPlayingMedia && isInterfaceVisible && !tvMode && <BottomNav />}

      {/* Sleep Timer Completion Toast */}
      {sleepCompletedMsg && (
        <div className="fixed top-4 right-4 z-50 px-4 py-3 rounded-2xl bg-[#10101a]/95 border border-indigo-500/40 text-xs text-indigo-100 shadow-2xl backdrop-blur-xl flex items-center gap-3 animate-fade-in">
          <span>{sleepCompletedMsg}</span>
          <button
            type="button"
            onClick={clearSleepMsg}
            className="text-indigo-300 hover:text-white font-semibold"
          >
            OK
          </button>
        </div>
      )}

      {/* Free Plan Interstitial Ad Modal (1 minute ad every 30 minutes of viewing) */}
      <InterstitialAdModal />

      {/* New Update Notification Alert Modal */}
      <UpdateNotificationModal />
    </div>
  );
}
