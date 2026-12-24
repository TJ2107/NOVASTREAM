import React, { useState, useEffect, useCallback } from 'react';
import {
  Tv,
  Users,
  Radio,
  Globe,
  PlusCircle,
  ArrowRight,
  ArrowLeft,
  X,
  Check,
  ExternalLink
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAppStore } from '../../store/useAppStore';
import { NovaLogo } from './NovaLogo';

interface UserGuideModalProps {
  forceOpen?: boolean;
  onClose?: () => void;
  onOpenAddSource?: () => void;
}

export function UserGuideModal({ forceOpen = false, onClose, onOpenAddSource }: UserGuideModalProps) {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);

  useEffect(() => {
    if (forceOpen) {
      setIsOpen(true);
      setCurrentStep(0);
      return;
    }

    const hasSeenGuide = localStorage.getItem('novastream_user_guide_seen_2026');
    if (!hasSeenGuide) {
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [forceOpen]);

  const handleClose = useCallback(() => {
    setIsOpen(false);
    localStorage.setItem('novastream_user_guide_seen_2026', 'true');
    if (onClose) onClose();
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleClose();
      } else if (e.key === 'ArrowRight') {
        setCurrentStep((prev) => Math.min(4, prev + 1));
      } else if (e.key === 'ArrowLeft') {
        setCurrentStep((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, handleClose]);

  const steps = [
    {
      title: '1. Version Télé & Interface Salon (10 pieds)',
      subtitle: 'Smart TV, Box Android & Navigateur',
      description:
        'Activez la « Version Télé » pour profiter d’une interface grand format avec barre latérale auto-extensible, navigation à la télécommande (flèches + OK) et zapping numérique direct.',
      icon: Tv,
      color: 'from-red-500 to-rose-600',
      bgGlow: 'bg-red-500/20',
      highlight: 'Mode Salon & Télécommande',
      actionLabel: 'Activer la Version Télé',
      onAction: () => {
        handleClose();
        useAppStore.getState().setTVMode(true);
      }
    },
    {
      title: '2. Synchronisation Cloud & Favoris',
      subtitle: 'Retrouvez tout entre appareils',
      description:
        'Vos favoris, vos listes et votre historique sont automatiquement sauvegardés sur votre compte cloud pour passer du téléphone à l’ordinateur ou la tablette sans rien perdre.',
      icon: Users,
      color: 'from-indigo-500 to-blue-600',
      bgGlow: 'bg-indigo-500/20',
      highlight: 'Cloud Sync & Historique',
      actionLabel: 'Ouvrir la Bibliothèque',
      onAction: () => {
        handleClose();
        navigate('/library');
      }
    },
    {
      title: '3. TV en Direct, Guide EPG & Zapping',
      subtitle: 'Programmes XMLTV et Mini-lecteur PiP',
      description:
        'Regardez vos chaînes avec le guide EPG en temps réel. Utilisez les touches 0–9 ou les flèches pour zapper comme sur une vraie télé, ou continuez dans le mini-lecteur flottant.',
      icon: Tv,
      color: 'from-red-500 to-amber-500',
      bgGlow: 'bg-red-500/20',
      highlight: 'Zapping & Mini-lecteur PiP',
      actionLabel: 'Ouvrir TV en direct',
      onAction: () => {
        handleClose();
        navigate('/tv');
      }
    },
    {
      title: '4. Radios Mondiales & Minuterie de Veille',
      subtitle: 'Audio HD, égaliseur et arrêt programmé',
      description:
        'Écoutez des centaines de radios et programmez une minuterie de veille (15 à 60 min) avec réduction progressive du volume pour vous endormir en musique en toute sérénité.',
      icon: Radio,
      color: 'from-emerald-500 to-teal-600',
      bgGlow: 'bg-emerald-500/20',
      highlight: 'Radios HD & Sleep Timer',
      actionLabel: 'Ouvrir les Radios',
      onAction: () => {
        handleClose();
        navigate('/radio');
      }
    },
    {
      title: '5. Contrôle Parental & Sécurité PIN',
      subtitle: 'Verrouillage par code à 4 chiffres',
      description:
        'Protégez l’accès à certaines chaînes ou catégories sensibles grâce au contrôle parental par code PIN secret, modifiable à tout moment dans les paramètres.',
      icon: Globe,
      color: 'from-purple-500 to-indigo-600',
      bgGlow: 'bg-purple-500/20',
      highlight: 'Code PIN & Sécurité',
      actionLabel: 'Ouvrir les Paramètres',
      onAction: () => {
        handleClose();
        navigate('/settings');
      }
    }
  ];

  if (!isOpen) return null;

  const current = steps[currentStep];
  const StepIcon = current.icon;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-xl animate-fade-in select-none"
      onClick={handleClose}
    >
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#E50914]/15 rounded-full blur-[160px]" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-indigo-600/15 rounded-full blur-[160px]" />
      </div>

      <div
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-xl glass-strong rounded-2xl sm:rounded-3xl border border-white/20 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Top Header Bar */}
        <div className="flex items-center justify-between px-4 sm:px-6 py-3.5 border-b border-white/10 bg-white/[0.02]">
          <NovaLogo size="sm" showText={true} />
          <div className="flex items-center gap-2.5 sm:gap-3">
            <span className="text-xs font-medium text-white/60 tabular-nums">
              Démo {currentStep + 1}/{steps.length}
            </span>
            <button
              type="button"
              onClick={handleClose}
              className="p-2 min-w-[38px] min-h-[38px] rounded-xl bg-white/10 hover:bg-white/20 text-white/80 hover:text-white transition cursor-pointer flex items-center justify-center"
              title="Fermer la démo"
              aria-label="Fermer la démo"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="p-5 sm:p-8 flex flex-col items-center text-center space-y-5 overflow-y-auto">
          {/* Animated Icon Container */}
          <div
            className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-2xl sm:rounded-3xl bg-gradient-to-br ${current.color} flex items-center justify-center shadow-xl shadow-red-500/15`}
          >
            <div className={`absolute inset-0 rounded-2xl sm:rounded-3xl ${current.bgGlow} blur-xl animate-pulse`} />
            <StepIcon className="w-8 h-8 sm:w-10 sm:h-10 text-white relative z-10" />
          </div>

          {/* Title & Description */}
          <div className="space-y-2 max-w-md">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-white/90 text-[11px] font-semibold tracking-wide">
              <span>{current.highlight}</span>
            </div>
            <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              {current.title}
            </h2>
            <p className="text-xs sm:text-sm font-medium text-[#FF5A5F]">
              {current.subtitle}
            </p>
            <p className="text-xs sm:text-sm text-white/75 leading-relaxed pt-1">
              {current.description}
            </p>
          </div>

          {current.actionLabel && current.onAction && (
            <button
              type="button"
              onClick={current.onAction}
              className="h-9 px-4 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <span>{current.actionLabel}</span>
              <ExternalLink className="w-3.5 h-3.5 text-white/75" />
            </button>
          )}

          {/* Progress Indicators */}
          <div className="flex items-center justify-center gap-2 pt-1">
            {steps.map((_, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setCurrentStep(idx)}
                className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                  currentStep === idx
                    ? 'w-8 bg-[#E50914]'
                    : 'w-2 bg-white/20 hover:bg-white/40'
                }`}
                title={`Aller à l'étape ${idx + 1}`}
                aria-label={`Aller à l'étape ${idx + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Footer Actions */}
        <div className="flex items-center justify-between gap-2 px-4 sm:px-8 py-4 border-t border-white/10 bg-white/[0.02]">
          <button
            type="button"
            onClick={() => setCurrentStep((prev) => Math.max(0, prev - 1))}
            disabled={currentStep === 0}
            className={`h-10 px-3.5 sm:px-4 rounded-xl font-bold text-xs flex items-center gap-1.5 transition ${
              currentStep === 0
                ? 'opacity-30 cursor-not-allowed text-white/40'
                : 'bg-white/10 hover:bg-white/20 text-white cursor-pointer'
            }`}
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Précédent</span>
          </button>

          {currentStep < steps.length - 1 ? (
            <button
              type="button"
              onClick={() => setCurrentStep((prev) => Math.min(steps.length - 1, prev + 1))}
              className="h-10 px-5 sm:px-6 rounded-xl bg-[#E50914] hover:bg-[#b80710] text-white font-bold text-xs flex items-center gap-1.5 shadow-lg shadow-red-500/25 transition cursor-pointer"
            >
              <span>Suivant</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              onClick={handleClose}
              className="h-10 px-5 sm:px-6 rounded-xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-xl shadow-red-500/30 transition cursor-pointer"
            >
              <Check className="w-4 h-4" />
              <span>Terminer</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
