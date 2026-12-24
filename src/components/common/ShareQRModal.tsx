import React, { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  X,
  Copy,
  Check,
  Download,
  MessageCircle,
  MessageSquare,
  Share2,
  Tv,
  Radio,
  Film,
  QrCode
} from 'lucide-react';
import type { MediaItem } from '../../store/useAppStore';

interface ShareQRModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: MediaItem | null;
}

export function buildMediaShareUrl(item: MediaItem): string {
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  if (item.type === 'live') {
    return `${origin}/tv/${encodeURIComponent(item.id)}`;
  }
  if (item.type === 'radio') {
    return `${origin}/radio?station=${encodeURIComponent(item.id)}`;
  }
  return `${origin}/library?item=${encodeURIComponent(item.id)}`;
}

export function ShareQRModal({ isOpen, onClose, item }: ShareQRModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [qrError, setQrError] = useState(false);

  const shareUrl = useMemo(() => (item ? buildMediaShareUrl(item) : ''), [item]);

  const itemKindLabel = useMemo(() => {
    if (!item) return 'Contenu';
    if (item.type === 'live') return 'Chaîne TV en direct';
    if (item.type === 'radio') return 'Station Radio';
    if (item.type === 'series') return 'Série';
    return 'Film';
  }, [item]);

  const shareMessage = useMemo(() => {
    if (!item) return '';
    const verb =
      item.type === 'radio'
        ? `Écoute ${item.title} en direct`
        : item.type === 'live'
          ? `Regarde ${item.title} en direct`
          : `Découvre ${item.title}`;
    return `${verb} sur NovaStream :\n${shareUrl}`;
  }, [item, shareUrl]);

  useEffect(() => {
    if (!isOpen || !shareUrl) {
      setQrDataUrl(null);
      setQrError(false);
      return;
    }

    let cancelled = false;
    setQrError(false);

    QRCode.toDataURL(shareUrl, {
      width: 360,
      margin: 2,
      errorCorrectionLevel: 'M',
      color: {
        dark: '#09090d',
        light: '#ffffff'
      }
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setQrError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [isOpen, shareUrl]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !item) return null;

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      const input = document.createElement('input');
      input.value = shareUrl;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    }
  };

  const handleDownloadQR = () => {
    if (!qrDataUrl) return;
    const safeName = item.title
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '_')
      .slice(0, 32);
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `qr_${safeName || 'novastream'}.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleNativeShare = async () => {
    if (!canNativeShare) return;
    try {
      await navigator.share({
        title: item.title,
        text: `${item.title} (${itemKindLabel})`,
        url: shareUrl
      });
    } catch {
      // User dismissed native share sheet
    }
  };

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(shareMessage)}`;
  const smsHref = `sms:?&body=${encodeURIComponent(shareMessage)}`;

  const Icon = item.type === 'radio' ? Radio : item.type === 'live' ? Tv : Film;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Partager ${item.title}`}
    >
      <div
        className="w-full max-w-md rounded-3xl bg-[#09090d] border border-white/10 p-5 sm:p-6 shadow-2xl text-white space-y-5 max-h-[92vh] overflow-y-auto no-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#E50914]/15 border border-[#E50914]/30 flex items-center justify-center text-[#E50914] shrink-0">
              <QrCode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold tracking-tight text-white truncate">
                Partage rapide
              </h3>
              <p className="text-xs text-zinc-400 flex items-center gap-1.5 truncate">
                <Icon className="w-3.5 h-3.5 shrink-0 text-zinc-500" />
                <span className="truncate">{item.title}</span>
                <span aria-hidden="true" className="text-zinc-600">·</span>
                <span className="shrink-0">{itemKindLabel}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors shrink-0"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scannable QR Code Card */}
        <div className="flex flex-col items-center gap-3 py-1">
          <div className="w-52 h-52 sm:w-56 sm:h-56 rounded-2xl bg-white p-3 shadow-xl flex items-center justify-center">
            {qrDataUrl ? (
              <img
                src={qrDataUrl}
                alt={`QR Code pour ${item.title}`}
                className="w-full h-full object-contain"
              />
            ) : qrError ? (
              <p className="text-xs text-zinc-600 text-center px-4">
                Impossible de générer le QR code. Utilisez le lien direct ci-dessous.
              </p>
            ) : (
              <div className="w-8 h-8 rounded-full border-2 border-zinc-300 border-t-zinc-900 animate-spin" />
            )}
          </div>
          <p className="text-xs text-zinc-400 text-center max-w-xs">
            Scannez ce QR code avec la caméra d’un téléphone pour ouvrir directement{' '}
            <span className="text-zinc-200 font-medium">{item.title}</span>.
          </p>
        </div>

        {/* Direct Link Copy Row */}
        <div className="space-y-1.5">
          <span className="text-[11px] font-medium text-zinc-400">Lien direct</span>
          <div className="flex items-center gap-2 p-1.5 pl-3 rounded-xl bg-white/[0.04] border border-white/[0.1]">
            <span className="flex-1 min-w-0 text-xs font-mono text-zinc-300 truncate select-all">
              {shareUrl}
            </span>
            <button
              type="button"
              onClick={handleCopyLink}
              className={`h-9 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors shrink-0 ${
                copied
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-white text-black hover:bg-zinc-200'
              }`}
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copié' : 'Copier'}</span>
            </button>
          </div>
        </div>

        {/* WhatsApp / SMS Quick Share Buttons */}
        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="h-11 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
          >
            <MessageCircle className="w-4 h-4 shrink-0" />
            <span>WhatsApp</span>
          </a>

          <a
            href={smsHref}
            className="h-11 rounded-xl bg-white/[0.07] hover:bg-white/[0.13] border border-white/[0.1] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-colors active:scale-[0.98]"
          >
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span>SMS</span>
          </a>
        </div>

        {/* Secondary Actions: Download QR & Native System Share */}
        <div className="flex items-center gap-2 pt-1 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={handleDownloadQR}
            disabled={!qrDataUrl}
            className="flex-1 h-10 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] disabled:opacity-40 border border-white/[0.08] text-zinc-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Télécharger le QR</span>
          </button>

          {canNativeShare && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="flex-1 h-10 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-200 text-xs font-medium flex items-center justify-center gap-1.5 transition-colors"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Autres applis</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
