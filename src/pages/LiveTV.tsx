import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useParams, useLocation } from 'react-router-dom';
import {
  Search,
  ChevronLeft,
  ChevronRight,
  Tv,
  ArrowLeft,
  Plus,
  Calendar,
  Grid2X2,
  PictureInPicture2,
  Lock,
  X,
  Film,
  Gauge,
  QrCode,
  MoreVertical
} from 'lucide-react';
import { useAppStore, type MediaItem } from '../store/useAppStore';
import { useMiniPlayerStore } from '../store/useMiniPlayerStore';
import { VideoPlayer } from '../components/player/VideoPlayer';
import { ContentCard } from '../components/common/ContentCard';
import { AddSourceModal } from '../components/common/AddSourceModal';
import { VPNBadge } from '../components/common/VPNBadge';
import { SleepTimerControl } from '../components/common/SleepTimerControl';
import { ParentalPinModal, isChannelLockedByParental } from '../components/common/ParentalPinModal';
import { ShareQRModal } from '../components/common/ShareQRModal';
import { EPGGuide } from '../components/tv/EPGGuide';
import { ChannelIcon } from '../components/tv/ChannelIcon';
import { DVRLibraryModal } from '../components/tv/DVRLibraryModal';
import { loadXmltvGuide, matchChannelToXmltvId } from '../services/xmltvService';

const CATEGORIES = [
  'Toutes',
  'Afrique & Congo',
  'Europe & France',
  'Actualités',
  'Généraliste',
  'Sport',
  'Cinéma',
  'Musique',
  'Enfants',
  'Documentaire'
];

