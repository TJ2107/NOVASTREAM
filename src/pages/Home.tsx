import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  Star,
  Search,
  Plus,
  Radio,
  Tv,
  Film,
  Tv2,
  Globe,
  Layers,
  CheckCircle2,
  Shield,
  Smartphone,
  Grid2X2,
  ArrowRight,
  X,
  RotateCw
} from 'lucide-react';
import { useAppStore, type MediaItem, type MediaType, dedupeSources } from '../store/useAppStore';
import { ContentCard } from '../components/common/ContentCard';
import { AddSourceModal } from '../components/common/AddSourceModal';
import { useAudioStore } from '../store/useAudioStore';

const FEATURED_PORTALS = [
  { domain: 'voltop.net', label: 'Voltop', desc: 'Flux TV interactifs et médias en continu' },
  { domain: 'vavoo.top', label: 'Vavoo Top', desc: 'Portail alternatif direct pour web et Smart TV' },
  { domain: 'vavoo.to', label: 'Vavoo', desc: 'Portail média universel et TV interactive' },
  { domain: 'oha.to', label: 'Oha', desc: 'Portail de streaming TV, films et séries' },
  { domain: 'huhu.to', label: 'Huhu', desc: 'Catalogue TV direct et chaînes en ligne' },
  { domain: 'kool.ws', label: 'Kool', desc: 'Portail web de divertissement multi-formats' }
];

