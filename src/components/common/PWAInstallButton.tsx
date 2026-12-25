import React, { useState } from 'react';
import { Download, Smartphone, Tv, X, CheckCircle2 } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { AndroidBoxInstallModal } from './AndroidBoxInstallModal';

export interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'compact' | 'card';
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'sidebar',
  className = '',
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroidTV, browserName, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const [showAndroidBoxGuide, setShowAndroidBoxGuide] = useState(false);
  const [installedJustNow, setInstalledJustNow] = useState(false);

  const markInstalledToast = () => {
    setInstalledJustNow(true);
    setTimeout(() => setInstalledJustNow(false), 4000);
  };

  // Suppress floating/sidebar/compact triggers when already running in standalone mode
  if (isInstalled && !installedJustNow && variant !== 'card') {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const success = await install();
      if (success) {
        markInstalledToast();
        return;
      }
    }
    if (isIOS) {
      setShowIOSGuide(true);
      return;
    }
    setShowAndroidBoxGuide(true);
  };

  // Card variant for SettingsPage: always accessible so users can install or get Box TV instructions from any device
  if (variant === 'card') {
    return (
      <>
        <div className={`flex flex-wrap items-center gap-2.5 ${className}`}>
          {isInstalled ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Application installée sur cet appareil</span>
            </div>
          ) : isInstallable ? (
            <button
              type="button"
              onClick={handleInstallClick}
              className="tv-focusable min-h-[42px] px-4 py-2.5 rounded-xl bg-[#E50914] hover:bg-[#f6121d] text-white text-xs font-semibold flex items-center gap-2 transition-colors shadow-lg shadow-red-950/30"
            >
              <Download className="w-4 h-4 shrink-0" />
              <span>{isAndroidTV ? 'Installer sur Box Android' : "Installer l'application"}</span>
            </button>
          ) : isIOS ? (
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="tv-focusable min-h-[42px] px-4 py-2.5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/[0.12] text-white text-xs font-semibold flex items-center gap-2 transition-colors"
            >
              <Smartphone className="w-4 h-4 text-zinc-300 shrink-0" />
              <span>Guide d'installation iOS</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setShowAndroidBoxGuide(true)}
            className="tv-focusable min-h-[42px] px-4 py-2.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] text-white text-xs font-semibold flex items-center gap-2 transition-colors"
          >
            <Tv className="w-4 h-4 text-[#E50914] shrink-0" />
            <span>Guide Box Android ({browserName})</span>
          </button>
        </div>

        <AndroidBoxInstallModal
          isOpen={showAndroidBoxGuide}
          onClose={() => setShowAndroidBoxGuide(false)}
          onInstalled={markInstalledToast}
        />

        {showIOSGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
            <div className="w-full max-w-sm rounded-2xl bg-[#0c0c12] p-6 shadow-2xl border border-white/[0.12]">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-[#E50914]/15 border border-[#E50914]/35 flex items-center justify-center">
                    <Smartphone className="w-4 h-4 text-[#E50914]" />
                  </div>
                  <h3 className="text-base font-bold text-white">Installer sur iPhone / iPad</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowIOSGuide(false)}
                  className="text-white/60 hover:text-white p-1.5 rounded-lg hover:bg-white/10"
                  aria-label="Fermer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-2.5 text-xs text-zinc-200 leading-relaxed">
                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.06]">
                  <span className="flex-shrink-0 w-5 h-5 rounded-md bg-[#E50914]/20 text-[#ff6b72] flex items-center justify-center font-bold">1</span>
                  <span>Touchez l'icône de <strong>Partage</strong> dans la barre Safari.</span>
                </div>
                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.06]">
                  <span className="flex-shrink-0 w-5 h-5 rounded-md bg-[#E50914]/20 text-[#ff6b72] flex items-center justify-center font-bold">2</span>
                  <span>Faites défiler vers le bas et touchez <strong>Sur l'écran d'accueil</strong>.</span>
                </div>
                <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.06]">
                  <span className="flex-shrink-0 w-5 h-5 rounded-md bg-[#E50914]/20 text-[#ff6b72] flex items-center justify-center font-bold">3</span>
                  <span>Touchez <strong>Ajouter</strong> en haut à droite. NOVASTREAM apparaîtra sur votre écran d'accueil.</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="mt-5 w-full rounded-xl bg-[#E50914] hover:bg-[#f6121d] py-2.5 text-xs font-semibold text-white transition"
              >
                Compris
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  // Compact variant for TVEditionShell header / mobile bar
  if (variant === 'compact') {
    const shouldShow = isInstallable || isAndroidTV || isIOS;
    if (!shouldShow && !installedJustNow) return null;

    return (
      <>
        {!isInstalled && shouldShow && (
          <button
            type="button"
            onClick={handleInstallClick}
            className={`tv-focusable h-9 px-3 rounded-lg bg-[#E50914] hover:bg-[#f6121d] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${className}`}
            title={isAndroidTV ? 'Installer NOVASTREAM sur Box Android' : "Installer l'application"}
            aria-label={isAndroidTV ? 'Installer sur Box Android' : "Installer l'application"}
          >
            {isAndroidTV ? <Tv className="w-3.5 h-3.5 shrink-0" /> : <Download className="w-3.5 h-3.5 shrink-0" />}
            <span className="hidden sm:inline">
              {isAndroidTV ? 'Installer Box TV' : 'Installer'}
            </span>
          </button>
        )}

        <AndroidBoxInstallModal
          isOpen={showAndroidBoxGuide}
          onClose={() => setShowAndroidBoxGuide(false)}
          onInstalled={markInstalledToast}
        />

        {installedJustNow && (
          <div className="fixed bottom-20 right-4 z-50 bg-[#0e1410]/95 border border-emerald-500/40 p-3 rounded-xl flex items-center gap-2 text-emerald-300 text-sm shadow-xl backdrop-blur-md">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <span>Application installée avec succès !</span>
          </div>
        )}
      </>
    );
  }

  // Default sidebar variant
  return (
    <>
      {isInstallable && (
        <button
          type="button"
          onClick={handleInstallClick}
          className={`w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg bg-[#E50914] hover:bg-[#f6121d] text-white shadow-lg shadow-red-950/40 transition-colors border border-red-500/30 tv-focusable ${className}`}
          title={
            isAndroidTV
              ? 'Installer NOVASTREAM sur votre Box Android'
              : 'Installer NOVASTREAM comme application PWA'
          }
        >
          {isAndroidTV ? (
            <Tv className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <Download className="w-3.5 h-3.5 shrink-0" />
          )}
          <span>{isAndroidTV ? 'Installer sur Box TV' : "Installer l'app"}</span>
        </button>
      )}

      {!isInstallable && isAndroidTV && (
        <button
          type="button"
          onClick={() => setShowAndroidBoxGuide(true)}
          className={`w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-semibold rounded-lg bg-[#E50914]/90 hover:bg-[#E50914] text-white transition-colors border border-red-500/30 tv-focusable ${className}`}
          title="Afficher le guide d'installation pour Box Android"
        >
          <Tv className="w-3.5 h-3.5 shrink-0" />
          <span>Installer sur Box TV</span>
        </button>
      )}

      {isIOS && !isInstallable && (
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-white/90 hover:text-white transition tv-focusable ${className}`}
        >
          <Smartphone className="w-3.5 h-3.5 text-zinc-300" />
          <span>Installer (iOS)</span>
        </button>
      )}

      {installedJustNow && (
        <div className="fixed bottom-20 right-4 z-50 bg-[#0e1410]/95 p-3 rounded-xl flex items-center gap-2 border border-emerald-500/40 text-emerald-300 text-sm shadow-xl backdrop-blur-md">
          <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          <span>Application installée avec succès !</span>
        </div>
      )}

      <AndroidBoxInstallModal
        isOpen={showAndroidBoxGuide}
        onClose={() => setShowAndroidBoxGuide(false)}
        onInstalled={markInstalledToast}
      />

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[#0c0c12] p-6 shadow-2xl border border-white/[0.12]">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-[#E50914]/15 border border-[#E50914]/35 flex items-center justify-center">
                  <Smartphone className="w-4 h-4 text-[#E50914]" />
                </div>
                <h3 className="text-base font-bold text-white">Installer sur iPhone / iPad</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="text-white/60 hover:text-white p-1.5 rounded-lg hover:bg-white/10"
                aria-label="Fermer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-2.5 text-xs text-zinc-200 leading-relaxed">
              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.06]">
                <span className="flex-shrink-0 w-5 h-5 rounded-md bg-[#E50914]/20 text-[#ff6b72] flex items-center justify-center font-bold">1</span>
                <span>Touchez l'icône de <strong>Partage</strong> dans la barre Safari.</span>
              </div>
              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.06]">
                <span className="flex-shrink-0 w-5 h-5 rounded-md bg-[#E50914]/20 text-[#ff6b72] flex items-center justify-center font-bold">2</span>
                <span>Faites défiler vers le bas et touchez <strong>Sur l'écran d'accueil</strong>.</span>
              </div>
              <div className="flex items-start gap-2.5 p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.06]">
                <span className="flex-shrink-0 w-5 h-5 rounded-md bg-[#E50914]/20 text-[#ff6b72] flex items-center justify-center font-bold">3</span>
                <span>Touchez <strong>Ajouter</strong> en haut à droite. NOVASTREAM apparaîtra sur votre écran d'accueil.</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-5 w-full rounded-xl bg-[#E50914] hover:bg-[#f6121d] py-2.5 text-xs font-semibold text-white transition"
            >
              Compris
            </button>
          </div>
        </div>
      )}
    </>
  );
};
