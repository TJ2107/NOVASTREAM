import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Search,
  Plus,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Music2,
  X,
  Activity,
  Sliders,
  Heart,
  SkipBack,
  SkipForward,
  ChevronDown,
  ChevronUp,
  Headphones,
  AlarmClock,
  QrCode
} from 'lucide-react';
import { useAppStore, type MediaItem } from '../store/useAppStore';
import { useAudioStore } from '../store/useAudioStore';
import { useRadioAlarmStore } from '../store/useRadioAlarmStore';
import { useRadioMetadata } from '../hooks/useRadioMetadata';
import { AddSourceModal } from '../components/common/AddSourceModal';
import { VPNBadge } from '../components/common/VPNBadge';
import { RadioVisualizerModal } from '../components/radio/RadioVisualizerModal';
import { RadioAlarmModal } from '../components/radio/RadioAlarmModal';
import { ShareQRModal } from '../components/common/ShareQRModal';
import { SpatialAudioPlayer } from '../components/player/SpatialAudioPlayer';
import { StationIcon } from '../components/radio/StationIcon';
import { SleepTimerControl } from '../components/common/SleepTimerControl';

export function RadioPage() {
  const { sources, favorites, toggleFavorite, tvMode } = useAppStore();
  const {
    currentTrack,
    isPlaying,
    volume,
    isMuted,
    isSpatialEnabled,
    playTrack,
    togglePlay,
    setVolume,
    toggleMute
  } = useAudioStore();

  const location = useLocation();
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isVisualizerOpen, setIsVisualizerOpen] = useState(false);
  const [isSpatialPlayerOpen, setIsSpatialPlayerOpen] = useState(false);
  const [isAlarmModalOpen, setIsAlarmModalOpen] = useState(false);
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [artworkFailedUrl, setArtworkFailedUrl] = useState<string | null>(null);
  const [showEmbeddedDeck, setShowEmbeddedDeck] = useState(false);
  const handledStationParamRef = useRef<string | null>(null);
  const activeAlarmsCount = useRadioAlarmStore((s) => s.alarms.filter((a) => a.enabled).length);

  const stations = useMemo(() => sources.filter((s) => s.type === 'radio'), [sources]);

  // Support deep-link ?station=<id> from QR code or shared links
  useEffect(() => {
    const stationId = new URLSearchParams(location.search).get('station');
    if (!stationId || handledStationParamRef.current === stationId) return;
    const match = stations.find((s) => s.id === stationId);
    if (match) {
      handledStationParamRef.current = stationId;
      if (currentTrack?.id !== match.id) {
        playTrack(match);
      }
    }
  }, [location.search, stations, currentTrack?.id, playTrack]);

  // Prioritized category list derived from stations
  const categories = useMemo(() => {
    const set = new Set<string>();
    stations.forEach((s) => {
      if (s.group) set.add(s.group);
    });
    const priority = ['Afrique & Congo', 'Europe & France', 'Actualités', 'Musique'];
    return Array.from(set).sort((a, b) => {
      const idxA = priority.indexOf(a);
      const idxB = priority.indexOf(b);
      if (idxA !== -1 && idxB !== -1) return idxA - idxB;
      if (idxA !== -1) return -1;
      if (idxB !== -1) return 1;
      return a.localeCompare(b);
    });
  }, [stations]);

  const PAGE_SIZE = 36;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filteredStations = useMemo(() => {
    return stations.filter((s) => {
      if (selectedCategory === 'favorites') {
        if (!favorites.includes(s.id)) return false;
      } else if (selectedCategory !== 'all') {
        if (selectedCategory === 'Afrique & Congo') {
          const isAfricaCongo = s.group === 'Afrique & Congo' || s.country === 'CD' || s.country === 'CG';
          if (!isAfricaCongo) return false;
        } else if (selectedCategory === 'Europe & France') {
          const isEurope =
            s.group === 'Europe & France' ||
            ['FR', 'BE', 'CH', 'GB', 'DE', 'IT', 'ES'].includes(s.country || '');
          if (!isEurope) return false;
        } else if (s.group !== selectedCategory) {
          return false;
        }
      }

      if (!search.trim()) return true;
      const q = search.toLowerCase();
      return (
        s.title.toLowerCase().includes(q) ||
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.group && s.group.toLowerCase().includes(q)) ||
        (s.language && s.language.toLowerCase().includes(q)) ||
        (s.country && s.country.toLowerCase().includes(q)) ||
        (s.description && s.description.toLowerCase().includes(q))
      );
    });
  }, [stations, search, selectedCategory, favorites]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [search, selectedCategory]);

  const displayedStations = useMemo(() => {
    return filteredStations.slice(0, visibleCount);
  }, [filteredStations, visibleCount]);

  // Featured / Active Station for the Broadcast Tuner Hero
  const heroStation = useMemo(() => {
    if (currentTrack && currentTrack.type === 'radio') return currentTrack;
    return stations[0] || null;
  }, [currentTrack, stations]);

  const isHeroPlaying = Boolean(heroStation && currentTrack?.id === heroStation.id && isPlaying);
  const isHeroFavorite = Boolean(heroStation && favorites.includes(heroStation.id));
  const liveMeta = useRadioMetadata(heroStation?.url, isHeroPlaying);
  const heroArtworkUrl =
    liveMeta?.artworkUrl && liveMeta.artworkUrl !== artworkFailedUrl
      ? liveMeta.artworkUrl
      : null;

  const handleStationClick = (station: MediaItem) => {
    if (currentTrack?.id === station.id) {
      togglePlay();
    } else {
      playTrack(station);
    }
  };

  const handleSkipStation = (direction: -1 | 1) => {
    if (stations.length === 0) return;
    const currentIdx = heroStation ? stations.findIndex((s) => s.id === heroStation.id) : -1;
    const baseIdx = currentIdx === -1 ? 0 : currentIdx;
    const nextIdx = (baseIdx + direction + stations.length) % stations.length;
    playTrack(stations[nextIdx]);
  };

  const favoriteCount = useMemo(
    () => favorites.filter((id) => stations.some((s) => s.id === id)).length,
    [favorites, stations]
  );

  return (
    <div className="px-3.5 py-4 sm:px-6 sm:py-6 md:px-8 md:py-8 pb-44 md:pb-28 space-y-5 sm:space-y-6 max-w-7xl mx-auto select-none">
      {/* Header Bar - Responsive Mobile/Tablet Touch Layout */}
      <header className="flex flex-col lg:flex-row lg:items-end justify-between gap-3.5 sm:gap-4">
        <div className="flex items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-baseline gap-2.5 flex-wrap">
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-white">
                Radios & Audio
              </h1>
              <span className="text-xs sm:text-sm text-zinc-500 tabular-nums">
                {stations.length} stations
              </span>
            </div>
            <p className="text-zinc-400 text-xs sm:text-sm leading-snug">
              Stations internationales en direct, écoute en arrière-plan et console audio 3D.
            </p>
          </div>

          {/* Primary Add CTA on top-right for mobile/tablet thumb access */}
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="lg:hidden h-11 min-h-[44px] px-3.5 sm:px-4 rounded-xl bg-[#E50914] hover:bg-[#F40612] active:scale-95 text-white text-sm font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 touch-manipulation"
            aria-label="Ajouter une radio"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Ajouter</span>
          </button>
        </div>

        {/* Studio Action Toolbar: Balanced 2-col grid on mobile, inline flex on tablet/desktop */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowEmbeddedDeck((prev) => !prev)}
            className={`hidden md:flex h-11 min-h-[44px] px-3.5 rounded-xl text-xs font-medium items-center justify-center gap-2 transition-colors border whitespace-nowrap shrink-0 ${
              showEmbeddedDeck
                ? 'bg-white text-black border-white font-semibold'
                : 'bg-[#0e0e13] hover:bg-[#17171f] text-zinc-200 border-white/[0.08]'
            }`}
            title={showEmbeddedDeck ? 'Masquer la console audio 3D' : 'Afficher la console audio 3D'}
          >
            <Sliders className={`w-4 h-4 ${showEmbeddedDeck ? 'text-black' : 'text-zinc-400'}`} />
            <span>Console 3D</span>
            {showEmbeddedDeck ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
            )}
          </button>

          {/* On mobile/small tablet, opens responsive Studio 3D bottom sheet directly */}
          <button
            type="button"
            onClick={() => setIsSpatialPlayerOpen(true)}
            className="md:hidden h-11 min-h-[44px] px-3.5 rounded-xl text-xs font-medium flex items-center justify-center gap-2 transition-all active:scale-95 border whitespace-nowrap bg-[#0e0e13] hover:bg-[#17171f] text-zinc-100 border-white/[0.08] touch-manipulation"
            title="Ouvrir la console audio 3D"
          >
            <Headphones className="w-4 h-4 text-[#E50914] shrink-0" />
            <span>Studio 3D</span>
          </button>

          <button
            type="button"
            onClick={() => setIsVisualizerOpen(true)}
            className="h-11 min-h-[44px] px-3.5 rounded-xl bg-[#0e0e13] hover:bg-[#17171f] active:scale-95 text-zinc-100 text-xs font-medium flex items-center justify-center gap-2 transition-all border border-white/[0.08] whitespace-nowrap shrink-0 touch-manipulation"
            title="Lancer le visualiseur plein écran"
          >
            <Activity className="w-4 h-4 text-[#E50914] shrink-0" />
            <span>Visualiseur</span>
          </button>

          <button
            type="button"
            onClick={() => setIsAlarmModalOpen(true)}
            className={`h-11 min-h-[44px] px-3.5 rounded-xl active:scale-95 text-xs font-medium flex items-center justify-center gap-2 transition-all border whitespace-nowrap shrink-0 touch-manipulation ${
              activeAlarmsCount > 0
                ? 'bg-amber-500/15 border-amber-400/40 text-amber-200 hover:bg-amber-500/25'
                : 'bg-[#0e0e13] hover:bg-[#17171f] text-zinc-100 border-white/[0.08]'
            }`}
            title="Programmer un réveil radio automatique"
          >
            <AlarmClock className={`w-4 h-4 shrink-0 ${activeAlarmsCount > 0 ? 'text-amber-400' : 'text-zinc-300'}`} />
            <span>
              Réveil{activeAlarmsCount > 0 ? ` (${activeAlarmsCount})` : ''}
            </span>
          </button>

          <div className="hidden sm:flex items-center gap-2">
            <SleepTimerControl />
            <VPNBadge compact />
          </div>

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="hidden lg:flex h-11 min-h-[44px] px-4 rounded-xl bg-[#E50914] hover:bg-[#F40612] text-white text-sm font-semibold items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter</span>
          </button>
        </div>
      </header>

      {/* Focal Broadcast Tuner Hero */}
      {heroStation && (
        <section className="rounded-2xl bg-[#0c0c10] border border-white/[0.08] p-4 sm:p-5 md:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 sm:gap-5">
          {/* Station Identity */}
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
            {heroArtworkUrl ? (
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border border-white/15 bg-black shrink-0 shadow-lg">
                <img
                  src={heroArtworkUrl}
                  alt={liveMeta?.rawTitle || heroStation.title}
                  referrerPolicy="no-referrer"
                  onError={() => setArtworkFailedUrl(heroArtworkUrl)}
                  className="w-full h-full object-cover"
                />
              </div>
            ) : (
              <StationIcon
                station={heroStation}
                size="xl"
                isPlaying={isHeroPlaying}
              />
            )}

            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex items-center gap-2 text-xs text-zinc-400">
                <span className={`font-semibold shrink-0 ${isHeroPlaying ? 'text-[#E50914]' : 'text-zinc-300'}`}>
                  {isHeroPlaying ? 'À l’écoute' : currentTrack?.id === heroStation.id ? 'En pause' : 'Station à la une'}
                </span>
                {heroStation.group && (
                  <>
                    <span aria-hidden="true" className="text-zinc-600">·</span>
                    <span className="truncate">{heroStation.group}</span>
                  </>
                )}
                {heroStation.country && (
                  <>
                    <span aria-hidden="true" className="text-zinc-600">·</span>
                    <span className="tabular-nums shrink-0">{heroStation.country.toUpperCase()}</span>
                  </>
                )}
                {liveMeta?.bitrate && isHeroPlaying && (
                  <>
                    <span aria-hidden="true" className="text-zinc-600 hidden sm:inline">·</span>
                    <span className="text-zinc-400 hidden sm:inline tabular-nums shrink-0">{liveMeta.bitrate} kbps</span>
                  </>
                )}
                {isSpatialEnabled && (
                  <>
                    <span aria-hidden="true" className="text-zinc-600 hidden sm:inline">·</span>
                    <span className="text-zinc-400 hidden sm:inline shrink-0">Audio 3D actif</span>
                  </>
                )}
              </div>

              <h2 className="font-display text-lg sm:text-xl md:text-2xl font-bold text-white truncate">
                {heroStation.title}
              </h2>

              <p className="text-xs sm:text-sm text-zinc-300 line-clamp-2 sm:line-clamp-1 max-w-2xl">
                {isHeroPlaying && liveMeta?.rawTitle
                  ? liveMeta.artist
                    ? `${liveMeta.track} · ${liveMeta.artist}`
                    : liveMeta.rawTitle
                  : heroStation.description || heroStation.language || 'Diffusion radio en direct continu'}
              </p>
            </div>
          </div>

          {/* Ergonomic Touch & Tablet Controls */}
          <div className="flex flex-col sm:flex-row lg:flex-row items-stretch sm:items-center justify-between lg:justify-end gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-white/[0.06] shrink-0">
            {/* Primary Transport Row: Full-width thumb bar on mobile */}
            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => handleSkipStation(-1)}
                className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-xl bg-[#131318] hover:bg-[#1b1b22] active:scale-95 border border-white/[0.08] text-zinc-200 hover:text-white flex items-center justify-center transition-all touch-manipulation shrink-0"
                title="Station précédente"
                aria-label="Station précédente"
              >
                <SkipBack className="w-5 h-5" />
              </button>

              <button
                type="button"
                onClick={() => handleStationClick(heroStation)}
                className="flex-1 sm:flex-initial h-12 min-h-[48px] px-6 rounded-xl bg-[#E50914] hover:bg-[#F40612] active:scale-[0.98] text-white font-semibold text-sm flex items-center justify-center gap-2 transition-all whitespace-nowrap touch-manipulation"
                title={isHeroPlaying ? 'Mettre en pause' : 'Écouter cette station'}
              >
                {isHeroPlaying ? (
                  <>
                    <Pause className="w-5 h-5 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                    <span>Écouter</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => handleSkipStation(1)}
                className="w-12 h-12 min-w-[48px] min-h-[48px] rounded-xl bg-[#131318] hover:bg-[#1b1b22] active:scale-95 border border-white/[0.08] text-zinc-200 hover:text-white flex items-center justify-center transition-all touch-manipulation shrink-0"
                title="Station suivante"
                aria-label="Station suivante"
              >
                <SkipForward className="w-5 h-5" />
              </button>
            </div>

            {/* Secondary Controls: Volume Slider + Favorite + Studio 3D aligned on a single row on portrait phones */}
            <div className="flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2.5 w-full sm:w-auto min-w-0">
              <div className="flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 h-9 sm:h-11 rounded-lg sm:rounded-xl bg-[#131318] border border-white/[0.08] flex-1 sm:flex-initial min-w-0">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="text-zinc-300 hover:text-white transition-colors w-7 h-7 sm:w-9 sm:h-9 flex items-center justify-center touch-manipulation shrink-0"
                  title={isMuted ? 'Activer le son' : 'Couper le son'}
                  aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#E50914]" />
                  ) : (
                    <Volume2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="min-w-0 flex-1 sm:flex-initial sm:w-24 accent-[#E50914] h-1.5 sm:h-2 bg-white/15 rounded-lg cursor-pointer"
                  aria-label="Volume radio"
                />
                <span className="text-[10px] sm:text-[11px] font-mono text-zinc-400 w-7 sm:w-8 text-right tabular-nums shrink-0">
                  {Math.round((isMuted ? 0 : volume) * 100)}%
                </span>
              </div>

              <button
                type="button"
                onClick={() => toggleFavorite(heroStation.id)}
                className={`w-9 h-9 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl border flex items-center justify-center transition-all active:scale-95 touch-manipulation shrink-0 ${
                  isHeroFavorite
                    ? 'bg-amber-500/10 border-amber-400/40 text-amber-400'
                    : 'bg-[#131318] hover:bg-[#1b1b22] border-white/[0.08] text-zinc-400 hover:text-white'
                }`}
                title={isHeroFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                aria-label={isHeroFavorite ? 'Retirer des favoris' : 'Ajouter aux favoris'}
              >
                <Heart className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isHeroFavorite ? 'fill-current' : ''}`} />
              </button>

              <button
                type="button"
                onClick={() => setIsShareModalOpen(true)}
                className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-[#131318] hover:bg-[#1b1b22] active:scale-95 border border-white/[0.08] text-zinc-300 hover:text-white flex items-center justify-center transition-all touch-manipulation shrink-0"
                title="Partager cette station par QR Code ou lien direct"
                aria-label="Partager cette station"
              >
                <QrCode className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsSpatialPlayerOpen(true)}
                className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg sm:rounded-xl bg-[#131318] hover:bg-[#1b1b22] active:scale-95 border border-white/[0.08] text-zinc-300 hover:text-white flex items-center justify-center transition-all lg:hidden touch-manipulation shrink-0"
                title="Ouvrir le studio audio 3D"
                aria-label="Ouvrir le studio audio 3D"
              >
                <Headphones className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#E50914]" />
              </button>
            </div>
          </div>
        </section>
      )}

      {/* Collapsible Embedded Studio Spatial Audio Deck (Tablet landscape & Desktop) */}
      {showEmbeddedDeck && (
        <div className="animate-fade-in">
          <SpatialAudioPlayer embedded={true} isOpen={true} />
        </div>
      )}

      {/* Filter Tabs & Search Bar - Tablet friendly md:flex-row */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`h-11 min-h-[44px] px-4 rounded-xl text-xs font-medium whitespace-nowrap transition-colors shrink-0 border tabular-nums touch-manipulation ${
              selectedCategory === 'all'
                ? 'bg-white text-black border-white font-semibold'
                : 'bg-[#0e0e13] text-zinc-400 border-white/[0.07] hover:text-white hover:border-white/[0.16]'
            }`}
          >
            Toutes ({stations.length})
          </button>

          {favoriteCount > 0 && (
            <button
              type="button"
              onClick={() => setSelectedCategory('favorites')}
              className={`h-11 min-h-[44px] px-4 rounded-xl text-xs font-medium whitespace-nowrap transition-colors shrink-0 border flex items-center gap-1.5 tabular-nums touch-manipulation ${
                selectedCategory === 'favorites'
                  ? 'bg-amber-400 text-black border-amber-400 font-semibold'
                  : 'bg-[#0e0e13] text-amber-300 border-white/[0.07] hover:border-amber-400/40'
              }`}
            >
              <Heart className="w-3.5 h-3.5 fill-current" />
              <span>Favoris ({favoriteCount})</span>
            </button>
          )}

          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`h-11 min-h-[44px] px-4 rounded-xl text-xs font-medium whitespace-nowrap transition-colors shrink-0 border touch-manipulation ${
                selectedCategory === cat
                  ? 'bg-white text-black border-white font-semibold'
                  : 'bg-[#0e0e13] text-zinc-400 border-white/[0.07] hover:text-white hover:border-white/[0.16]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full md:w-72 shrink-0">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une station, un pays..."
            className="w-full h-11 min-h-[44px] pl-10 pr-11 rounded-xl bg-[#0e0e13] border border-white/[0.08] text-white placeholder-zinc-500 text-sm sm:text-xs focus:border-[#E50914] outline-none transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-1 top-1/2 -translate-y-1/2 w-9 h-9 flex items-center justify-center text-zinc-400 hover:text-white rounded-lg"
              aria-label="Effacer la recherche"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Stations Grid */}
      {filteredStations.length === 0 ? (
        <div className="text-center py-14 sm:py-16 rounded-2xl bg-[#0c0c10] p-6 sm:p-8 border border-white/[0.08] space-y-3">
          <Music2 className="w-10 h-10 mx-auto text-zinc-600" />
          <h3 className="font-display text-lg font-semibold text-white">Aucune radio trouvée</h3>
          <p className="text-zinc-400 text-sm max-w-sm mx-auto">
            Aucun résultat ne correspond à votre recherche ou catégorie.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setSelectedCategory('all');
            }}
            className="mt-2 h-11 min-h-[44px] px-5 bg-[#E50914] hover:bg-[#F40612] rounded-xl text-sm font-semibold text-white transition-colors"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-3.5">
          {displayedStations.map((station) => {
            const isCurrent = currentTrack?.id === station.id;
            const isActivePlaying = isCurrent && isPlaying;
            const isFav = favorites.includes(station.id);

            const metaParts = [
              station.group || 'Généraliste',
              station.country ? station.country.toUpperCase() : null,
              station.language || null
            ].filter(Boolean) as string[];

            return (
              <div
                key={station.id}
                onClick={() => handleStationClick(station)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleStationClick(station);
                  }
                }}
                tabIndex={0}
                role="button"
                className={`p-3 sm:p-3.5 rounded-2xl border transition-all active:scale-[0.99] cursor-pointer group flex items-center justify-between gap-2.5 sm:gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] touch-manipulation ${
                  isCurrent
                    ? 'bg-[#170b0e] border-[#E50914]/65'
                    : 'bg-[#0c0c10] border-white/[0.07] hover:bg-[#131318] hover:border-white/[0.16]'
                } ${tvMode ? 'tv-focusable' : ''}`}
              >
                {/* Station Emblem Icon & Metadata */}
                <div className="flex items-center gap-3 sm:gap-3.5 min-w-0 flex-1">
                  <StationIcon
                    station={station}
                    size="md"
                    isPlaying={isActivePlaying}
                  />

                  <div className="min-w-0 flex-1">
                    <h4 className="font-display font-semibold text-sm text-zinc-100 group-hover:text-white truncate leading-snug">
                      {station.title}
                    </h4>

                    <div className="flex items-center gap-1.5 text-xs text-zinc-400 truncate mt-0.5">
                      {metaParts.slice(0, 2).map((part, idx) => (
                        <React.Fragment key={`${part}-${idx}`}>
                          {idx > 0 && <span aria-hidden="true" className="text-zinc-600">·</span>}
                          <span className={idx === 0 ? 'truncate' : 'shrink-0 tabular-nums'}>{part}</span>
                        </React.Fragment>
                      ))}
                    </div>

                    {station.description && (
                      <p className="text-[11px] text-zinc-500 truncate mt-0.5">
                        {station.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Right Action Cluster: 44x44 Favorite + 48x48 Play/Pause */}
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(station.id);
                    }}
                    className={`w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-colors touch-manipulation ${
                      isFav
                        ? 'text-amber-400 bg-amber-500/10'
                        : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06]'
                    }`}
                    title={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                    aria-label={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStationClick(station);
                    }}
                    className={`w-12 h-12 min-w-[48px] min-h-[48px] rounded-xl flex items-center justify-center transition-all active:scale-95 shrink-0 touch-manipulation ${
                      isActivePlaying
                        ? 'bg-[#E50914] hover:bg-[#F40612] text-white'
                        : 'bg-[#17171e] hover:bg-[#22222c] border border-white/[0.08] text-zinc-200 hover:text-white'
                    }`}
                    title={isActivePlaying ? 'Mettre en pause' : 'Écouter'}
                    aria-label={isActivePlaying ? 'Mettre en pause' : 'Écouter'}
                  >
                    {isActivePlaying ? (
                      <Pause className="w-4 h-4 fill-current" />
                    ) : (
                      <Play className="w-4 h-4 ml-0.5 fill-current" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Pagination Load More */}
      {visibleCount < filteredStations.length && (
        <div className="flex justify-center pt-4 pb-2">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            className="h-11 min-h-[44px] px-6 rounded-xl bg-[#0e0e13] hover:bg-[#17171f] active:scale-[0.98] border border-white/[0.1] text-white font-medium text-sm transition-all tabular-nums touch-manipulation"
          >
            Afficher plus de stations ({filteredStations.length - visibleCount} restantes)
          </button>
        </div>
      )}

      {/* Mobile Sticky Bottom One-Handed Radio Dock when scrolled */}
      {currentTrack && currentTrack.type === 'radio' && (
        <div className="md:hidden fixed bottom-[72px] left-3 right-3 z-30 rounded-2xl bg-[#0d0d14]/95 border border-white/[0.14] px-3 py-2 shadow-2xl backdrop-blur-xl flex items-center justify-between gap-2.5">
          <button
            type="button"
            onClick={() => setIsSpatialPlayerOpen(true)}
            className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
            title="Ouvrir le lecteur Studio 3D"
          >
            <StationIcon
              station={currentTrack}
              size="sm"
              isPlaying={isPlaying}
            />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-white truncate">
                {currentTrack.title}
              </p>
              <p className="text-[11px] text-[#E50914] font-medium truncate">
                {isPlaying && liveMeta?.rawTitle
                  ? liveMeta.rawTitle
                  : `${isPlaying ? 'En direct' : 'En pause'}${isSpatialEnabled ? ' · Studio 3D' : ''}`}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsVisualizerOpen(true)}
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-white/[0.05] text-zinc-200 flex items-center justify-center active:scale-95 transition-transform touch-manipulation"
              aria-label="Visualiseur d'ondes"
            >
              <Activity className="w-4 h-4 text-[#E50914]" />
            </button>

            <button
              type="button"
              onClick={togglePlay}
              className="w-12 h-11 min-w-[48px] min-h-[44px] rounded-xl bg-[#E50914] text-white flex items-center justify-center active:scale-95 transition-transform touch-manipulation"
              aria-label={isPlaying ? 'Pause' : 'Lecture'}
            >
              {isPlaying ? (
                <Pause className="w-4 h-4 fill-current" />
              ) : (
                <Play className="w-4 h-4 ml-0.5 fill-current" />
              )}
            </button>

            <button
              type="button"
              onClick={() => handleSkipStation(1)}
              className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-xl bg-white/[0.05] text-zinc-200 flex items-center justify-center active:scale-95 transition-transform touch-manipulation"
              aria-label="Station suivante"
            >
              <SkipForward className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Add Station Modal */}
      <AddSourceModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdded={(newItem) => playTrack(newItem)}
      />

      {/* Radio Wave Visualizer Modal */}
      <RadioVisualizerModal
        isOpen={isVisualizerOpen}
        onClose={() => setIsVisualizerOpen(false)}
      />

      {/* Spatial Audio Standalone Sheet / Modal */}
      <SpatialAudioPlayer
        isOpen={isSpatialPlayerOpen}
        onClose={() => setIsSpatialPlayerOpen(false)}
      />

      {/* Scheduled Radio Alarm Clock Modal */}
      <RadioAlarmModal
        isOpen={isAlarmModalOpen}
        onClose={() => setIsAlarmModalOpen(false)}
        defaultStationId={heroStation?.id}
      />

      {/* Quick QR Code / Direct Link Share Modal */}
      <ShareQRModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        item={heroStation}
      />
    </div>
  );
}

export default RadioPage;