export function LiveTV() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    sources,
    tvMode,
    parentalControl,
    parentalUnlockedUntil,
    lowDataMode,
    toggleLowDataMode
  } = useAppStore();
  const { openMiniTV, closeMiniTV } = useMiniPlayerStore();
  const channels = useMemo(() => sources.filter((s) => s.type === 'live'), [sources]);

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Toutes');
  const [viewMode, setViewMode] = useState<'grid' | 'epg'>(() =>
    new URLSearchParams(location.search).get('view') === 'epg' ? 'epg' : 'grid'
  );
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isDVRModalOpen, setIsDVRModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [pinPromptOpen, setPinPromptOpen] = useState(false);
  const [pendingPinAction, setPendingPinAction] = useState<(() => void) | null>(null);
  const [channelDigits, setChannelDigits] = useState('');
  const [showTvOsd, setShowTvOsd] = useState(false);
  const osdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const digitsTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const guideRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setIsMobileMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isMobileMenuOpen]);

  useEffect(() => {
    const viewParam = new URLSearchParams(location.search).get('view');
    if (viewParam === 'epg') {
      setViewMode('epg');
    }
  }, [location.search]);

  // Active channel
  const currentChannel = useMemo(() => {
    if (!id) return null;
    return channels.find((c) => c.id === id) || null;
  }, [id, channels]);

  const currentChannelIndex = useMemo(() => {
    if (!currentChannel) return -1;
    return channels.findIndex((c) => c.id === currentChannel.id);
  }, [currentChannel, channels]);

  // Ensure persistent mini-TV closes when full LiveTV player is open
  useEffect(() => {
    if (id && currentChannel) {
      closeMiniTV();
    }
  }, [id, currentChannel, closeMiniTV]);

  const handleChannelNavigation = (channel: MediaItem) => {
    if (isChannelLockedByParental(channel, parentalControl, parentalUnlockedUntil)) {
      setPendingPinAction(() => () => navigate(`/tv/${channel.id}`));
      setPinPromptOpen(true);
      return;
    }
    navigate(`/tv/${channel.id}`);
  };

  const handleOpenAddModal = () => {
    if (
      parentalControl?.enabled &&
      parentalControl?.pinHash &&
      parentalControl?.lockAddSource &&
      Date.now() > parentalUnlockedUntil
    ) {
      setPendingPinAction(() => () => setIsAddModalOpen(true));
      setPinPromptOpen(true);
      return;
    }
    setIsAddModalOpen(true);
  };

  const currentXmltvProgram = useMemo(() => {
    if (!currentChannel) return null;
    const guide = loadXmltvGuide();
    const matchedId = matchChannelToXmltvId(currentChannel, guide);
    if (!matchedId || !guide?.programsByXmlChannel[matchedId]) return null;
    const nowTs = Date.now();
    return (
      guide.programsByXmlChannel[matchedId].find((p) => nowTs >= p.startMs && nowTs < p.endMs) ||
      null
    );
  }, [currentChannel]);

  const flashTvOsd = () => {
    setShowTvOsd(true);
    if (osdTimerRef.current) clearTimeout(osdTimerRef.current);
    osdTimerRef.current = setTimeout(() => setShowTvOsd(false), 4500);
  };

  useEffect(() => {
    if (id && currentChannel) {
      flashTvOsd();
    }
    return () => {
      if (osdTimerRef.current) clearTimeout(osdTimerRef.current);
      if (digitsTimerRef.current) clearTimeout(digitsTimerRef.current);
    };
  }, [id, currentChannel?.id]);

  // Keyboard navigation, TV numeric channel zapping & remote back support when watching a channel
  useEffect(() => {
    if (!id || channels.length === 0) return;

    const handleZapping = (e: KeyboardEvent) => {
      const targetTag = (e.target as HTMLElement)?.tagName;
      if (['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'].includes(targetTag)) return;

      // Numeric channel entry (0-9) like a real television remote
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        setChannelDigits((prev) => {
          const next = (prev + e.key).slice(-3);
          if (digitsTimerRef.current) clearTimeout(digitsTimerRef.current);
          digitsTimerRef.current = setTimeout(() => {
            const num = parseInt(next, 10);
            if (num >= 1 && num <= channels.length) {
              navigate(`/tv/${channels[num - 1].id}`);
            }
            setChannelDigits('');
          }, 1100);
          return next;
        });
        return;
      }

      // Channel zapping via PageDown/PageUp, ChannelUp/ChannelDown, N/P, or Up/Down in TV mode
      if (
        e.key === 'PageDown' ||
        e.key === 'ChannelDown' ||
        e.key === 'n' ||
        e.key === 'N' ||
        (tvMode && e.key === 'ArrowDown')
      ) {
        e.preventDefault();
        const nextIdx = (currentChannelIndex + 1) % channels.length;
        navigate(`/tv/${channels[nextIdx].id}`);
      } else if (
        e.key === 'PageUp' ||
        e.key === 'ChannelUp' ||
        e.key === 'p' ||
        e.key === 'P' ||
        (tvMode && e.key === 'ArrowUp')
      ) {
        e.preventDefault();
        const prevIdx = (currentChannelIndex - 1 + channels.length) % channels.length;
        navigate(`/tv/${channels[prevIdx].id}`);
      } else if (e.key === 'i' || e.key === 'I') {
        e.preventDefault();
        setShowTvOsd((prev) => !prev);
      } else if (e.key === 'm' || e.key === 'M') {
        e.preventDefault();
        navigate('/multiview');
      } else if (e.key === 'Escape') {
        navigate('/tv');
      }
    };

    const handleTvBack = (e: Event) => {
      e.preventDefault();
      navigate('/tv');
    };

    window.addEventListener('keydown', handleZapping);
    window.addEventListener('novastream:tv-back', handleTvBack);
    return () => {
      window.removeEventListener('keydown', handleZapping);
      window.removeEventListener('novastream:tv-back', handleTvBack);
    };
  }, [id, channels, currentChannelIndex, navigate, tvMode]);

  // Scroll active channel into view in guide bar
  useEffect(() => {
    if (guideRef.current && currentChannel) {
      const activeBtn = guideRef.current.querySelector(`[data-channel-id="${currentChannel.id}"]`);
      if (activeBtn) {
        activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    }
  }, [currentChannel]);

  const PAGE_SIZE = 36;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  // Filter channels in browse view
  const filteredChannels = useMemo(() => {
    return channels.filter((c) => {
      const matchSearch =
        !search ||
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        (c.group && c.group.toLowerCase().includes(search.toLowerCase())) ||
        (c.language && c.language.toLowerCase().includes(search.toLowerCase())) ||
        (c.country && c.country.toLowerCase().includes(search.toLowerCase()));

      let matchCat = selectedCategory === 'Toutes';
      if (!matchCat) {
        if (selectedCategory === 'Afrique & Congo') {
          matchCat = Boolean(
            c.group?.toLowerCase().includes('afrique') ||
            c.group?.toLowerCase().includes('congo') ||
            c.country === 'CD' ||
            c.country === 'CG'
          );
        } else if (selectedCategory === 'Europe & France') {
          matchCat = Boolean(
            c.group?.toLowerCase().includes('europe') ||
            c.group?.toLowerCase().includes('france') ||
            ['FR', 'DE', 'IT', 'ES', 'GB', 'BE', 'CH'].includes(c.country || '')
          );
        } else {
          matchCat = Boolean(
            c.group?.toLowerCase().includes(selectedCategory.toLowerCase()) ||
            c.category?.toLowerCase() === selectedCategory.toLowerCase()
          );
        }
      }

      return matchSearch && matchCat;
    });
  }, [channels, search, selectedCategory]);


  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [search, selectedCategory]);

  const displayedChannels = useMemo(() => {
    return filteredChannels.slice(0, visibleCount);
  }, [filteredChannels, visibleCount]);

  // View: Live Player with interactive channel guide
  if (id && currentChannel) {
    if (isChannelLockedByParental(currentChannel, parentalControl, parentalUnlockedUntil)) {
      return (
        <div className="min-h-screen w-full flex items-center justify-center p-4 bg-[#050507] text-white">
          <div className="max-w-md w-full rounded-3xl bg-[#101018] border border-white/15 p-7 text-center space-y-5 shadow-2xl">
            <div className="w-14 h-14 rounded-2xl bg-[#E50914]/15 border border-[#E50914]/40 text-[#E50914] flex items-center justify-center mx-auto">
              <Lock className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-white">Chaîne verrouillée</h1>
              <p className="text-xs text-zinc-400 leading-relaxed">
                « {currentChannel.title} » est protégée par le contrôle parental. Saisissez le code PIN à 4 chiffres pour la déverrouiller.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => navigate('/tv')}
                className="flex-1 h-10 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs font-semibold text-zinc-200 transition"
              >
                Retour aux chaînes
              </button>
              <button
                type="button"
                onClick={() => {
                  setPendingPinAction(null);
                  setPinPromptOpen(true);
                }}
                className="flex-1 h-10 rounded-xl bg-[#E50914] hover:bg-[#F40612] text-xs font-semibold text-white transition"
              >
                Déverrouiller (PIN)
              </button>
            </div>
          </div>
          <ParentalPinModal
            isOpen={pinPromptOpen}
            mode="verify"
            title="Déverrouiller la chaîne"
            onClose={() => setPinPromptOpen(false)}
            onSuccess={() => setPinPromptOpen(false)}
          />
        </div>
      );
    }

    return (
      <div
        data-tv-player-active={tvMode ? 'true' : undefined}
        onMouseMove={flashTvOsd}
        className="h-[100dvh] w-full flex flex-col bg-[#000000] text-white overflow-hidden relative"
      >
        {/* Responsive Top Control Bar */}
        <div className="h-14 px-2 sm:px-4 flex items-center justify-between gap-2 border-b border-white/[0.08] bg-[#08080c]/95 backdrop-blur-xl z-20 flex-shrink-0">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => navigate('/tv')}
              className="min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36px] rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-zinc-300 hover:text-white flex items-center justify-center transition-colors shrink-0"
              title="Retour aux chaînes"
              aria-label="Retour aux chaînes"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-2 min-w-0 flex-1">
              <ChannelIcon channel={currentChannel} size="xs" />
              <span className="font-mono text-xs text-zinc-400 tabular-nums shrink-0 hidden xs:inline">
                {String(currentChannelIndex + 1).padStart(2, '0')}
              </span>
              <span className="font-semibold text-sm md:text-base text-white truncate">
                {currentChannel.title}
              </span>
              <span className="text-xs font-medium text-[#E50914] hidden sm:inline shrink-0">
                · Direct
              </span>
            </div>
          </div>

          {/* Desktop / Tablet inline controls */}
          <div className="hidden md:flex items-center gap-2 shrink-0">
            <SleepTimerControl compact />

            <button
              type="button"
              onClick={toggleLowDataMode}
              className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors border ${
                lowDataMode
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                  : 'bg-white/[0.05] hover:bg-white/[0.12] border-white/[0.08] text-zinc-200 hover:text-white'
              }`}
              title={
                lowDataMode
                  ? 'Mode Économie de Données actif (qualité 360p/480p)'
                  : 'Activer le Mode Économie de Données (forfaits mobiles)'
              }
              aria-label={lowDataMode ? 'Économie de données active' : 'Économie de données'}
            >
              <Gauge className={`w-4 h-4 shrink-0 ${lowDataMode ? 'text-emerald-400' : 'text-zinc-400'}`} />
            </button>

            <button
              type="button"
              onClick={() => setIsShareModalOpen(true)}
              className="min-w-[38px] h-9 px-2.5 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] text-xs font-medium text-zinc-200 hover:text-white flex items-center justify-center gap-1.5 transition-colors border border-white/[0.08]"
              title="Partager cette chaîne par QR Code ou lien direct"
              aria-label="Partager cette chaîne"
            >
              <QrCode className="w-4 h-4 text-zinc-200 shrink-0" />
              <span className="hidden xl:inline">Partager</span>
            </button>

            <button
              type="button"
              onClick={() => setIsDVRModalOpen(true)}
              className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] text-zinc-200 hover:text-white flex items-center justify-center transition-colors border border-white/[0.08]"
              title="Mes replays et extraits enregistrés hors ligne (DVR)"
              aria-label="Replays DVR"
            >
              <Film className="w-4 h-4 text-amber-400 shrink-0" />
            </button>

            <button
              type="button"
              onClick={() => {
                openMiniTV(currentChannel);
                navigate('/tv');
              }}
              className="min-w-[38px] h-9 px-2.5 sm:px-3 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] text-xs font-medium text-zinc-200 hover:text-white flex items-center justify-center gap-1.5 transition-colors border border-white/[0.08]"
              title="Continuer à regarder dans le mini-lecteur flottant"
            >
              <PictureInPicture2 className="w-4 h-4 text-cyan-400 shrink-0" />
              <span className="hidden lg:inline">Mini-lecteur</span>
            </button>

            <button
              type="button"
              onClick={() => navigate('/multiview')}
              className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] text-zinc-200 hover:text-white flex items-center justify-center transition-colors border border-white/[0.08]"
              title="Basculer vers le mode mosaïque (2 à 4 chaînes)"
              aria-label="Mosaïque"
            >
              <Grid2X2 className="w-4 h-4 text-[#E50914] shrink-0" />
            </button>

            <VPNBadge compact />
          </div>

          {/* Mobile compact controls: Share + Overflow Menu so channel title stays spacious */}
          <div ref={mobileMenuRef} className="flex md:hidden items-center gap-1.5 shrink-0 relative">
            <button
              type="button"
              onClick={() => setIsShareModalOpen(true)}
              className="w-10 h-10 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] text-zinc-200 flex items-center justify-center border border-white/[0.08]"
              title="Partager cette chaîne (QR Code)"
              aria-label="Partager cette chaîne"
            >
              <QrCode className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen((prev) => !prev)}
              className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-colors ${
                isMobileMenuOpen || lowDataMode
                  ? 'bg-white/[0.12] border-white/20 text-white'
                  : 'bg-white/[0.05] border-white/[0.08] text-zinc-200'
              }`}
              aria-label="Plus d'options"
              aria-expanded={isMobileMenuOpen}
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {isMobileMenuOpen && (
              <div className="absolute right-0 top-12 w-56 rounded-2xl bg-[#101018]/98 border border-white/15 shadow-2xl p-2 space-y-1 backdrop-blur-xl z-50">
                <button
                  type="button"
                  onClick={() => {
                    toggleLowDataMode();
                    setIsMobileMenuOpen(false);
                  }}
                  className={`w-full h-11 px-3 rounded-xl text-xs font-medium flex items-center justify-between transition-colors ${
                    lowDataMode
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'text-zinc-200 hover:bg-white/[0.08]'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Gauge className={`w-4 h-4 ${lowDataMode ? 'text-emerald-400' : 'text-zinc-400'}`} />
                    <span>Économie de données</span>
                  </span>
                  <span className="text-[11px] font-mono">{lowDataMode ? 'ON' : 'OFF'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    setIsDVRModalOpen(true);
                  }}
                  className="w-full h-11 px-3 rounded-xl text-xs font-medium text-zinc-200 hover:bg-white/[0.08] flex items-center gap-2.5 transition-colors"
                >
                  <Film className="w-4 h-4 text-amber-400" />
                  <span>Replays DVR hors ligne</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    openMiniTV(currentChannel);
                    navigate('/tv');
                  }}
                  className="w-full h-11 px-3 rounded-xl text-xs font-medium text-zinc-200 hover:bg-white/[0.08] flex items-center gap-2.5 transition-colors"
                >
                  <PictureInPicture2 className="w-4 h-4 text-cyan-400" />
                  <span>Mini-lecteur flottant</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    navigate('/multiview');
                  }}
                  className="w-full h-11 px-3 rounded-xl text-xs font-medium text-zinc-200 hover:bg-white/[0.08] flex items-center gap-2.5 transition-colors"
                >
                  <Grid2X2 className="w-4 h-4 text-[#E50914]" />
                  <span>Mode Mosaïque</span>
                </button>

                <div className="pt-1 mt-1 border-t border-white/[0.08] px-1 flex items-center justify-between gap-2">
                  <SleepTimerControl compact />
                  <VPNBadge compact />
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Numeric Remote Channel Input OSD */}
        {channelDigits && (
          <div className="absolute top-16 right-4 sm:top-20 sm:right-6 z-40 px-4 sm:px-5 py-2.5 sm:py-3 rounded-2xl bg-black/90 border border-white/20 backdrop-blur-xl shadow-2xl text-right animate-fade-in">
            <div className="text-[11px] font-mono text-zinc-400">Chaîne</div>
            <div className="font-mono text-2xl sm:text-3xl font-extrabold text-white tabular-nums">
              {channelDigits.padStart(2, '0')}
            </div>
            {(() => {
              const idx = parseInt(channelDigits, 10) - 1;
              const preview = idx >= 0 && idx < channels.length ? channels[idx] : null;
              return (
                <div className="text-xs text-zinc-300 mt-0.5 max-w-[160px] sm:max-w-[200px] truncate">
                  {preview ? preview.title : 'Numéro hors plage'}
                </div>
              );
            })()}
          </div>
        )}

        {/* Video Player */}
        <div className="flex-1 w-full relative bg-black flex items-center justify-center overflow-hidden">
          <VideoPlayer
            src={currentChannel.url}
            alternativeUrls={currentChannel.alternativeUrls}
            headers={currentChannel.headers}
            poster={currentChannel.logo}
            title={currentChannel.title}
            autoPlay
            onEnded={() => {
              const nextIdx = (currentChannelIndex + 1) % channels.length;
              navigate(`/tv/${channels[nextIdx].id}`);
            }}
          />

          {/* Smart TV Living-Room OSD Banner */}
          {tvMode && showTvOsd && (
            <div className="pointer-events-none absolute bottom-3 left-3 right-3 sm:bottom-5 sm:left-5 sm:right-5 z-30 flex items-end justify-between gap-4 animate-fade-in">
              <div className="px-4 py-3 sm:px-5 sm:py-3.5 rounded-2xl bg-[#0a0a12]/90 border border-white/15 backdrop-blur-xl shadow-2xl flex items-center gap-3 sm:gap-4 max-w-full sm:max-w-2xl">
                <span className="font-mono text-xl sm:text-2xl font-extrabold text-[#E50914] tabular-nums shrink-0">
                  {String(currentChannelIndex + 1).padStart(2, '0')}
                </span>
                <ChannelIcon channel={currentChannel} size="sm" />
                <div className="min-w-0">
                  <div className="text-sm sm:text-lg font-bold text-white truncate">{currentChannel.title}</div>
                  <div className="text-xs text-zinc-300 truncate">
                    {currentXmltvProgram
                      ? `${currentXmltvProgram.title} · ${currentXmltvProgram.category}`
                      : currentChannel.group || 'Diffusion en direct'}
                  </div>
                </div>
              </div>

              <div className="hidden lg:flex items-center gap-3 px-4 py-2.5 rounded-xl bg-black/80 border border-white/10 text-xs text-zinc-300 font-mono shrink-0">
                <span>▲/▼ Chaîne</span>
                <span className="text-zinc-600">·</span>
                <span>0-9 Numéro</span>
                <span className="text-zinc-600">·</span>
                <span>I Info</span>
                <span className="text-zinc-600">·</span>
                <span>Échap Retour</span>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Interactive Quick Zapping Bar with Prev/Next Controls */}
        <div className="h-16 border-t border-white/[0.08] bg-[#08080c]/95 backdrop-blur-xl px-2 sm:px-4 flex items-center gap-1.5 sm:gap-2 z-20 flex-shrink-0">
          <button
            type="button"
            onClick={() => {
              const prevIdx = (currentChannelIndex - 1 + channels.length) % channels.length;
              handleChannelNavigation(channels[prevIdx]);
            }}
            className="min-w-[40px] h-10 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-zinc-300 hover:text-white flex items-center justify-center shrink-0 transition-colors"
            title="Chaîne précédente"
            aria-label="Chaîne précédente"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div ref={guideRef} className="flex-1 flex items-center gap-2 overflow-x-auto scrollbar-none py-1">
            {channels.map((chan, idx) => {
              const isActive = chan.id === currentChannel.id;
              return (
                <button
                  key={`${chan.id}-${idx}`}
                  type="button"
                  data-channel-id={chan.id}
                  onClick={() => handleChannelNavigation(chan)}
                  className={`flex-shrink-0 h-10 px-3 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors ${
                    isActive
                      ? 'bg-[#E50914] text-white border border-red-400/50'
                      : 'bg-white/[0.04] border border-white/[0.07] text-zinc-300 hover:text-white hover:bg-white/[0.1]'
                  } ${tvMode ? 'tv-focusable' : ''}`}
                >
                  <span className="font-mono text-[11px] opacity-70 tabular-nums">{idx + 1}.</span>
                  <ChannelIcon channel={chan} size="xs" />
                  <span className="truncate max-w-[115px] sm:max-w-[140px]">{chan.title}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              const nextIdx = (currentChannelIndex + 1) % channels.length;
              handleChannelNavigation(channels[nextIdx]);
            }}
            className="min-w-[40px] h-10 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-zinc-300 hover:text-white flex items-center justify-center shrink-0 transition-colors"
            title="Chaîne suivante"
            aria-label="Chaîne suivante"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <DVRLibraryModal isOpen={isDVRModalOpen} onClose={() => setIsDVRModalOpen(false)} />

        <ShareQRModal
          isOpen={isShareModalOpen}
          onClose={() => setIsShareModalOpen(false)}
          item={currentChannel}
        />
      </div>
    );
  }

  return (
    <div className="px-4 py-5 sm:px-6 md:px-8 md:py-8 pb-28 md:pb-14 space-y-6 max-w-7xl mx-auto">
      {/* Header and Responsive View Mode Controls */}
      <header className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="flex items-baseline gap-3">
              <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-white">
                TV en direct
              </h1>
              <span className="text-sm text-zinc-400 tabular-nums">
                {channels.length} chaînes
              </span>
            </div>
            <p className="text-zinc-400 text-sm">
              Chaînes en direct, grille horaire EPG et mosaïque multi-écrans.
            </p>
          </div>

          {/* Action Controls & View Switcher (icon-only toolbar) */}
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0e0e13] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                className={`w-10 h-9 sm:w-9 sm:h-8 rounded-lg flex items-center justify-center transition-colors ${
                  viewMode === 'grid'
                    ? 'bg-white text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
                title="Chaînes"
                aria-label="Chaînes"
              >
                <Tv className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => setViewMode('epg')}
                className={`w-10 h-9 sm:w-9 sm:h-8 rounded-lg flex items-center justify-center transition-colors ${
                  viewMode === 'epg'
                    ? 'bg-white text-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
                title="Guide EPG"
                aria-label="Guide EPG"
              >
                <Calendar className="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                onClick={() => navigate('/multiview')}
                className="w-10 h-9 sm:w-9 sm:h-8 rounded-lg flex items-center justify-center text-zinc-400 hover:text-white hover:bg-white/[0.06] transition-colors"
                title="Ouvrir le mode Mosaïque (2 à 4 chaînes simultanées)"
                aria-label="Mosaïque"
              >
                <Grid2X2 className="w-4 h-4 shrink-0" />
              </button>
            </div>

            <button
              type="button"
              onClick={toggleLowDataMode}
              className={`w-10 h-10 rounded-xl flex items-center justify-center transition-colors border ${
                lowDataMode
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                  : 'bg-[#0e0e13] hover:bg-white/[0.08] border-white/[0.08] text-zinc-300 hover:text-white'
              }`}
              title="Forcer les résolutions économiques (360p/480p) pour préserver votre forfait mobile"
              aria-label={lowDataMode ? 'Économie de données active' : 'Économie de données'}
            >
              <Gauge className={`w-4 h-4 shrink-0 ${lowDataMode ? 'text-emerald-400' : 'text-zinc-400'}`} />
            </button>

            <button
              type="button"
              onClick={() => setIsDVRModalOpen(true)}
              className="w-10 h-10 rounded-xl bg-[#0e0e13] hover:bg-white/[0.08] border border-white/[0.08] text-zinc-200 hover:text-white flex items-center justify-center transition-colors"
              title="Consulter vos replays et extraits enregistrés hors ligne (DVR)"
              aria-label="Replays DVR"
            >
              <Film className="w-4 h-4 text-amber-400 shrink-0" />
            </button>

            <div className="hidden md:block">
              <VPNBadge compact />
            </div>

            <button
              type="button"
              onClick={handleOpenAddModal}
              className="flex-1 sm:flex-initial h-10 px-4 rounded-xl bg-[#E50914] hover:bg-[#F40612] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 shadow-sm shadow-[#E50914]/25"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Ajouter une chaîne</span>
            </button>
          </div>
        </div>
      </header>

      {/* Render according to active View Mode */}
      {viewMode === 'epg' ? (
        <EPGGuide
          channels={channels}
          onSelectChannel={handleChannelNavigation}
        />
      ) : (
        <>
          {/* Search bar (top on mobile) & Categories filter */}
          <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
            <div className="relative order-1 lg:order-2 lg:w-72 shrink-0">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Rechercher une chaîne..."
                className="w-full h-11 sm:h-10 pl-10 pr-10 rounded-xl bg-[#0e0e13] border border-white/[0.09] text-white placeholder-zinc-500 text-sm focus:border-[#E50914] outline-none transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-zinc-400 hover:text-white"
                  aria-label="Effacer la recherche"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="flex order-2 lg:order-1 gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none -mx-1 px-1">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`h-10 sm:h-9 px-3.5 rounded-xl text-xs font-medium whitespace-nowrap transition-colors shrink-0 border ${
                    selectedCategory === cat
                      ? 'bg-white text-black border-white font-semibold'
                      : 'bg-[#0e0e13] text-zinc-400 border-white/[0.07] hover:text-white hover:border-white/[0.16]'
                  } ${tvMode ? 'tv-focusable' : ''}`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Channels Grid */}
          {filteredChannels.length === 0 ? (
            <div className="text-center py-14 sm:py-16 rounded-2xl bg-[#0d0d12] px-6 border border-white/[0.08] space-y-3">
              <Tv className="w-10 h-10 mx-auto text-zinc-600" />
              <h3 className="font-display text-lg font-semibold text-white">Aucune chaîne trouvée</h3>
              <p className="text-zinc-400 text-sm max-w-sm mx-auto">
                Essayez un autre mot-clé ou ajoutez une liste M3U / URL de flux HLS.
              </p>
              <button
                type="button"
                onClick={handleOpenAddModal}
                className="mt-2 h-10 px-5 bg-[#E50914] hover:bg-[#F40612] rounded-xl text-sm font-semibold text-white transition-colors"
              >
                Ajouter un flux TV
              </button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-3 sm:gap-4">
                {displayedChannels.map((channel, idx) => (
                  <ContentCard
                    key={`${channel.id}-${idx}`}
                    item={channel}
                    onClick={() => handleChannelNavigation(channel)}
                  />
                ))}
              </div>

              {visibleCount < filteredChannels.length && (
                <div className="flex justify-center pt-4 pb-4">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="h-10 px-6 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-white font-semibold text-xs transition-colors tabular-nums"
                  >
                    Afficher plus ({filteredChannels.length - visibleCount} restantes)
                  </button>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Add Modal */}
      <AddSourceModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdded={(newItem) => navigate(`/tv/${newItem.id}`)}
      />

      <ParentalPinModal
        isOpen={pinPromptOpen}
        mode="verify"
        onClose={() => {
          setPinPromptOpen(false);
          setPendingPinAction(null);
        }}
        onSuccess={() => {
          setPinPromptOpen(false);
          const fn = pendingPinAction;
          setPendingPinAction(null);
          fn?.();
        }}
      />

      <DVRLibraryModal isOpen={isDVRModalOpen} onClose={() => setIsDVRModalOpen(false)} />
    </div>
  );
}

export default LiveTV;
