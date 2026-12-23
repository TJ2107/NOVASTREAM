import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Tv2,
  Search,
  ArrowLeft,
  Plus,
  Play,
  RotateCcw,
  Sparkles,
  Layers
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { VideoPlayer } from '../components/player/VideoPlayer';
import { ContentCard } from '../components/common/ContentCard';
import { AddSourceModal } from '../components/common/AddSourceModal';
import { VPNBadge } from '../components/common/VPNBadge';

export function Series() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { sources, continueWatching, updateProgress, tvMode } = useAppStore();

  const [search, setSearch] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  // All series
  const seriesList = useMemo(
    () => sources.filter((s) => s.type === 'series' || (s.type === 'movie' && s.group?.toLowerCase().includes('série'))),
    [sources]
  );

  const currentSeries = useMemo(() => {
    if (!id) return null;
    return seriesList.find((s) => s.id === id) || null;
  }, [id, seriesList]);

  const PAGE_SIZE = 36;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filteredSeries = useMemo(() => {
    if (!search.trim()) return seriesList;
    const q = search.toLowerCase();
    return seriesList.filter(
      (s) =>
        s.title.toLowerCase().includes(q) ||
        (s.group && s.group.toLowerCase().includes(q)) ||
        (s.description && s.description.toLowerCase().includes(q))
    );
  }, [seriesList, search]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [search]);

  const displayedSeries = useMemo(() => {
    return filteredSeries.slice(0, visibleCount);
  }, [filteredSeries, visibleCount]);

  // Auto-hide top control bar after a delay
  const [showTopBar, setShowTopBar] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setShowTopBar(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  // Player view for series
  if (id && currentSeries) {
    const savedTime = continueWatching[currentSeries.id] || 0;

    return (
      <div className="h-screen w-full bg-black flex flex-col relative select-none">
        {/* Floating Top Bar - Auto-hiding */}
        <div 
          className={`absolute top-4 left-4 z-40 flex items-center gap-3 transition-opacity duration-500 ${showTopBar ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
          onMouseEnter={() => setShowTopBar(true)}
          onTouchStart={() => setShowTopBar(true)}
        >
          <button
            onClick={() => navigate('/series')}
            className="p-2.5 rounded-xl glass-strong hover:bg-white/20 text-white shadow-xl transition-all flex items-center gap-2 tv-focusable"
            title="Retour au catalogue des séries (Échap)"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-xs font-semibold hidden sm:inline">Catalogue Séries</span>
          </button>

          <div className="glass-strong px-3 py-1.5 rounded-xl border border-white/10 hidden sm:flex items-center gap-2 text-xs">
            <span className="font-bold text-white">{currentSeries.title}</span>
            {savedTime > 10 && (
              <span className="text-cyan-400 font-mono text-[11px]">
                (Reprise à {Math.floor(savedTime / 60)}m)
              </span>
            )}
          </div>
        </div>

        {/* Video Player */}
        <div className="flex-1 w-full h-full relative overflow-hidden flex items-center justify-center">
          <VideoPlayer
            src={currentSeries.url}
            headers={currentSeries.headers}
            type={
              currentSeries.url.includes('.m3u8')
                ? 'hls'
                : currentSeries.url.includes('.mp4') || currentSeries.url.includes('.webm')
                ? 'mp4'
                : 'iframe'
            }
            title={currentSeries.title}
            poster={currentSeries.poster || currentSeries.logo}
            initialTime={savedTime}
            autoPlay
            onProgress={(time) => {
              if (time > 5) {
                updateProgress(currentSeries.id, time);
              }
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 py-6 md:px-8 md:py-8 pb-28 md:pb-14 space-y-6 max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-baseline gap-3">
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-white">
              Séries TV
            </h1>
            <span className="text-sm text-zinc-500 tabular-nums">
              {seriesList.length} titres
            </span>
          </div>
          <p className="text-zinc-400 text-sm">
            Retrouvez vos séries et reprenez chaque épisode où vous l'avez laissé.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative flex-1 sm:flex-initial sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher une série..."
              className="w-full h-10 pl-10 pr-4 rounded-lg bg-[#0e0e13] border border-white/[0.08] text-white placeholder-zinc-500 text-sm focus:border-[#E50914] outline-none transition-colors"
            />
          </div>

          <VPNBadge compact />

          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="h-10 px-4 rounded-lg bg-[#E50914] hover:bg-[#F40612] text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Ajouter</span>
          </button>
        </div>
      </div>

      {/* Grid */}
      {filteredSeries.length === 0 ? (
        <div className="text-center py-16 rounded-2xl bg-[#0d0d12] px-6 border border-white/[0.08] space-y-3">
          <Tv2 className="w-10 h-10 mx-auto text-zinc-600" />
          <h3 className="font-display text-lg font-semibold text-white">Aucune série trouvée</h3>
          <p className="text-zinc-400 text-sm max-w-sm mx-auto">
            Ajoutez un lien ou un pack portail pour afficher vos séries ici.
          </p>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="mt-2 h-10 px-5 bg-[#E50914] hover:bg-[#F40612] rounded-lg text-sm font-semibold text-white transition-colors"
          >
            Ajouter une série
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {displayedSeries.map((series, idx) => (
              <ContentCard
                key={`${series.id}-${idx}`}
                item={series}
                progress={continueWatching[series.id]}
                onClick={() => navigate(`/series/${series.id}`)}
              />
            ))}
          </div>

          {visibleCount < filteredSeries.length && (
            <div className="flex justify-center pt-6 pb-4">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="h-10 px-6 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-white font-medium text-sm transition-colors tabular-nums"
              >
                Afficher plus ({filteredSeries.length - visibleCount} restantes)
              </button>
            </div>
          )}
        </>
      )}

      {/* Add Modal */}
      <AddSourceModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdded={(newItem) => navigate(`/series/${newItem.id}`)}
      />
    </div>
  );
}

export default Series;
