import React, { useEffect, useState } from 'react';
import { Tv, Download, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { AndroidBoxInstallModal } from './AndroidBoxInstallModal';

const DISMISS_KEY = 'novastream_android_box_banner_dismissed_at';
const DISMISS_TTL_MS = 24 * 60 * 60 * 1000;

export const AndroidBoxInstallBanner: React.FC = () => {
  const { isAndroidTV, isInstalled, isInstallable, browserName, install } = usePWAInstall();
  const [dismissed, setDismissed] = useState(true);
  const [showGuide, setShowGuide] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(DISMISS_KEY);
      if (!raw) {
        setDismissed(false);
        return;
      }
      const ts = Number(raw);
      if (!Number.isFinite(ts) || Date.now() - ts > DISMISS_TTL_MS) {
        setDismissed(false);
      }
    } catch {
      setDismissed(false);
    }
  }, []);

  if (!isAndroidTV || isInstalled || dismissed) {
    return null;
  }

  const handleDismiss = () => {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, String(Date.now()));
    } catch {}
  };

  const handleAction = async () => {
    if (isInstallable) {
      const ok = await install();
      if (ok) {
        setDismissed(true);
        return;
      }
    }
    setShowGuide(true);
  };

  return (
    <>
      <div className="bg-[#0e0e16] border-b border-white/[0.1] px-4 md:px-8 py-2.5 flex flex-wrap items-center justify-between gap-3 z-20">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[#E50914]/15 border border-[#E50914]/35 flex items-center justify-center shrink-0">
            <Tv className="w-4 h-4 text-[#E50914]" />
          </div>
          <div className="min-w-0">
            <p className="text-xs sm:text-sm font-semibold text-white truncate">
              Box Android détectée — Installez NOVASTREAM en plein écran
            </p>
            <p className="text-[11px] text-zinc-400 truncate">
              {isInstallable
                ? 'Installation rapide en 1 clic disponible pour votre écran TV.'
                : `Ajoutez l'application à l'écran d'accueil depuis ${browserName}.`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleAction}
            className="tv-focusable min-h-[38px] px-4 py-1.5 rounded-lg bg-[#E50914] hover:bg-[#f6121d] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>{isInstallable ? 'Installer' : 'Comment installer'}</span>
          </button>
          <button
            type="button"
            onClick={handleDismiss}
            className="tv-focusable min-h-[38px] px-3 py-1.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] text-zinc-300 hover:text-white text-xs font-medium flex items-center gap-1 transition-colors whitespace-nowrap"
            aria-label="Masquer la bannière d'installation"
          >
            <X className="w-3.5 h-3.5 shrink-0" />
            <span className="hidden sm:inline">Plus tard</span>
          </button>
        </div>
      </div>

      <AndroidBoxInstallModal
        isOpen={showGuide}
        onClose={() => setShowGuide(false)}
        onInstalled={() => setDismissed(true)}
      />
    </>
  );
};
