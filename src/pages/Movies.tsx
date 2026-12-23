import React, { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Film,
  Search,
  ArrowLeft,
  Plus,
  Play,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { VideoPlayer } from '../components/player/VideoPlayer';
import { ContentCard } from '../components/common/ContentCard';
import { AddSourceModal } from '../components/common/AddSourceModal';
import { VPNBadge } from '../components/common/VPNBadge';

export function Movies() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { sources, continueWatching, updateProgress, tvMode } = useAppStore();

  const [search, setSearch] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);

  const movies = useMemo(
    () => sources.filter((s) => s.type === 'movie' || s.type === 'series'),
    [sources]
  );

  const currentMovie = useMemo(() => {
    if (!id) return null;
    return movies.find((m) => m.id === id) || null;
  }, [id, movies]);

  const PAGE_SIZE = 36;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filteredMovies = useMemo(() => {
    if (!search.trim()) return movies;
    const q = search.toLowerCase();
    return movies.filter(
      (m) =>
        m.title.toLowerCase().includes(q) ||
        (m.group && m.group.toLowerCase().includes(q)) ||
        (m.description && m.description.toLowerCase().includes(q))
    );
  }, [movies, search]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [search]);

  const displayedMovies = useMemo(() => {
    return filteredMovies.slice(0, visibleCount);
  }, [filteredMovies, visibleCount]);

  // Auto-hide top control bar after a delay
  const [showTopBar, setShowTopBar] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setShowTopBar(false), 3000);
    return () => clearTimeout(timer);
  }, []);

  // Player view for movie/series
  if (id && currentMovie) {
    const savedTime = continueWatching[currentMovie.id] || 0;

    return (
      <div className="h-screen w-full bg-black flex flex-col relative select-none">
        {/* Floating Top Bar - Auto-hiding */}
        <div 
          className={`absolute top-4 left-4 z-40 flex items-center gap-3 transition-opacity duration-500 ${showTopBar ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
          onMouseEnter={() => setShowTopBar(true)}
          onTouchStart={() => setShowTopBar(true)}
        >
          <button
            onClick={() => navigate('/movies')}
            className="p-2.5 rounded-xl glass-strong hover:bg-white/20 text-white shadow-xl transition-all flex items-center gap-2 tv-focusable"
            title="Retour au catalogue (Échap)"
          >
            <ArrowLeft className="w-5 h-5" />
            <span className="text-xs font-semibold hidden sm:inline">Catalogue Vidéo</span>
          </button>

          <div className="glass-strong px-3 py-1.5 rounded-xl border border-white/10 hidden sm:flex items-center gap-2 text-xs">
            <span className="font-bold text-white">{currentMovie.title}</span>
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
            src={currentMovie.url}
            headers={currentMovie.headers}
            type={
              currentMovie.url.includes('.m3u8')
                ? 'hls'
                : currentMovie.url.includes('.mp4') || currentMovie.url.includes('.webm')
                ? 'mp4'
                : 'iframe'
            }
            title={currentMovie.title}
            poster={currentMovie.poster || currentMovie.logo}
            initialTime={savedTime}
            autoPlay
            onProgress={(time) => {
              if (time > 5) {
                updateProgress(currentMovie.id, time);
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
              Films VOD
            </h1>
            <span className="text-sm text-zinc-500 tabular-nums">
              {movies.length} titres
            </span>
          </div>
          <p className="text-zinc-400 text-sm">
            Catalogue cinéma à la demande et reprise automatique de lecture.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="relative flex-1 sm:flex-initial sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un film..."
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
      {filteredMovies.length === 0 ? (
        <div className="text-center py-16 rounded-2xl bg-[#0d0d12] px-6 border border-white/[0.08] space-y-3">
          <Film className="w-10 h-10 mx-auto text-zinc-600" />
          <h3 className="font-display text-lg font-semibold text-white">Aucun film trouvé</h3>
          <p className="text-zinc-400 text-sm max-w-sm mx-auto">
            Ajoutez une source vidéo MP4, HLS ou un flux VOD pour remplir votre catalogue.
          </p>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="mt-2 h-10 px-5 bg-[#E50914] hover:bg-[#F40612] rounded-lg text-sm font-semibold text-white transition-colors"
          >
            Ajouter une vidéo
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {displayedMovies.map((movie, idx) => (
              <ContentCard
                key={`${movie.id}-${idx}`}
                item={movie}
                progress={continueWatching[movie.id]}
                onClick={() => navigate(`/movies/${movie.id}`)}
              />
            ))}
          </div>

          {visibleCount < filteredMovies.length && (
            <div className="flex justify-center pt-6 pb-4">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="h-10 px-6 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.1] text-white font-medium text-sm transition-colors tabular-nums"
              >
                Afficher plus ({filteredMovies.length - visibleCount} restants)
              </button>
            </div>
          )}
        </>
      )}

      {/* Add Modal */}
      <AddSourceModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdded={(newItem) => navigate(`/movies/${newItem.id}`)}
      />
    </div>
  );
}

export default Movies;