export function Home() {
  const navigate = useNavigate();
  const {
    sources,
    favorites,
    continueWatching,
    loadDemoSources,
    addSource,
    addPortalPack,
    vpnEnabled,
    vpnServer
  } = useAppStore();
  const { playTrack } = useAudioStore();

  const [search, setSearch] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [toastInfo, setToastInfo] = useState<string | null>(null);

  const cleanSources = useMemo(() => dedupeSources(sources), [sources]);

  const filteredSources = useMemo(() => {
    if (!search.trim()) return cleanSources;
    const query = search.toLowerCase();
    return cleanSources.filter(
      (s) =>
        s.title.toLowerCase().includes(query) ||
        (s.group && s.group.toLowerCase().includes(query)) ||
        (s.description && s.description.toLowerCase().includes(query))
    );
  }, [cleanSources, search]);

  const liveChannels = useMemo(
    () => filteredSources.filter((s) => s.type === 'live'),
    [filteredSources]
  );
  const movies = useMemo(
    () => filteredSources.filter((s) => s.type === 'movie'),
    [filteredSources]
  );
  const seriesList = useMemo(
    () => filteredSources.filter((s) => s.type === 'series'),
    [filteredSources]
  );
  const radios = useMemo(
    () => filteredSources.filter((s) => s.type === 'radio'),
    [filteredSources]
  );

  const totalLive = useMemo(() => cleanSources.filter((s) => s.type === 'live').length, [cleanSources]);
  const totalMovies = useMemo(() => cleanSources.filter((s) => s.type === 'movie').length, [cleanSources]);
  const totalSeries = useMemo(() => cleanSources.filter((s) => s.type === 'series').length, [cleanSources]);
  const totalRadios = useMemo(() => cleanSources.filter((s) => s.type === 'radio').length, [cleanSources]);

  const favoriteItems = useMemo(() => {
    const favSet = new Set(favorites);
    return cleanSources.filter((s) => favSet.has(s.id));
  }, [cleanSources, favorites]);

  const continueItems = useMemo(() => {
    if (!continueWatching || Object.keys(continueWatching).length === 0) return [];
    const map = new Map<string, MediaItem>();
    for (let i = 0; i < cleanSources.length; i++) {
      map.set(cleanSources[i].id, cleanSources[i]);
    }
    return Object.entries(continueWatching)
      .map(([id, progress]) => {
        const item = map.get(id);
        return item ? { item, progress } : null;
      })
      .filter(Boolean) as { item: MediaItem; progress: number }[];
  }, [continueWatching, cleanSources]);

  const handleMediaClick = (item: MediaItem) => {
    if (item.type === 'radio') {
      playTrack(item);
    } else if (item.type === 'live') {
      navigate(`/tv/${item.id}`);
    } else if (item.type === 'series') {
      navigate(`/series/${item.id}`);
    } else {
      navigate(`/movies/${item.id}`);
    }
  };

  const handlePortalLaunch = (domain: string, type: MediaType) => {
    const typeTitles: Record<MediaType, string> = {
      live: 'TV en direct',
      movie: 'Films VOD',
      series: 'Séries TV',
      radio: 'Radios Web'
    };
    const cleanDomain = domain.replace(/^https?:\/\//, '').replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
    const cleanId = `portal-${cleanDomain}-${type}`;
    const targetHost = domain.replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase();
    const item: MediaItem = {
      id: cleanId,
      type,
      title: `${targetHost.toUpperCase()} (${typeTitles[type]})`,
      url: `https://${targetHost}`,
      group: 'Portails Multimédia',
      category: type === 'radio' ? 'music' : type === 'movie' ? 'cinema' : 'general',
      description: `Accès direct ${typeTitles[type]} depuis le portail ${targetHost}.`
    };
    addSource(item);
    handleMediaClick(item);
  };

  const showToast = (msg: string) => {
    setToastInfo(msg);
    setTimeout(() => setToastInfo(null), 3200);
  };

  return (
    <div className="px-4 py-6 md:px-8 md:py-8 pb-28 md:pb-14 space-y-8 max-w-7xl mx-auto">
      {/* Header: Title, inline catalog summary, primary actions & integrated search */}
      <header className="space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-white">
              Votre espace multimédia
            </h1>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-zinc-400">
              <span className="tabular-nums">{totalLive} chaînes TV</span>
              <span aria-hidden="true" className="text-zinc-700">·</span>
              <span className="tabular-nums">{totalMovies} films</span>
              <span aria-hidden="true" className="text-zinc-700">·</span>
              <span className="tabular-nums">{totalSeries} séries</span>
              <span aria-hidden="true" className="text-zinc-700">·</span>
              <span className="tabular-nums">{totalRadios} radios</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                loadDemoSources();
                showToast('Sources de démonstration chargées.');
              }}
              className="h-10 px-4 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.09] text-zinc-200 hover:text-white text-sm font-medium flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <RotateCw className="w-4 h-4 text-zinc-400" />
              <span>Démos</span>
            </button>

            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="h-10 px-4 rounded-lg bg-[#E50914] hover:bg-[#F40612] text-white text-sm font-semibold flex items-center gap-2 transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Ajouter un flux</span>
            </button>
          </div>
        </div>

        {/* Global Search + Quick Category Row */}
        <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center">
          <div className="relative flex-1 max-w-2xl">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher une chaîne, un film, une série ou une radio..."
              className="w-full h-11 pl-10 pr-10 rounded-xl bg-[#0e0e13] border border-white/[0.09] text-sm text-white placeholder-zinc-500 focus:border-[#E50914] focus:bg-[#121218] outline-none transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-zinc-400 hover:text-white"
                aria-label="Effacer la recherche"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5 lg:pb-0">
            {[
              { label: 'TV direct', to: '/tv', icon: Tv },
              { label: 'Films', to: '/movies', icon: Film },
              { label: 'Séries', to: '/series', icon: Tv2 },
              { label: 'Radios', to: '/radio', icon: Radio },
              { label: 'Mosaïque', to: '/multiview', icon: Grid2X2 },
              { label: 'Portails', to: '/browser', icon: Globe }
            ].map(({ label, to, icon: Icon }) => (
              <button
                key={to}
                type="button"
                onClick={() => navigate(to)}
                className="h-10 px-3.5 rounded-lg bg-[#0e0e13] hover:bg-[#17171f] border border-white/[0.07] hover:border-white/[0.16] text-zinc-300 hover:text-white text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
              >
                <Icon className="w-3.5 h-3.5 text-zinc-400" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Inline Toast Feedback */}
      {toastInfo && (
        <div className="px-4 py-3 rounded-xl bg-[#0e0e13] border border-emerald-500/30 text-sm text-emerald-300 flex items-center gap-2.5 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastInfo}</span>
        </div>
      )}

      {/* Search Results Summary */}
      {search.trim() && (
        <div className="text-sm text-zinc-400">
          <span className="text-white font-semibold tabular-nums">{filteredSources.length}</span>{' '}
          résultat{filteredSources.length > 1 ? 's' : ''} pour « {search.trim()} »
        </div>
      )}

      {/* Compact 2-Column Utility Strip: VPN & Duo (Hidden when searching) */}
      {!search && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4 items-stretch">
          <button
            type="button"
            onClick={() => navigate('/vpn')}
            className="text-left p-4 md:p-5 rounded-xl bg-[#0d0d12] hover:bg-[#13131a] border border-white/[0.08] hover:border-white/[0.16] transition-colors flex items-center justify-between gap-4 group"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center shrink-0">
                <Shield className={`w-5 h-5 ${vpnEnabled ? 'text-emerald-400' : 'text-zinc-400'}`} />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display font-semibold text-sm text-white">
                    Bouclier VPN Suisse
                  </span>
                  <span className={`text-xs font-medium ${vpnEnabled ? 'text-emerald-400' : 'text-zinc-500'}`}>
                    {vpnEnabled ? `Connecté · ${vpnServer.city}` : 'Déconnecté'}
                  </span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                  Chiffrement en un geste pour contourner les blocages réseau et protéger votre connexion.
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => navigate('/duo')}
            className="text-left p-4 md:p-5 rounded-xl bg-[#0d0d12] hover:bg-[#13131a] border border-white/[0.08] hover:border-white/[0.16] transition-colors flex items-center justify-between gap-4 group"
          >
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-10 h-10 rounded-lg bg-white/[0.04] border border-white/[0.08] flex items-center justify-center shrink-0">
                <Smartphone className="w-5 h-5 text-zinc-300 group-hover:text-[#E50914] transition-colors" />
              </div>
              <div className="min-w-0 space-y-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display font-semibold text-sm text-white">
                    Duo Multi-Écrans
                  </span>
                  <span className="text-xs font-medium text-zinc-500">
                    Téléphone & Téléviseur
                  </span>
                </div>
                <p className="text-xs text-zinc-400 leading-relaxed line-clamp-2">
                  Commencez un flux sur mobile et continuez sur grand écran avec télécommande synchronisée.
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-zinc-500 group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0" />
          </button>
        </section>
      )}

      {/* Resume Watching */}
      {continueItems.length > 0 && !search && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg md:text-xl font-bold text-white flex items-center gap-2.5">
              <Clock className="w-5 h-5 text-zinc-400" />
              <span>Reprendre la lecture</span>
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {continueItems.slice(0, 5).map(({ item, progress }, idx) => (
              <ContentCard
                key={`${item.id}-cont-${idx}`}
                item={item}
                progress={progress}
                onClick={() => handleMediaClick(item)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Favorites */}
      {favoriteItems.length > 0 && !search && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg md:text-xl font-bold text-white flex items-center gap-2.5">
              <Star className="w-5 h-5 text-amber-400 fill-amber-400" />
              <span>Vos favoris</span>
            </h2>
            <span className="text-xs text-zinc-500 tabular-nums">
              {favoriteItems.length} élément{favoriteItems.length > 1 ? 's' : ''}
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {favoriteItems.slice(0, 10).map((item, idx) => (
              <ContentCard
                key={`${item.id}-fav-${idx}`}
                item={item}
                onClick={() => handleMediaClick(item)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Live TV Section */}
      {liveChannels.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg md:text-xl font-bold text-white">
              TV en direct
            </h2>
            <button
              type="button"
              onClick={() => navigate('/tv')}
              className="text-sm text-zinc-400 hover:text-white font-medium flex items-center gap-1 transition-colors whitespace-nowrap"
            >
              <span className="tabular-nums">Voir tout ({liveChannels.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {liveChannels.slice(0, search ? 15 : 5).map((item, idx) => (
              <ContentCard
                key={`${item.id}-live-${idx}`}
                item={item}
                onClick={() => handleMediaClick(item)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Movies Section */}
      {movies.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg md:text-xl font-bold text-white">
              Films VOD
            </h2>
            <button
              type="button"
              onClick={() => navigate('/movies')}
              className="text-sm text-zinc-400 hover:text-white font-medium flex items-center gap-1 transition-colors whitespace-nowrap"
            >
              <span className="tabular-nums">Voir tout ({movies.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {movies.slice(0, search ? 15 : 5).map((item, idx) => (
              <ContentCard
                key={`${item.id}-mov-${idx}`}
                item={item}
                onClick={() => handleMediaClick(item)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Series Section */}
      {seriesList.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg md:text-xl font-bold text-white">
              Séries TV
            </h2>
            <button
              type="button"
              onClick={() => navigate('/series')}
              className="text-sm text-zinc-400 hover:text-white font-medium flex items-center gap-1 transition-colors whitespace-nowrap"
            >
              <span className="tabular-nums">Voir tout ({seriesList.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {seriesList.slice(0, search ? 15 : 5).map((item, idx) => (
              <ContentCard
                key={`${item.id}-ser-${idx}`}
                item={item}
                onClick={() => handleMediaClick(item)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Radios Section */}
      {radios.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-lg md:text-xl font-bold text-white">
              Radios en streaming
            </h2>
            <button
              type="button"
              onClick={() => navigate('/radio')}
              className="text-sm text-zinc-400 hover:text-white font-medium flex items-center gap-1 transition-colors whitespace-nowrap"
            >
              <span className="tabular-nums">Voir tout ({radios.length})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {radios.slice(0, search ? 15 : 5).map((item, idx) => (
              <ContentCard
                key={`${item.id}-rad-${idx}`}
                item={item}
                onClick={() => handleMediaClick(item)}
              />
            ))}
          </div>
        </section>
      )}

      {/* Connected Portals Directory */}
      {!search && (
        <section className="space-y-4 pt-2 border-t border-white/[0.07]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-4">
            <div>
              <h2 className="font-display text-lg md:text-xl font-bold text-white">
                Portails multimédia
              </h2>
              <p className="text-sm text-zinc-400 mt-0.5">
                Ouvrez directement un portail ou ajoutez son pack complet à votre bibliothèque.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/browser')}
              className="h-9 px-4 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] text-white text-xs font-semibold flex items-center gap-2 transition-colors self-start sm:self-auto whitespace-nowrap"
            >
              <Globe className="w-3.5 h-3.5 text-zinc-300" />
              <span>Ouvrir le navigateur</span>
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURED_PORTALS.map(({ domain, label, desc }) => (
              <div
                key={domain}
                className="rounded-xl p-4 bg-[#0d0d12] border border-white/[0.07] hover:border-white/[0.16] transition-colors flex flex-col justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-display font-semibold text-base text-white">
                      {label}
                    </h3>
                    <span className="text-xs font-mono text-zinc-500">{domain}</span>
                  </div>
                  <p className="text-xs text-zinc-400 leading-relaxed">{desc}</p>
                </div>

                <div className="space-y-2 pt-3 border-t border-white/[0.06]">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { type: 'live' as MediaType, icon: Tv, text: 'TV' },
                      { type: 'movie' as MediaType, icon: Film, text: 'Films' },
                      { type: 'series' as MediaType, icon: Tv2, text: 'Séries' },
                      { type: 'radio' as MediaType, icon: Radio, text: 'Radios' }
                    ].map(({ type, icon: Icon, text }) => (
                      <button
                        key={type}
                        type="button"
                        onClick={() => handlePortalLaunch(domain, type)}
                        className="py-2 px-1 rounded-lg bg-white/[0.03] hover:bg-white/[0.09] text-zinc-300 hover:text-white text-[11px] font-medium flex flex-col items-center gap-1 transition-colors"
                        title={`Ouvrir ${text} sur ${domain}`}
                      >
                        <Icon className="w-3.5 h-3.5 text-zinc-400" />
                        <span>{text}</span>
                      </button>
                    ))}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/browser?domain=${domain}`)}
                      className="h-9 px-3 rounded-lg bg-white/[0.05] hover:bg-white/[0.11] text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Globe className="w-3.5 h-3.5 text-zinc-300" />
                      <span>Navigateur</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        addPortalPack(domain);
                        showToast(`Pack ${label} activé dans votre bibliothèque.`);
                      }}
                      className="h-9 px-3 rounded-lg border border-white/[0.1] hover:border-white/[0.22] text-zinc-300 hover:text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    >
                      <Layers className="w-3.5 h-3.5 text-zinc-400" />
                      <span>Pack (4)</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Empty State */}
      {filteredSources.length === 0 && (
        <div className="text-center py-16 rounded-2xl bg-[#0d0d12] border border-white/[0.08] px-6 space-y-4">
          <Tv className="w-10 h-10 mx-auto text-zinc-600" />
          <div className="space-y-1">
            <h3 className="font-display text-lg font-semibold text-white">Aucun contenu trouvé</h3>
            <p className="text-zinc-400 text-sm max-w-md mx-auto">
              Ajoutez un flux HLS (m3u8), une URL directe ou rechargez les sources de démonstration.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setIsAddModalOpen(true)}
              className="h-10 px-5 bg-[#E50914] hover:bg-[#F40612] rounded-lg font-semibold text-sm text-white transition-colors"
            >
              Ajouter une source
            </button>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                loadDemoSources();
              }}
              className="h-10 px-5 bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] rounded-lg font-medium text-sm text-zinc-200 transition-colors"
            >
              Charger les démos
            </button>
          </div>
        </div>
      )}

      {/* Add Source Modal */}
      <AddSourceModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        onAdded={(newItem) => handleMediaClick(newItem)}
      />
    </div>
  );
}

export default Home;
