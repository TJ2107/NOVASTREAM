import React, { useState, useEffect, useCallback } from 'react';
import { Lock, ShieldCheck, X, Delete, AlertTriangle } from 'lucide-react';
import { useAppStore, type MediaItem, type ParentalControlConfig } from '../../store/useAppStore';
import { hashParentalPin, verifyParentalPin } from '../../utils/pinHash';

export function isChannelLockedByParental(
  channel: MediaItem | null | undefined,
  parental: ParentalControlConfig,
  unlockedUntil: number
): boolean {
  if (!channel || !parental?.enabled || !parental?.pinHash) return false;
  if (Date.now() <= unlockedUntil) return false;

  if (Array.isArray(parental.lockedChannelIds) && parental.lockedChannelIds.includes(channel.id)) {
    return true;
  }

  const lockedCats = Array.isArray(parental.lockedCategories) ? parental.lockedCategories : [];
  if (lockedCats.length === 0) return false;

  const groupLower = (channel.group || '').toLowerCase();
  const catLower = (channel.category || '').toLowerCase();
  const catAliasMap: Record<string, string[]> = {
    'cinéma': ['cinema', 'cinéma', 'film'],
    'sport': ['sport', 'sports'],
    'actualités': ['news', 'actualités', 'actu', 'info'],
    'musique': ['music', 'musique', 'radio'],
    'documentaire': ['doc', 'documentaire'],
    'généraliste': ['general', 'généraliste'],
    'enfants': ['kids', 'enfants', 'jeunesse']
  };

  return lockedCats.some((cat) => {
    const lc = cat.toLowerCase();
    const aliases = catAliasMap[lc] || [lc];
    return aliases.some((a) => groupLower.includes(a) || catLower.includes(a));
  });
}

interface ParentalPinModalProps {
  isOpen: boolean;
  mode?: 'verify' | 'setup';
  title?: string;
  subtitle?: string;
  onClose: () => void;
  onSuccess: () => void;
}

export function ParentalPinModal({
  isOpen,
  mode = 'verify',
  title,
  subtitle,
  onClose,
  onSuccess
}: ParentalPinModalProps) {
  const { parentalControl, setParentalControl, unlockParentalSession } = useAppStore();

  const [step, setStep] = useState<'enter' | 'confirm'>('enter');
  const [pin, setPin] = useState('');
  const [firstPin, setFirstPin] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isOpen) {
      setStep('enter');
      setPin('');
      setFirstPin('');
      setError(null);
      setBusy(false);
    }
  }, [isOpen, mode]);

  const submitPin = useCallback(
    async (entered: string) => {
      if (entered.length !== 4 || busy) return;
      setBusy(true);
      setError(null);

      try {
        if (mode === 'setup') {
          if (step === 'enter') {
            setFirstPin(entered);
            setPin('');
            setStep('confirm');
            setBusy(false);
            return;
          }

          if (entered !== firstPin) {
            setError('Les deux codes PIN ne correspondent pas.');
            setPin('');
            setFirstPin('');
            setStep('enter');
            setBusy(false);
            return;
          }

          const hashed = await hashParentalPin(entered);
          setParentalControl({
            pinHash: hashed,
            enabled: true
          });
          unlockParentalSession(20);
          onSuccess();
          return;
        }

        // Verify mode
        const ok = await verifyParentalPin(entered, parentalControl.pinHash);
        if (!ok) {
          setError('Code PIN incorrect.');
          setPin('');
          setBusy(false);
          return;
        }

        unlockParentalSession(20);
        onSuccess();
      } finally {
        setBusy(false);
      }
    },
    [busy, mode, step, firstPin, parentalControl.pinHash, setParentalControl, unlockParentalSession, onSuccess]
  );

  const handleDigit = useCallback(
    (d: string) => {
      if (busy || pin.length >= 4) return;
      setError(null);
      const next = pin + d;
      setPin(next);
      if (next.length === 4) {
        void submitPin(next);
      }
    },
    [busy, pin, submitPin]
  );

  const handleBackspace = useCallback(() => {
    if (busy) return;
    setError(null);
    setPin((p) => p.slice(0, -1));
  }, [busy]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handleDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleDigit, handleBackspace, onClose]);

  if (!isOpen) return null;

  const displayTitle =
    title ||
    (mode === 'setup'
      ? step === 'enter'
        ? 'Définir un code PIN parental'
        : 'Confirmer le code PIN'
      : 'Contrôle parental');

  const displaySubtitle =
    subtitle ||
    (mode === 'setup'
      ? step === 'enter'
        ? 'Choisissez un code à 4 chiffres pour verrouiller vos accès.'
        : 'Saisissez une seconde fois votre code PIN à 4 chiffres.'
      : 'Saisissez votre code PIN à 4 chiffres pour déverrouiller (20 min).');

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-4 animate-fade-in">
      <div className="w-full max-w-sm rounded-3xl bg-[#101018] border border-white/15 p-6 shadow-2xl space-y-5 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition"
          aria-label="Fermer"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="text-center space-y-2 pt-1">
          <div className="w-12 h-12 rounded-2xl bg-[#E50914]/15 border border-[#E50914]/40 text-[#E50914] flex items-center justify-center mx-auto">
            {mode === 'setup' ? <ShieldCheck className="w-6 h-6" /> : <Lock className="w-6 h-6" />}
          </div>
          <h3 className="text-lg font-bold text-white">{displayTitle}</h3>
          <p className="text-xs text-zinc-400 leading-relaxed">{displaySubtitle}</p>
        </div>

        {/* 4-dot PIN indicator */}
        <div className="flex items-center justify-center gap-3 py-1">
          {[0, 1, 2, 3].map((idx) => {
            const filled = idx < pin.length;
            return (
              <div
                key={idx}
                className={`w-11 h-12 rounded-xl border flex items-center justify-center transition-all ${
                  filled
                    ? 'bg-[#E50914]/15 border-[#E50914] shadow-sm shadow-[#E50914]/30'
                    : 'bg-black/50 border-white/15'
                }`}
              >
                <span
                  className={`w-3 h-3 rounded-full transition-transform ${
                    filled ? 'bg-white scale-100' : 'bg-zinc-700 scale-75'
                  }`}
                />
              </div>
            );
          })}
        </div>

        {error && (
          <div className="px-3 py-2 rounded-xl bg-red-950/60 border border-red-500/40 text-red-200 text-xs flex items-center justify-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Numeric keypad */}
        <div className="grid grid-cols-3 gap-2">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((digit) => (
            <button
              key={digit}
              type="button"
              disabled={busy}
              onClick={() => handleDigit(digit)}
              className="h-12 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] active:scale-95 border border-white/10 text-lg font-bold text-white transition"
            >
              {digit}
            </button>
          ))}
          <button
            type="button"
            onClick={onClose}
            className="h-12 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.07] text-xs font-semibold text-zinc-400 hover:text-white transition"
          >
            Annuler
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => handleDigit('0')}
            className="h-12 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] active:scale-95 border border-white/10 text-lg font-bold text-white transition"
          >
            0
          </button>
          <button
            type="button"
            disabled={busy || pin.length === 0}
            onClick={handleBackspace}
            className="h-12 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.07] text-zinc-300 hover:text-white flex items-center justify-center transition disabled:opacity-40"
            aria-label="Effacer"
          >
            <Delete className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
}
