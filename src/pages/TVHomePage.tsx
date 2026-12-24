import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Play,
  Star,
  Tv,
  Radio,
  Globe,
  Grid2X2,
  Calendar,
  Clock,
  Lock
} from 'lucide-react';
import { useAppStore, dedupeSources, type MediaItem } from '../store/useAppStore';
import { useAudioStore } from '../store/useAudioStore';
import { ChannelIcon } from '../components/tv/ChannelIcon';
import { StationIcon } from '../components/radio/StationIcon';
import { ParentalPinModal, isChannelLockedByParental } from '../components/common/ParentalPinModal';

const TV_CATEGORIES = [
  'Toutes',
  'Sport',
  'Cinéma',
  'Actualités',
  'Afrique & Congo',
  'Musique',
  'Documentaire'
];

const TV_PORTALS = [
  { domain: 'huhu.bz', label: 'HUHU BZ', desc: 'Portail TV en ligne rapide' },
  { domain: 'vavoo.top', label: 'VAVOO TOP', desc: 'Portail IPTV universel' },
  { domain: 'oha.to', label: 'OHA', desc: 'Chaînes direct & variétés' },
  { domain: 'voltop.net', label: 'VOLTOP', desc: 'Flux interactifs HD' },
  { domain: 'kool.ws', label: 'KOOL', desc: 'Portail divertissement web' }
];

