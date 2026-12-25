import React, { useState, useEffect, useCallback, lazy, Suspense } from 'react';
import { Routes, Route, useLocation, Link } from 'react-router-dom';
import { ShieldAlert, Search } from 'lucide-react';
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
import { useEPGReminderStore } from './store/useEPGReminderStore';
import { EPGReminderToast } from './components/tv/EPGReminderModal';
import { useRadioAlarmStore } from './store/useRadioAlarmStore';
import { RadioAlarmToast } from './components/radio/RadioAlarmModal';
import { SpotlightSearchModal } from './components/common/SpotlightSearchModal';
import { AndroidBoxInstallBanner } from './components/common/AndroidBoxInstallBanner';
import { PWAInstallButton } from './components/common/PWAInstallButton';
import { detectAndroidTVEnvironment } from './hooks/usePWAInstall';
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
  const [splashDone, setSplashDone] = useState(false);
  const [isSpotlightOpen, setIsSpotlightOpen] = useState(false);

  // Global Spotlight search shortcut (Cmd/Ctrl+K or /) and custom open event
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSpotlightOpen((prev) => !prev);
        return;
      }
      if (e.key === '/' && !e.metaKey && !e.ctrlKey && !e.altKey) {
        const target = e.target as HTMLElement | null;
        const tag = target?.tagName;
        if (
          tag === 'INPUT' ||
          tag === 'TEXTAREA' ||
          tag === 'SELECT' ||
          target?.isContentEditable
        ) {
          return;
        }
        e.preventDefault();
        setIsSpotlightOpen(true);
      }
    };

    const handleOpenEvent = () => setIsSpotlightOpen(true);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('novastream:open-spotlight', handleOpenEvent);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('novastream:open-spotlight', handleOpenEvent);
    };
  }, []);

  const handleSplashComplete = useCallback(() => {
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

  // Auto-enable TV Mode when launched from ?tv=1 shortcut or standalone Android TV Box
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const tvParam = params.get('tv');
      if (tvParam === '1') {
        useAppStore.getState().setTVMode(true);
        return;
      }
      const isStandalone =
        window.matchMedia?.('(display-mode: standalone)').matches ||
        window.matchMedia?.('(display-mode: fullscreen)').matches;
      const { isAndroidTV } = detectAndroidTVEnvironment();
      const autoKey = 'novastream_tv_auto_applied';
      if (isStandalone && isAndroidTV && !sessionStorage.getItem(autoKey)) {
        sessionStorage.setItem(autoKey, '1');
        useAppStore.getState().setTVMode(true);
      }
    } catch {}
  }, []);

  // Prevent screen sleep / standby mode across computers, phones, tablets, and smart TVs
  useWakeLock();

  // Scroll to top on page navigation
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [location.pathname]);

  // Periodic EPG Program Reminder verification (every 15 seconds)
  useEffect(() => {
    const check = () => useEPGReminderStore.getState().checkAndTriggerReminders();
    check();
    const interval = setInterval(check, 15000);
    return () => clearInterval(interval);
  }, []);

  // Periodic Radio Alarm Clock verification (every 15 seconds) with progressive volume fade-in
  useEffect(() => {
    let fadeTimer: ReturnType<typeof setInterval> | null = null;
    const check = () => {
      const sources = useAppStore.getState().sources;
      useRadioAlarmStore.getState().checkAndTriggerAlarms(sources, (station, fadeInSeconds) => {
        const audioState = useAudioStore.getState();
        const targetVol = audioState.volume > 0.05 ? audioState.volume : 0.8;
        if (fadeTimer) clearInterval(fadeTimer);

        if (fadeInSeconds > 0) {
          audioState.setVolume(0.05);
          if (audioState.isMuted) audioState.toggleMute();
          audioState.playTrack(station);

          const steps = 20;
          const stepMs = (fadeInSeconds * 1000) / steps;
          let step = 0;
          fadeTimer = setInterval(() => {
            step += 1;
            const nextVol = Math.min(targetVol, 0.05 + ((targetVol - 0.05) * step) / steps);
            useAudioStore.getState().setVolume(Number(nextVol.toFixed(2)));
            if (step >= steps && fadeTimer) {
              clearInterval(fadeTimer);
              fadeTimer = null;
            }
          }, stepMs);
        } else {
          if (audioState.isMuted) audioState.toggleMute();
          audioState.playTrack(station);
        }
      });
    };
    check();
    const interval = setInterval(check, 15000);
    return () => {
      clearInterval(interval);
      if (fadeTimer) clearInterval(fadeTimer);
    };
  }, []);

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
                  <button
                    type="button"
                    onClick={() => setIsSpotlightOpen(true)}
                    className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-zinc-200 flex items-center justify-center transition-colors shrink-0"
                    title="Recherche rapide"
                    aria-label="Recherche rapide"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                  <PWAInstallButton variant="compact" />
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

            {/* Android TV Box Install Prompt Banner (shown only on Android TV Boxes when not yet installed) */}
            {!isPlayingMedia && isInterfaceVisible && <AndroidBoxInstallBanner />}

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

      {/* Global In-App EPG Program Reminder Alert Toast */}
      <EPGReminderToast />

      {/* Global Scheduled Radio Alarm Wake-Up Toast */}
      <RadioAlarmToast />

      {/* Global Spotlight Universal Search Modal */}
      <SpotlightSearchModal
        isOpen={isSpotlightOpen}
        onClose={() => setIsSpotlightOpen(false)}
      />
    </div>
  );
}
