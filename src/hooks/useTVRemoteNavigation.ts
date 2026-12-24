import { useEffect } from 'react';
import { useAppStore } from '../store/useAppStore';

export function isSmartTVDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  return /Android TV|GoogleTV|SMART-TV|SmartTV|Tizen|Web0S|webOS|BRAVIA|AFTB|AFTT|AFTM|AFTN|FireTV|CrKey|AppleTV|NetCast|Viera|Xbox|PlayStation/i.test(
    ua
  );
}

function getVisibleFocusables(): HTMLElement[] {
  const candidates = Array.from(
    document.querySelectorAll('.tv-focusable, button:not([disabled]), a[href], input:not([disabled]), select:not([disabled])')
  ) as HTMLElement[];

  return candidates.filter((el) => {
    if (el.getAttribute('aria-hidden') === 'true') return false;
    if (el.tabIndex < 0 && !el.classList.contains('tv-focusable')) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none' || style.visibility === 'hidden' || style.opacity === '0') {
      return false;
    }
    const rect = el.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  });
}

function findSpatialNeighbor(
  current: HTMLElement,
  direction: 'up' | 'down' | 'left' | 'right',
  candidates: HTMLElement[]
): HTMLElement | null {
  const curRect = current.getBoundingClientRect();
  const curCx = curRect.left + curRect.width / 2;
  const curCy = curRect.top + curRect.height / 2;

  let best: HTMLElement | null = null;
  let bestScore = Infinity;

  for (const el of candidates) {
    if (el === current) continue;
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height / 2;

    const dx = cx - curCx;
    const dy = cy - curCy;

    let primary = 0;
    let secondary = 0;
    let isCandidate = false;

    if (direction === 'right') {
      isCandidate = dx > 8;
      primary = dx;
      secondary = Math.abs(dy);
    } else if (direction === 'left') {
      isCandidate = dx < -8;
      primary = -dx;
      secondary = Math.abs(dy);
    } else if (direction === 'down') {
      isCandidate = dy > 8;
      primary = dy;
      secondary = Math.abs(dx);
    } else if (direction === 'up') {
      isCandidate = dy < -8;
      primary = -dy;
      secondary = Math.abs(dx);
    }

    if (!isCandidate) continue;

    // Heavily prefer aligned rows/columns (same horizontal or vertical band)
    const aligned =
      direction === 'left' || direction === 'right'
        ? Math.min(curRect.bottom, r.bottom) - Math.max(curRect.top, r.top) > 0
        : Math.min(curRect.right, r.right) - Math.max(curRect.left, r.left) > 0;

    const score = primary + secondary * (aligned ? 1.4 : 3.4);
    if (score < bestScore) {
      bestScore = score;
      best = el;
    }
  }

  return best;
}

export function useTVRemoteNavigation() {
  const tvMode = useAppStore((s) => s.tvMode);
  const setTVMode = useAppStore((s) => s.setTVMode);

  // Auto-enable TV Mode when launched with ?tv=1 or detected Smart TV browser (once per session)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get('tv') === '1' && !tvMode) {
        setTVMode(true);
        return;
      }
      if (!sessionStorage.getItem('novastream_tv_autocheck')) {
        sessionStorage.setItem('novastream_tv_autocheck', '1');
        if (isSmartTVDevice() && !tvMode) {
          setTVMode(true);
        }
      }
    } catch {}
  }, [tvMode, setTVMode]);

  useEffect(() => {
    if (!tvMode) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const activeEl = document.activeElement as HTMLElement | null;
      const isTextInput =
        activeEl &&
        (['INPUT', 'TEXTAREA', 'SELECT'].includes(activeEl.tagName) || activeEl.isContentEditable);

      // Let players handle their own directional zapping if inside full-screen player container
      if (activeEl?.closest('[data-tv-custom-nav="true"]') || document.querySelector('[data-tv-player-active="true"]')) {
        if (['ArrowUp', 'ArrowDown'].includes(e.key) && !isTextInput) {
          return;
        }
      }

      if (isTextInput) {
        if (e.key === 'Escape') {
          activeEl?.blur();
        }
        return;
      }

      const directionMap: Record<string, 'up' | 'down' | 'left' | 'right'> = {
        ArrowUp: 'up',
        ArrowDown: 'down',
        ArrowLeft: 'left',
        ArrowRight: 'right'
      };

      const dir = directionMap[e.key];
      if (dir) {
        const focusables = getVisibleFocusables();
        if (focusables.length === 0) return;
        e.preventDefault();

        if (!activeEl || !focusables.includes(activeEl)) {
          const first = focusables[0];
          first?.focus();
          first?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
          return;
        }

        const neighbor = findSpatialNeighbor(activeEl, dir, focusables);
        if (neighbor) {
          neighbor.focus({ preventScroll: true });
          neighbor.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
        }
        return;
      }

      if (e.key === 'Enter') {
        if (
          activeEl &&
          activeEl !== document.body &&
          activeEl.tagName !== 'BUTTON' &&
          activeEl.tagName !== 'A' &&
          activeEl.tagName !== 'INPUT'
        ) {
          e.preventDefault();
          activeEl.click();
        }
        return;
      }

      // Smart TV remote Back button support
      if (e.key === 'Backspace' || e.key === 'XF86Back' || e.key === 'BrowserBack') {
        e.preventDefault();
        const evt = new CustomEvent('novastream:tv-back', { cancelable: true });
        const notCancelled = window.dispatchEvent(evt);
        if (notCancelled && window.history.length > 1) {
          window.history.back();
        }
        return;
      }

      // Hardware Media Play/Pause button
      if (e.key === 'MediaPlayPause' || e.key === 'MediaPlay' || e.key === 'MediaPause') {
        const media = document.querySelector('video, audio') as HTMLMediaElement | null;
        if (media) {
          e.preventDefault();
          if (media.paused) media.play().catch(() => {});
          else media.pause();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    // Ensure initial focus when entering TV mode
    const timer = setTimeout(() => {
      const currentActive = document.activeElement as HTMLElement | null;
      if (!currentActive || currentActive === document.body) {
        const focusables = getVisibleFocusables();
        focusables[0]?.focus();
      }
    }, 120);

    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [tvMode]);
}