export function TVHomePage() {
  const navigate = useNavigate();
  const {
    sources,
    favorites,
    continueWatching,
    toggleFavorite,
    parentalControl,
    parentalUnlockedUntil
  } = useAppStore();
  const { playTrack } = useAudioStore();

  const [selectedCategory, setSelectedCategory] = useState('Toutes');
  const [focusedItem, setFocusedItem] = useState<MediaItem | null>(null);
  const [pinPromptOpen, setPinPromptOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);

  const cleanSources = useMemo(
    () => dedupeSources(sources).filter((s) => s.type === 'live' || s.type === 'radio'),
    [sources]
  );

  const liveChannels = useMemo(() => {
    const all = cleanSources.filter((s) => s.type === 'live');
    if (selectedCategory === 'Toutes') return all;
    if (selectedCategory === 'Afrique & Congo') {
      return all.filter(
        (c) =>
          c.group?.toLowerCase().includes('afrique') ||
          c.group?.toLowerCase().includes('congo') ||
          c.country === 'CD' ||
          c.country === 'CG'
      );
    }
    return all.filter(
      (c) =>
        c.group?.toLowerCase().includes(selectedCategory.toLowerCase()) ||
        c.category?.toLowerCase() === selectedCategory.toLowerCase()
    );
  }, [cleanSources, selectedCategory]);

  const radios = useMemo(() => cleanSources.filter((s) => s.type === 'radio'), [cleanSources]);

  const favoriteItems = useMemo(() => {
    const favSet = new Set(favorites);
    return cleanSources.filter((s) => favSet.has(s.id));
  }, [cleanSources, favorites]);

  const continueItems = useMemo(() => {
    if (!continueWatching) return [];
    const map = new Map(cleanSources.map((s) => [s.id, s]));
    return Object.entries(continueWatching)
      .map(([id, progress]) => {
        const item = map.get(id);
        return item ? { item, progress } : null;
      })
      .filter(Boolean) as { item: MediaItem; progress: number }[];
  }, [continueWatching, cleanSources]);

  const heroItem = useMemo(() => {
    return focusedItem || favoriteItems[0] || liveChannels[0] || radios[0] || null;
  }, [focusedItem, favoriteItems, liveChannels, radios]);

  const launchDirect = (item: MediaItem) => {
    if (item.type === 'radio') {
      playTrack(item);
      navigate('/radio');
    } else if (item.type === 'live') {
      navigate(`/tv/${item.id}`);
    } else {
      navigate(`/browser?url=${encodeURIComponent(item.url)}`);
    }
  };

  const handleOpenItem = (item: MediaItem) => {
    if (isChannelLockedByParental(item, parentalControl, parentalUnlockedUntil)) {
      setPendingAction(() => () => launchDirect(item));
      setPinPromptOpen(true);
      return;
    }
    launchDirect(item);
  };

  const renderTVTile = (item: MediaItem, index: number, progress?: number) => {
    const locked = isChannelLockedByParental(item, parentalControl, parentalUnlockedUntil);
    const isFav = favorites.includes(item.id);

    return (
      <button
        key={`${item.id}-${index}`}
        type="button"
        onFocus={() => setFocusedItem(item)}
        onMouseEnter={() => setFocusedItem(item)}
        onClick={() => handleOpenItem(item)}
        className="tv-focusable snap-start shrink-0 w-[190px] sm:w-[235px] lg:w-[275px] text-left rounded-2xl bg-[#0e0e15] hover:bg-[#171722] border border-white/[0.08] overflow-hidden transition-all group"
      >
        <div className="relative h-28 sm:h-36 lg:h-40 w-full bg-gradient-to-br from-[#161622] via-[#0e0e16] to-[#08080c] flex items-center justify-center border-b border-white/[0.06]">
          {item.type === 'radio' ? (
            <StationIcon station={item} size="lg" className="group-hover:scale-105 transition-transform" />
          ) : (
            <ChannelIcon channel={{ ...item, logo: item.poster || item.logo }} size="lg" className="group-hover:scale-105 transition-transform" />
          )}

          {/* Channel Index Number */}
          <span className="absolute top-2.5 left-2.5 px-2 py-0.5 rounded bg-black/80 font-mono text-xs font-bold text-white tabular-nums">
            {String(index + 1).padStart(2, '0')}
          </span>

          <div className="absolute top-2.5 right-2.5 flex items-center gap-1.5">
            {locked && (
              <span className="w-7 h-7 rounded-lg bg-black/80 text-[#E50914] flex items-center justify-center">
                <Lock className="w-3.5 h-3.5" />
              </span>
            )}
            {isFav && (
              <span className="w-7 h-7 rounded-lg bg-black/80 text-amber-400 flex items-center justify-center">
                <Star className="w-3.5 h-3.5 fill-amber-400" />
              </span>
            )}
          </div>

          {typeof progress === 'number' && progress > 0 && (
            <div className="absolute bottom-0 inset-x-0 h-1.5 bg-black/70">
              <div
                className="h-full bg-[#E50914]"
                style={{ width: `${Math.min(100, Math.max(8, progress))}%` }}
              />
            </div>
          )}
        </div>

        <div className="p-3 sm:p-4 space-y-1">
          <div className="text-sm sm:text-base font-bold text-white truncate">{item.title}</div>
          <div className="text-xs text-zinc-400 truncate flex items-center gap-1.5">
            <span>{item.type === 'live' ? 'TV en direct' : 'Radio'}</span>
            {item.group && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{item.group}</span>
              </>
            )}
          </div>
        </div>
      </button>
    );
  };

  return (
    <div className="px-4 sm:px-6 md:px-10 lg:px-12 py-5 sm:py-7 md:py-8 pb-20 md:pb-16 space-y-7 sm:space-y-9 max-w-[1680px] mx-auto">
      {/* 10-Foot Hero Spotlight Banner */}
      {heroItem && (
        <section className="relative rounded-2xl sm:rounded-3xl overflow-hidden bg-gradient-to-r from-[#13131d] via-[#0d0d14] to-[#08080c] border border-white/[0.09] p-5 sm:p-7 md:p-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 lg:gap-8 shadow-2xl">
          <div className="space-y-3 sm:space-y-4 max-w-2xl w-full">
            <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-zinc-400">
              <span className="font-semibold text-[#E50914]">
                {heroItem.type === 'live' ? 'Direct TV' : 'Radio en streaming'}
              </span>
              {heroItem.group && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{heroItem.group}</span>
                </>
              )}
              {heroItem.country && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="uppercase">{heroItem.country}</span>
                </>
              )}
            </div>

            <h1 className="font-display text-2xl sm:text-3xl md:text-5xl font-extrabold tracking-tight text-white">
              {heroItem.title}
            </h1>

            <p className="text-xs sm:text-sm md:text-base text-zinc-300 leading-relaxed line-clamp-2">
              {heroItem.description ||
                'Appuyez sur OK / Entrée pour lancer instantanément ce programme en plein écran.'}
            </p>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2.5 sm:gap-3 pt-1 sm:pt-2">
              <button
                type="button"
                onClick={() => handleOpenItem(heroItem)}
                className="col-span-2 sm:col-span-1 tv-focusable h-11 sm:h-12 px-5 sm:px-7 rounded-xl bg-[#E50914] hover:bg-[#F40612] text-white text-sm sm:text-base font-bold flex items-center justify-center gap-2 shadow-lg shadow-[#E50914]/30 transition whitespace-nowrap"
              >
                <Play className="w-4 h-4 sm:w-5 sm:h-5 fill-white shrink-0" />
                <span>Regarder maintenant</span>
              </button>

              <button
                type="button"
                onClick={() => toggleFavorite(heroItem.id)}
                className="col-span-2 sm:col-span-1 tv-focusable h-11 sm:h-12 px-4 sm:px-5 rounded-xl bg-white/[0.08] hover:bg-white/[0.15] border border-white/[0.12] text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition whitespace-nowrap"
              >
                <Star
                  className={`w-4 h-4 shrink-0 ${
                    favorites.includes(heroItem.id) ? 'text-amber-400 fill-amber-400' : 'text-zinc-300'
                  }`}
                />
                <span>{favorites.includes(heroItem.id) ? 'Dans mes favoris' : 'Ajouter aux favoris'}</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/tv?view=epg')}
                className="tv-focusable h-11 sm:h-12 px-4 sm:px-5 rounded-xl bg-white/[0.06] hover:bg-white/[0.13] border border-white/[0.1] text-zinc-200 hover:text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition whitespace-nowrap"
              >
                <Calendar className="w-4 h-4 shrink-0" />
                <span>Guide EPG</span>
              </button>

              <button
                type="button"
                onClick={() => navigate('/multiview')}
                className="tv-focusable h-11 sm:h-12 px-4 sm:px-5 rounded-xl bg-white/[0.06] hover:bg-white/[0.13] border border-white/[0.1] text-zinc-200 hover:text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition whitespace-nowrap"
              >
                <Grid2X2 className="w-4 h-4 shrink-0" />
                <span>Mosaïque</span>
              </button>
            </div>
          </div>

          <div className="w-full lg:w-64 h-32 sm:h-40 lg:h-48 rounded-2xl bg-black/50 border border-white/10 flex items-center justify-center shrink-0">
            {heroItem.type === 'radio' ? (
              <StationIcon station={heroItem} size="lg" />
            ) : (
              <ChannelIcon channel={{ ...heroItem, logo: heroItem.poster || heroItem.logo }} size="lg" />
            )}
          </div>
        </section>
      )}

      {/* Oversized TV Category Tabs */}
      <section className="flex items-center gap-2 overflow-x-auto scrollbar-none py-1">
        {TV_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCategory(cat)}
            className={`tv-focusable h-10 sm:h-11 px-4 sm:px-5 rounded-xl text-xs sm:text-sm font-semibold whitespace-nowrap border transition shrink-0 ${
              selectedCategory === cat
                ? 'bg-white text-black border-white'
                : 'bg-[#0e0e14] text-zinc-300 border-white/[0.1] hover:text-white hover:bg-white/[0.08]'
            }`}
          >
            {cat}
          </button>
        ))}
      </section>

      {/* Continue Watching Row */}
      {continueItems.length > 0 && selectedCategory === 'Toutes' && (
        <section className="space-y-4">
          <h2 className="font-display text-xl md:text-2xl font-bold text-white flex items-center gap-2.5">
            <Clock className="w-5 h-5 text-zinc-400" />
            <span>Reprendre la lecture</span>
          </h2>
          <div className="flex gap-4 overflow-x-auto scrollbar-none snap-x py-2 px-1">
            {continueItems.slice(0, 12).map(({ item, progress }, idx) => renderTVTile(item, idx, progress))}
          </div>
        </section>
      )}

      {/* Favorites Row */}
      {favoriteItems.length > 0 && selectedCategory === 'Toutes' && (
        <section className="space-y-4">
          <h2 className="font-display text-xl md:text-2xl font-bold text-white flex items-center gap-2.5">
            <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
            <span>Vos favoris</span>
          </h2>
          <div className="flex gap-4 overflow-x-auto scrollbar-none snap-x py-2 px-1">
            {favoriteItems.slice(0, 16).map((item, idx) => renderTVTile(item, idx))}
          </div>
        </section>
      )}

      {/* Live TV Channels Horizontal Rail */}
      <section className="space-y-3 sm:space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <h2 className="font-display text-lg sm:text-xl md:text-2xl font-bold text-white flex items-center gap-2 min-w-0">
            <Tv className="w-5 h-5 text-[#E50914] shrink-0" />
            <span className="truncate">
              {selectedCategory === 'Toutes'
                ? `Chaînes TV (${liveChannels.length})`
                : `${selectedCategory} (${liveChannels.length})`}
            </span>
          </h2>
          <button
            type="button"
            onClick={() => navigate('/tv')}
            className="tv-focusable h-9 sm:h-10 px-3.5 sm:px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs sm:text-sm font-semibold text-zinc-200 transition whitespace-nowrap shrink-0"
          >
            Grille complète
          </button>
        </div>

        <div className="flex gap-3 sm:gap-4 overflow-x-auto scrollbar-none snap-x py-2 px-1">
          {liveChannels.slice(0, 30).map((chan, idx) => renderTVTile(chan, idx))}
        </div>
      </section>

      {/* Radios Row */}
      {radios.length > 0 && selectedCategory === 'Toutes' && (
        <section className="space-y-3 sm:space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <h2 className="font-display text-lg sm:text-xl md:text-2xl font-bold text-white flex items-center gap-2 min-w-0">
              <Radio className="w-5 h-5 text-cyan-400 shrink-0" />
              <span className="truncate">Radios ({radios.length})</span>
            </h2>
            <button
              type="button"
              onClick={() => navigate('/radio')}
              className="tv-focusable h-9 sm:h-10 px-3.5 sm:px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-xs sm:text-sm font-semibold text-zinc-200 transition whitespace-nowrap shrink-0"
            >
              Lecteur Radio
            </button>
          </div>
          <div className="flex gap-3 sm:gap-4 overflow-x-auto scrollbar-none snap-x py-2 px-1">
            {radios.slice(0, 20).map((station, idx) => renderTVTile(station, idx))}
          </div>
        </section>
      )}

      {/* Web TV Portals Row */}
      {selectedCategory === 'Toutes' && (
        <section className="space-y-3 sm:space-y-4">
          <h2 className="font-display text-lg sm:text-xl md:text-2xl font-bold text-white flex items-center gap-2">
            <Globe className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>Portails TV en Ligne</span>
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 sm:gap-4">
            {TV_PORTALS.map((p) => (
              <button
                key={p.domain}
                type="button"
                onClick={() => navigate(`/browser?domain=${p.domain}`)}
                className="tv-focusable text-left p-5 rounded-2xl bg-[#0e0e15] hover:bg-[#161622] border border-white/[0.08] space-y-1.5 transition"
              >
                <div className="font-display text-lg font-bold text-white">{p.label}</div>
                <div className="font-mono text-xs text-zinc-400">{p.domain}</div>
                <p className="text-xs text-zinc-400 pt-1">{p.desc}</p>
              </button>
            ))}
          </div>
        </section>
      )}

      <ParentalPinModal
        isOpen={pinPromptOpen}
        mode="verify"
        onClose={() => {
          setPinPromptOpen(false);
          setPendingAction(null);
        }}
        onSuccess={() => {
          setPinPromptOpen(false);
          const fn = pendingAction;
          setPendingAction(null);
          fn?.();
        }}
      />
    </div>
  );
}

export default TVHomePage;
