import React, { useEffect, useState } from 'react';
import {
  Tv,
  X,
  Download,
  Copy,
  Check,
  QrCode,
  ExternalLink,
  CheckCircle2,
  Compass,
} from 'lucide-react';
import QRCode from 'qrcode';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useAppStore } from '../../store/useAppStore';

interface AndroidBoxInstallModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInstalled?: () => void;
}

export const AndroidBoxInstallModal: React.FC<AndroidBoxInstallModalProps> = ({
  isOpen,
  onClose,
  onInstalled,
}) => {
  const { isInstallable, isInstalled, browserName, install, getTVLaunchUrl } = usePWAInstall();
  const { tvMode, setTVMode } = useAppStore();
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [installing, setInstalling] = useState(false);

  const tvUrl = getTVLaunchUrl();

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    QRCode.toDataURL(tvUrl, {
      width: 180,
      margin: 1,
      color: {
        dark: '#050507',
        light: '#FFFFFF',
      },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl('');
      });
    return () => {
      active = false;
    };
  }, [isOpen, tvUrl]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleDirectInstall = async () => {
    setInstalling(true);
    const ok = await install();
    setInstalling(false);
    if (ok) {
      onInstalled?.();
      onClose();
    }
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(tvUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      try {
        const input = document.createElement('textarea');
        input.value = tvUrl;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        document.execCommand('copy');
        document.body.removeChild(input);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      } catch {}
    }
  };

  const getBrowserSteps = () => {
    const b = browserName.toLowerCase();
    if (b.includes('tv bro')) {
      return [
        <>Appuyez sur le bouton <strong>Menu</strong> de votre télécommande (ou l'icône <strong>≡</strong> en bas de l'écran).</>,
        <>Sélectionnez <strong>Ajouter aux favoris</strong> ou <strong>Ajouter à l'écran d'accueil</strong> pour créer un raccourci TV.</>,
        <>Activez le <strong>Mode plein écran</strong> dans TV Bro pour masquer la barre d'adresse.</>,
      ];
    }
    if (b.includes('puffin')) {
      return [
        <>Ouvrez le menu <strong>⋮</strong> en haut à droite de Puffin TV.</>,
        <>Choisissez <strong>Ajouter à l'écran d'accueil</strong> (ou <strong>Add to Home</strong>).</>,
        <>Lancez l'icône NOVASTREAM directement depuis votre écran d'accueil Android TV.</>,
      ];
    }
    if (b.includes('silk')) {
      return [
        <>Appuyez sur le bouton <strong>Menu</strong> (☰) sur la télécommande Fire TV.</>,
        <>Sélectionnez <strong>Ajouter aux signets</strong> puis <strong>Épingler à l'accueil</strong> si disponible.</>,
        <>Ouvrez NOVASTREAM en plein écran pour profiter du contrôle 2D par flèches.</>,
      ];
    }
    if (b.includes('downloader')) {
      return [
        <>Dans <strong>Downloader</strong>, appuyez sur le bouton <strong>Menu</strong> (☰) de la télécommande.</>,
        <>Sélectionnez <strong>Add Current Page to Favorites</strong> pour sauvegarder le lien direct.</>,
        <>Pour une icône native sur l'écran d'accueil de la box, ouvrez le même lien dans <strong>Chrome</strong> ou <strong>TV Bro</strong>.</>,
      ];
    }
    return [
      <>Ouvrez le menu <strong>⋮</strong> (trois points) en haut à droite de <strong>{browserName}</strong>.</>,
      <>Sélectionnez <strong>Installer l'application</strong> ou <strong>Ajouter à l'écran d'accueil</strong>.</>,
      <>Confirmez l'installation : l'icône <strong>NOVASTREAM</strong> apparaîtra sur l'écran d'accueil de votre Box Android et s'ouvrira en plein écran.</>,
    ];
  };

  const steps = getBrowserSteps();

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="android-box-install-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-2xl rounded-2xl bg-[#0c0c12] border border-white/[0.12] shadow-2xl overflow-hidden my-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-5 sm:px-6 py-4 sm:py-5 border-b border-white/[0.08]">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="w-11 h-11 rounded-xl bg-[#E50914]/15 border border-[#E50914]/35 flex items-center justify-center shrink-0">
              <Tv className="w-5 h-5 text-[#E50914]" />
            </div>
            <div className="min-w-0">
              <h2
                id="android-box-install-title"
                className="text-base sm:text-lg font-bold text-white leading-tight"
              >
                Installer NOVASTREAM sur Box Android
              </h2>
              <p className="text-xs text-zinc-400 mt-0.5 truncate">
                Navigateur détecté : <span className="text-zinc-200 font-medium">{browserName}</span>
                {isInstalled && (
                  <span className="ml-2 text-emerald-400 font-medium">· Déjà installé</span>
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="tv-focusable min-w-[40px] min-h-[40px] rounded-xl bg-white/[0.05] hover:bg-white/[0.12] text-zinc-300 hover:text-white flex items-center justify-center transition-colors shrink-0"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 sm:p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Option 1: Native 1-Click Install (when supported by Box browser) */}
          {isInstallable && !isInstalled && (
            <div className="p-4 rounded-xl bg-[#E50914]/10 border border-[#E50914]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <p className="text-sm font-semibold text-white flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Installation directe en 1 clic disponible</span>
                </p>
                <p className="text-xs text-zinc-300 leading-relaxed">
                  Votre navigateur permet d'installer NOVASTREAM immédiatement comme application plein écran sur votre box.
                </p>
              </div>
              <button
                type="button"
                onClick={handleDirectInstall}
                disabled={installing}
                className="tv-focusable min-h-[44px] px-5 py-2.5 rounded-xl bg-[#E50914] hover:bg-[#f6121d] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors shrink-0 disabled:opacity-60"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>{installing ? 'Installation...' : 'Installer maintenant'}</span>
              </button>
            </div>
          )}

          {/* Option 2: Guided steps tailored to the browser */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold text-white flex items-center gap-2">
              <Compass className="w-4 h-4 text-zinc-400 shrink-0" />
              <span>
                {isInstallable
                  ? 'Ou installer manuellement via le menu'
                  : `Étapes d'installation dans ${browserName}`}
              </span>
            </h3>
            <ol className="space-y-2.5">
              {steps.map((stepContent, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 p-3 rounded-xl bg-white/[0.04] border border-white/[0.07] text-sm text-zinc-200 leading-relaxed"
                >
                  <span className="w-6 h-6 rounded-lg bg-[#E50914]/20 text-[#ff6b72] font-mono text-xs font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{stepContent}</span>
                </li>
              ))}
            </ol>
            {!isInstallable && (
              <p className="text-xs text-zinc-400 leading-relaxed">
                Astuce : Si votre navigateur intégré ne propose pas l'installation sur l'écran d'accueil, ouvrez le lien ci-dessous dans <strong>TV Bro</strong> ou <strong>Google Chrome</strong> pour Android TV.
              </p>
            )}
          </div>

          {/* Option 3: Direct TV Mode link & QR Code */}
          <div className="pt-4 border-t border-white/[0.08] flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <div className="flex-1 min-w-0 space-y-2 w-full">
              <p className="text-xs font-semibold text-zinc-300 flex items-center gap-1.5">
                <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
                <span>Lien direct Version Télé (à ouvrir ou mettre en favori sur la box)</span>
              </p>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={tvUrl}
                  aria-label="Lien direct Version Télé"
                  className="flex-1 min-w-0 h-11 px-3 rounded-xl bg-black/60 border border-white/[0.12] text-xs font-mono text-zinc-200 select-all focus:outline-none focus:border-[#E50914]"
                />
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="tv-focusable h-11 px-4 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/[0.12] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-4 h-4 text-emerald-400" />
                      <span>Copié</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-4 h-4" />
                      <span>Copier</span>
                    </>
                  )}
                </button>
              </div>
              <p className="text-[11px] text-zinc-500">
                Ce lien active automatiquement le Mode Télé adapté à la télécommande (Flèches + OK).
              </p>
            </div>

            {qrDataUrl && (
              <div className="flex flex-col items-center gap-1.5 shrink-0 self-center sm:self-auto">
                <div className="p-2 rounded-xl bg-white shadow-lg">
                  <img
                    src={qrDataUrl}
                    alt="QR Code lien Version Télé NOVASTREAM"
                    className="w-24 h-24 block"
                  />
                </div>
                <span className="text-[11px] text-zinc-400 flex items-center gap-1">
                  <QrCode className="w-3 h-3" />
                  Scanner
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 bg-white/[0.02] border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-3">
          {!tvMode ? (
            <button
              type="button"
              onClick={() => {
                setTVMode(true);
                onClose();
              }}
              className="tv-focusable min-h-[44px] px-4 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/[0.12] text-white text-xs font-semibold flex items-center gap-2 transition-colors"
            >
              <Tv className="w-4 h-4 text-[#E50914]" />
              <span>Activer le Mode Télé maintenant</span>
            </button>
          ) : (
            <span className="text-xs text-emerald-400 font-medium flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Mode Télé actif
            </span>
          )}

          <button
            type="button"
            onClick={onClose}
            className="tv-focusable min-h-[44px] px-5 py-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.16] text-white text-xs font-semibold transition-colors ml-auto"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};
