import { useCallback, useEffect, useState } from 'react';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export type InstallPlatform = 'android-tv' | 'android' | 'ios' | 'desktop';

const PROMPT_EVENT_NAME = 'novastream:pwa-prompt-updated';

// Module-level cache so deferredPrompt survives route transitions and late mounts
let cachedDeferredPrompt: BeforeInstallPromptEvent | null = null;
let listenersInitialized = false;

function initGlobalListeners() {
  if (typeof window === 'undefined' || listenersInitialized) return;
  listenersInitialized = true;

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    cachedDeferredPrompt = e as BeforeInstallPromptEvent;
    window.dispatchEvent(new CustomEvent(PROMPT_EVENT_NAME));
  });

  window.addEventListener('appinstalled', () => {
    cachedDeferredPrompt = null;
    window.dispatchEvent(new CustomEvent(PROMPT_EVENT_NAME, { detail: { installed: true } }));
  });
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const isStandaloneMedia =
    window.matchMedia?.('(display-mode: standalone)').matches ||
    window.matchMedia?.('(display-mode: fullscreen)').matches ||
    window.matchMedia?.('(display-mode: minimal-ui)').matches;
  const isIOSStandalone =
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  const isAndroidTWA = document.referrer?.startsWith('android-app://');
  return Boolean(isStandaloneMedia || isIOSStandalone || isAndroidTWA);
}

function detectBrowserName(ua: string): string {
  if (/tv\s?bro|tvbro/.test(ua)) return 'TV Bro';
  if (/puffin/.test(ua)) return 'Puffin TV';
  if (/silk\//.test(ua)) return 'Amazon Silk';
  if (/kiwi/.test(ua)) return 'Kiwi Browser';
  if (/downloader/.test(ua)) return 'Downloader';
  if (/samsungbrowser/.test(ua)) return 'Samsung Internet';
  if (/edg(a|ios)?\//.test(ua)) return 'Edge';
  if (/firefox|fxios/.test(ua)) return 'Firefox';
  if (/chrome|crios|chromium/.test(ua)) return 'Chrome';
  if (/safari/.test(ua)) return 'Safari';
  return 'Navigateur TV';
}

export function detectAndroidTVEnvironment(): {
  isAndroid: boolean;
  isAndroidTV: boolean;
  isIOS: boolean;
  browserName: string;
  platform: InstallPlatform;
} {
  if (typeof window === 'undefined') {
    return {
      isAndroid: false,
      isAndroidTV: false,
      isIOS: false,
      browserName: 'Navigateur',
      platform: 'desktop',
    };
  }

  const ua = window.navigator.userAgent.toLowerCase();
  const isIOS = /iphone|ipad|ipod/.test(ua);
  const isAndroid = /android/.test(ua);

  const hasTVKeyword =
    /android tv|googletv|google tv|smart-tv|smarttv|tv\s?bro|tvbro|puffin\s?tv|puffintv|aftb|aftm|aftt|afts|aftss|aftkrt|aftmm|aftka|aftkm|aftn|afteu|aftso|mibox|mi\s?box|shield|bravia|leanback|crkey|chromecast|downloader|silk\/|hbbtv|netcast|web0s|webos|tizen|philipstv|hisense|viera|aquos|x96|h96|t95|tx6|beelink|mecool|formuler|onn\.|vizio|roku/.test(
      ua
    );

  // Heuristic: Android device without "mobile" token in landscape large viewport (typical Android TV Box)
  const isTabletOrBoxAndroid =
    isAndroid &&
    !/mobile/.test(ua) &&
    window.innerWidth >= 960 &&
    window.innerWidth > window.innerHeight;

  const isCoarsePointerLarge =
    isAndroid &&
    window.matchMedia?.('(hover: none)').matches &&
    window.innerWidth >= 1024;

  const isAndroidTV = hasTVKeyword || isTabletOrBoxAndroid || isCoarsePointerLarge;
  const browserName = detectBrowserName(ua);

  let platform: InstallPlatform = 'desktop';
  if (isAndroidTV) platform = 'android-tv';
  else if (isAndroid) platform = 'android';
  else if (isIOS) platform = 'ios';

  return { isAndroid, isAndroidTV, isIOS, browserName, platform };
}

export function getTVLaunchUrl(): string {
  if (typeof window === 'undefined') return 'https://novastream.app/?tv=1&source=pwa';
  return `${window.location.origin}/?tv=1&source=pwa`;
}

export function usePWAInstall() {
  initGlobalListeners();

  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(
    () => cachedDeferredPrompt
  );
  const [isInstalled, setIsInstalled] = useState<boolean>(() => detectStandalone());
  const [env, setEnv] = useState(() => detectAndroidTVEnvironment());

  useEffect(() => {
    setIsInstalled(detectStandalone());
    setEnv(detectAndroidTVEnvironment());
    setDeferredPrompt(cachedDeferredPrompt);

    const handlePromptUpdate = (e: Event) => {
      const custom = e as CustomEvent<{ installed?: boolean }>;
      if (custom.detail?.installed) {
        setIsInstalled(true);
      }
      setDeferredPrompt(cachedDeferredPrompt);
    };

    const handleResize = () => {
      setEnv(detectAndroidTVEnvironment());
    };

    const mql = window.matchMedia?.('(display-mode: standalone)');
    const handleDisplayMode = () => setIsInstalled(detectStandalone());

    window.addEventListener(PROMPT_EVENT_NAME, handlePromptUpdate);
    window.addEventListener('resize', handleResize);
    mql?.addEventListener?.('change', handleDisplayMode);

    return () => {
      window.removeEventListener(PROMPT_EVENT_NAME, handlePromptUpdate);
      window.removeEventListener('resize', handleResize);
      mql?.removeEventListener?.('change', handleDisplayMode);
    };
  }, []);

  const install = useCallback(async () => {
    const promptEvent = cachedDeferredPrompt || deferredPrompt;
    if (!promptEvent) return false;
    try {
      await promptEvent.prompt();
      const { outcome } = await promptEvent.userChoice;
      if (outcome === 'accepted') {
        cachedDeferredPrompt = null;
        setDeferredPrompt(null);
        setIsInstalled(true);
        return true;
      }
    } catch (err) {
      console.warn('PWA install prompt failed:', err);
    }
    return false;
  }, [deferredPrompt]);

  return {
    isInstallable: Boolean(deferredPrompt),
    isInstalled,
    isStandalone: isInstalled,
    isIOS: env.isIOS,
    isAndroid: env.isAndroid,
    isAndroidTV: env.isAndroidTV,
    browserName: env.browserName,
    platform: env.platform,
    install,
    getTVLaunchUrl,
  };
}
