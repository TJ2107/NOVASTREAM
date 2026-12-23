import React, { useState, useMemo, useEffect } from 'react';
import {
  Radio,
  Search,
  Plus,
  Play,
  Pause,
  Volume2,
  Sparkles,
  Music2,
  Globe,
  ExternalLink,
  X,
  Activity,
  Waves,
  Sliders,
  Headphones,
  Heart,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { useAppStore, type MediaItem } from '../store/useAppStore';
import { useAudioStore } from '../store/useAudioStore';
import { AddSourceModal } from '../components/common/AddSourceModal';
import { VPNBadge } from '../components/common/VPNBadge';
import { RadioVisualizerModal } from '../components/radio/RadioVisualizerModal';
import { SpatialAudioPlayer } from '../components/player/SpatialAudioPlayer';
import { SUPPORTED_STREAMING_PORTALS } from '../services/UrlResolver';

export function RadioPage() {
  const { sources, favorites, toggleFavorite, tvMode } = useAppStore();
  const { currentTrack, isPlaying, playTrack, togglePlay } = useAudioStore();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isVisualizerOpen, setIsVisualizerOpen] = useState(false);
  const [isSpatialPlayerOpen, setIsSpatialPlayerOpen] = useState(false);
  const [showEmbeddedDeck, setShowEmbeddedDeck] = useState(true);

  const stations = useMemo(() => sources.filter((s) => s.type === 'radio'), [sources]);

  // Extract unique categories/groups for filter tabs with prioritized ordering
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
      // Category filter
      if (selectedCategory === 'favorites') {
        if (!favorites.includes(s.id)) return false;
      } else if (selectedCategory !== 'all') {
        if (selectedCategory === 'Afrique & Congo') {
          const isAfricaCongo = s.group === 'Afrique & Congo' || s.country === 'CD' || s.country === 'CG';
          if (!isAfricaCongo) return false;
        } else if (selectedCategory === 'Europe & France') {
          const isEurope = s.group === 'Europe & France' || ['FR', 'BE', 'CH', 'GB', 'DE', 'IT', 'ES'].includes(s.country || '');
          if (!isEurope) return false;
        } else if (s.group !== selectedCategory) {
          return false;
        }
      }

      // Search query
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

  const handleStationClick = (station: MediaItem) => {
    if (currentTrack?.id === station.id) {
      togglePlay();
    } else {
      playTrack(station);
    }
  };

  return (
    <div className="px-4 py-6 md:px-8 md:py-8 pb-36 md:pb-28 space-y-6 max-w-7xl mx-auto select-none">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-baseline gap-3">
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-white">
              Radios & Audio 3D
            </h1>
            <span className="text-sm text-zinc-500 tabular-nums">
              {stations.length} stations
            </span>
          </div>
          <p className="text-zinc-400 text-sm">
            Écoute en arrière-plan, traitement spatial et visualiseur audio en temps réel.
          </p>
        </div>

        {/* Top Action Toolbar */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowEmbeddedDeck(!showEmbeddedDeck)}
            className="h-10 px-3.5 rounded-lg bg-[#0e0e13] hover:bg-[#17171f] text-zinc-200 text-xs font-medium flex items-center gap-2 transition-colors border border-white/[0.08] whitespace-nowrap"
            title={showEmbeddedDeck ? 'Masquer la console audio' : 'Afficher la console audio'}
          >
            <Sliders className="w-4 h-4 text-zinc-400" />
            <span>{showEmbeddedDeck ? 'Masquer console' : 'Console audio'}</span>
            {showEmbeddedDeck ? <ChevronUp className="w-3.5 h-3.5 text-zinc-400" /> : <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />}
          </button>

          <button
            type="button"
            onClick={() => setIsVisualizerOpen(true)}
            className="h-10 px-3.5 rounded-lg bg-[#0e0e13] hover:bg-[#17171f] text-zinc-200 text-xs font-medium flex items-center gap-2 transition-colors border border-white/[0.08] whitespace-nowrap"
            title="Lancer le visualiseur plein écran"
          >
            <Activity className="w-4 h-4 text-[#E50914]" />
            <span className="hidden sm:inline">Visualiseur</span>
          </button>

          <VPNBadge compact />

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="h-10 px-4 rounded-lg bg-[#E50914] hover:bg-[#F40612] text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter</span>
          </button>
        </div>
      </div>

      {/* Embedded Studio Spatial Audio Deck */}
      {showEmbeddedDeck && (
        <div className="animate-fade-in">
          <SpatialAudioPlayer embedded={true} isOpen={true} />
        </div>
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`h-9 px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors shrink-0 border tabular-nums ${
              selectedCategory === 'all'
                ? 'bg-white text-black border-white font-semibold'
                : 'bg-[#0e0e13] text-zinc-400 border-white/[0.07] hover:text-white hover:border-white/[0.16]'
            }`}
          >
            Toutes ({stations.length})
          </button>

          {favorites.length > 0 && (
            <button
              type="button"
              onClick={() => setSelectedCategory('favorites')}
              className={`h-9 px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors shrink-0 border flex items-center gap-1.5 tabular-nums ${
                selectedCategory === 'favorites'
                  ? 'bg-amber-400 text-black border-amber-400 font-semibold'
                  : 'bg-[#0e0e13] text-amber-300 border-white/[0.07] hover:border-amber-400/40'
              }`}
            >
              <Heart className="w-3.5 h-3.5 fill-current" />
              <span>Favoris ({favorites.filter((id) => stations.some((s) => s.id === id)).length})</span>
            </button>
          )}

          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`h-9 px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors shrink-0 border ${
                selectedCategory === cat
                  ? 'bg-white text-black border-white font-semibold'
                  : 'bg-[#0e0e13] text-zinc-400 border-white/[0.07] hover:text-white hover:border-white/[0.16]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher une radio..."
            className="w-full h-9 pl-10 pr-8 rounded-lg bg-[#0e0e13] border border-white/[0.08] text-white placeholder-zinc-500 text-xs focus:border-[#E50914] outline-none transition-colors"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white"
              aria-label="Effacer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Stations Grid */}
      {filteredStations.length === 0 ? (
        <div className="text-center py-16 glass-strong rounded-3xl p-8 border border-white/[0.08] space-y-3">
          <Music2 className="w-12 h-12 mx-auto text-red-400/50" />
          <h3 className="text-base font-bold text-white">Aucune radio trouvée</h3>
          <p className="text-white/60 text-xs max-w-sm mx-auto">
            Aucun résultat ne correspond à votre recherche ou catégorie.
          </p>
          <button
            onClick={() => {
              setSearch('');
              setSelectedCategory('all');
            }}
            className="px-4 py-2 bg-[#E50914] hover:bg-[#F40612] rounded-xl text-xs font-bold text-white transition cursor-pointer"
          >
            Réinitialiser les filtres
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3.5">
          {displayedStations.map((station) => {
            const isCurrent = currentTrack?.id === station.id;
            const isFav = favorites.includes(station.id);

            return (
              <div
                key={station.id}
                onClick={() => handleStationClick(station)}
                className={`p-3.5 rounded-2xl glass-strong border transition-all cursor-pointer group flex items-center justify-between gap-3 relative overflow-hidden ${
                  isCurrent
                    ? 'border-[#E50914] shadow-[0_0_20px_rgba(229,9,20,0.35)] bg-red-950/30'
                    : 'border-white/[0.08] hover:border-white/25 hover:bg-white/[0.06]'
                } ${tvMode ? 'tv-focusable' : ''}`}
              >
                {/* Logo & Title */}
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-xl glass p-1.5 flex items-center justify-center flex-shrink-0 bg-black/60 group-hover:scale-105 transition-transform border border-white/10 relative">
                    {station.logo ? (
                      <img src={station.logo} alt="" className="w-full h-full object-contain" />
                    ) : (
                      <Radio className="w-5 h-5 text-white/50" />
                    )}

                    {/* Live Equalizer Overlay when active */}
                    {isCurrent && isPlaying && (
                      <div className="absolute inset-0 bg-black/70 flex items-end justify-center gap-0.5 p-1 rounded-xl">
                        {[40, 80, 50, 95].map((h, i) => (
                          <div
                            key={i}
                            className="w-1 bg-red-500 rounded-full animate-pulse"
                            style={{ height: `${h}%`, animationDelay: `${i * 120}ms` }}
                          />
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="min-w-0">
                    <h4 className="font-extrabold text-xs text-white truncate group-hover:text-red-300 transition-colors">
                      {station.title}
                    </h4>
                    <span className="text-[10px] text-white/50 block truncate font-mono mt-0.5">
                      {station.group || 'Généraliste'}
                    </span>
                  </div>
                </div>

                {/* Right Action Cluster */}
                <div className="flex items-center gap-1.5 flex-shrink-0">
                  {/* Favorite Toggle */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      toggleFavorite(station.id);
                    }}
                    className={`p-1.5 rounded-lg transition ${
                      isFav ? 'text-amber-400' : 'text-white/20 hover:text-white/60'
                    }`}
                    title={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
                  >
                    <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                  </button>

                  {/* Play Button */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleStationClick(station);
                    }}
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition flex-shrink-0 min-w-[36px] min-h-[36px] cursor-pointer ${
                      isCurrent && isPlaying
                        ? 'bg-[#E50914] text-white shadow-md'
                        : 'glass hover:bg-white/20 text-white/80 hover:text-white'
                    }`}
                  >
                    {isCurrent && isPlaying ? (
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
        <div className="flex justify-center pt-6 pb-4">
          <button
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            className="px-6 py-3 rounded-2xl bg-gradient-to-r from-red-600 via-purple-600 to-indigo-600 hover:from-red-500 hover:to-indigo-500 text-white font-extrabold text-xs flex items-center gap-2 shadow-xl shadow-red-950/40 transition transform active:scale-95 cursor-pointer"
          >
            <span>Afficher plus de radios ({filteredStations.length - visibleCount} restantes)</span>
          </button>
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

      {/* Spatial Audio Standalone Modal */}
      <SpatialAudioPlayer
        isOpen={isSpatialPlayerOpen}
        onClose={() => setIsSpatialPlayerOpen(false)}
      />
    </div>
  );
}

export default RadioPage;
