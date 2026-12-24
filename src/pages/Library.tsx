import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Plus,
  Trash2,
  ExternalLink,
  Download,
  Upload,
  Play,
  Sparkles,
  FileText,
  CheckCircle2,
  Sliders,
  ShieldCheck,
  X,
  Activity,
  Tv,
  Radio,
  Lock
} from 'lucide-react';
import { useAppStore, type MediaItem } from '../store/useAppStore';
import { useAudioStore } from '../store/useAudioStore';
import { AddSourceModal } from '../components/common/AddSourceModal';
import { VPNBadge } from '../components/common/VPNBadge';
import { ParentalPinModal, isChannelLockedByParental } from '../components/common/ParentalPinModal';
import { ChannelIcon } from '../components/tv/ChannelIcon';
import { StationIcon } from '../components/radio/StationIcon';

export function Library() {
  const navigate = useNavigate();
  const {
    sources,
    removeSource,
    updateSource,
    exportPlaylists,
    addMultipleSources,
    loadDemoSources,
    resetAll,
    clearHistory,
    parentalControl,
    parentalUnlockedUntil
  } = useAppStore();
  const { playTrack } = useAudioStore();

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'live' | 'radio'>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [pinPromptOpen, setPinPromptOpen] = useState(false);
  const [pendingAction, setPendingAction] = useState<(() => void) | null>(null);
  const [editingItem, setEditingItem] = useState<MediaItem | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [healthFilter, setHealthFilter] = useState<'all' | 'online' | 'offline'>('all');
  const [testingHealth, setTestingHealth] = useState(false);
  const [healthProgress, setHealthProgress] = useState<{ done: number; total: number } | null>(null);
  const [healthResults, setHealthResults] = useState<
    Record<string, { ok: boolean; status: number; latencyMs: number; error?: string }>
  >({});

  const PAGE_SIZE = 40;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const libraryStats = useMemo(() => {
    let live = 0;
    let radio = 0;
    for (let i = 0; i < sources.length; i++) {
      if (sources[i].type === 'live') live++;
      else if (sources[i].type === 'radio') radio++;
    }
    return { live, radio, total: live + radio };
  }, [sources]);

  const baseFiltered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return sources.filter((item) => {
      if (item.type !== 'live' && item.type !== 'radio') return false;
      const matchType = filterType === 'all' || item.type === filterType;
      const matchSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.url.toLowerCase().includes(q) ||
        (item.group && item.group.toLowerCase().includes(q));
      return matchType && matchSearch;
    });
  }, [sources, filterType, search]);

  const filtered = useMemo(() => {
    if (healthFilter === 'all') return baseFiltered;
    return baseFiltered.filter((item) => {
      const res = healthResults[item.id];
      if (!res) return false;
      return healthFilter === 'online' ? res.ok : !res.ok;
    });
  }, [baseFiltered, healthFilter, healthResults]);

  const healthStats = useMemo(() => {
    let online = 0;
    let offline = 0;
    Object.values(healthResults).forEach((r) => {
      if (r.ok) online++;
      else offline++;
    });
    return { total: online + offline, online, offline };
  }, [healthResults]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filterType, search, healthFilter]);

  const displayedItems = useMemo(() => {
    return filtered.slice(0, visibleCount);
  }, [filtered, visibleCount]);

  const showToast = (msg: string, ms = 3500) => {
    setStatusMessage(msg);
    setTimeout(() => setStatusMessage(null), ms);
  };

  const handleCheckStreamsHealth = async () => {
    if (testingHealth || baseFiltered.length === 0) return;
    const targets = baseFiltered.slice(0, 120);
    setTestingHealth(true);
    setHealthProgress({ done: 0, total: targets.length });

    const accumulated: Record<string, { ok: boolean; status: number; latencyMs: number; error?: string }> = {
      ...healthResults
    };

    try {
      for (let i = 0; i < targets.length; i += 20) {
        const batch = targets.slice(i, i + 20);
        const resp = await fetch('/api/health-check', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: batch.map((it) => ({ id: it.id, url: it.url }))
          })
        });
        if (resp.ok) {
          const data = await resp.json();
          if (data?.results && typeof data.results === 'object') {
            Object.assign(accumulated, data.results);
            setHealthResults({ ...accumulated });
          }
        }
        setHealthProgress({ done: Math.min(i + batch.length, targets.length), total: targets.length });
      }
      const onlineCount = targets.filter((t) => accumulated[t.id]?.ok).length;
      showToast(`Test terminé : ${onlineCount}/${targets.length} flux en ligne.`, 4000);
    } catch {
      showToast('Impossible de terminer le test de santé des flux.');
    } finally {
      setTestingHealth(false);
      setHealthProgress(null);
    }
  };

  const handleExport = () => {
    const jsonStr = exportPlaylists();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `novastream-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Configuration exportée au format JSON.');
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = JSON.parse(text);

        if (Array.isArray(parsed.sources)) {
          addMultipleSources(parsed.sources);
          showToast(`${parsed.sources.length} sources importées avec succès.`);
        } else if (Array.isArray(parsed)) {
          addMultipleSources(parsed);
          showToast(`${parsed.length} sources importées avec succès.`);
        } else {
          showToast('Format JSON invalide.');
        }
      } catch {
        showToast('Erreur lors de la lecture du fichier JSON.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const launchItemDirect = (item: MediaItem) => {
    if (item.type === 'radio') {
      playTrack(item);
      navigate('/radio');
    } else if (item.type === 'live') {
      navigate(`/tv/${item.id}`);
    } else {
      navigate(`/browser?url=${encodeURIComponent(item.url)}`);
    }
  };

  const handlePlayItem = (item: MediaItem) => {
    if (isChannelLockedByParental(item, parentalControl, parentalUnlockedUntil)) {
      setPendingAction(() => () => launchItemDirect(item));
      setPinPromptOpen(true);
      return;
    }
    launchItemDirect(item);
  };

  const handleOpenAddModal = () => {
    if (
      parentalControl?.enabled &&
      parentalControl?.pinHash &&
      parentalControl?.lockAddSource &&
      Date.now() > parentalUnlockedUntil
    ) {
      setPendingAction(() => () => setIsAddModalOpen(true));
      setPinPromptOpen(true);
      return;
    }
    setIsAddModalOpen(true);
  };

  const getHeaderLabel = (item: MediaItem) => {
    if (!item.headers || Object.keys(item.headers).length === 0) return null;
    const ua = item.headers['User-Agent'] || '';
    if (ua.includes('VLC')) return 'Profil VLC';
    if (ua.includes('TiviMate')) return 'Profil TiviMate';
    if (ua.includes('AppleCoreMedia')) return 'Profil Apple';
    if (ua.includes('Chrome')) return 'Profil Chrome';
    return 'En-têtes HTTP';
  };

  return (
    <div className="px-4 py-5 sm:px-6 md:px-8 md:py-8 pb-28 md:pb-14 space-y-6 max-w-7xl mx-auto">
      {/* Header & Responsive Primary Action */}
      <header className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-white">
              Bibliothèque
            </h1>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-zinc-400">
              <span className="tabular-nums">{libraryStats.live} chaînes TV</span>
              <span aria-hidden="true" className="text-zinc-700">·</span>
              <span className="tabular-nums">{libraryStats.radio} radios</span>
              {healthStats.total > 0 && (
                <>
                  <span aria-hidden="true" className="text-zinc-700">·</span>
                  <span className="tabular-nums text-emerald-400">
                    {healthStats.online}/{healthStats.total} en ligne
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden sm:block">
              <VPNBadge compact />
            </div>
            <button
              type="button"
              onClick={handleOpenAddModal}
              className="w-full sm:w-auto h-11 sm:h-10 px-5 rounded-xl bg-[#E50914] hover:bg-[#F40612] text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shadow-sm shadow-[#E50914]/25"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>Ajouter un flux</span>
            </button>
          </div>
        </div>

        {/* Secondary Management Actions Bar (Clean 2x2 grid on mobile, inline flex on tablet/desktop) */}
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleCheckStreamsHealth}
            disabled={testingHealth || baseFiltered.length === 0}
            className={`col-span-2 sm:col-span-1 h-10 px-3.5 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap disabled:opacity-50 ${
              testingHealth
                ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-300'
                : 'bg-[#0e0e13] hover:bg-[#16161f] border-white/[0.08] text-zinc-200'
            }`}
            title="Tester en un clic si vos flux TV et Radio sont accessibles"
          >
            <Activity className={`w-4 h-4 shrink-0 ${testingHealth ? 'text-emerald-400 animate-pulse' : 'text-emerald-400'}`} />
            <span>
              {testingHealth && healthProgress
                ? `Vérification ${healthProgress.done}/${healthProgress.total}...`
                : 'Tester la santé des flux'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleExport}
            className="h-10 px-3.5 rounded-xl bg-[#0e0e13] hover:bg-[#16161f] border border-white/[0.08] text-zinc-200 text-xs font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            title="Exporter votre bibliothèque au format JSON"
          >
            <Download className="w-4 h-4 text-zinc-400 shrink-0" />
            <span>Exporter</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-10 px-3.5 rounded-xl bg-[#0e0e13] hover:bg-[#16161f] border border-white/[0.08] text-zinc-200 text-xs font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            title="Importer une sauvegarde JSON"
          >
            <Upload className="w-4 h-4 text-zinc-400 shrink-0" />
            <span>Importer</span>
          </button>

          <button
            type="button"
            onClick={() => {
              loadDemoSources();
              showToast('Chaînes et radios de démonstration rechargées.');
            }}
            className="col-span-2 sm:col-span-1 h-10 px-3.5 rounded-xl bg-[#0e0e13] hover:bg-[#16161f] border border-white/[0.08] text-zinc-300 hover:text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            title="Recharger les sources de démonstration"
          >
            <Sparkles className="w-4 h-4 text-zinc-400 shrink-0" />
            <span>Recharger démos</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>
      </header>

      {/* Notification Toast */}
      {statusMessage && (
        <div className="px-4 py-3 rounded-xl bg-[#0e0e13] border border-emerald-500/35 text-sm text-emerald-300 flex items-center justify-between gap-3 animate-fade-in">
          <div className="flex items-center gap-2.5 min-w-0">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="truncate">{statusMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-zinc-400 hover:text-white p-1"
            aria-label="Fermer la notification"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Search & Segmented Filters Bar */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 lg:max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Rechercher par titre, groupe ou lien..."
            className="w-full h-11 sm:h-10 pl-10 pr-10 rounded-xl bg-[#0e0e13] border border-white/[0.09] text-sm text-white placeholder-zinc-500 focus:border-[#E50914] outline-none transition-colors"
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

        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none pb-0.5 lg:pb-0">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0e0e13] border border-white/[0.08] shrink-0">
            {[
              { id: 'all' as const, label: 'Tout', count: libraryStats.total },
              { id: 'live' as const, label: 'TV direct', count: libraryStats.live },
              { id: 'radio' as const, label: 'Radios', count: libraryStats.radio }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterType(tab.id)}
                className={`h-8 px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors flex items-center gap-1.5 ${
                  filterType === tab.id
                    ? 'bg-white text-black font-semibold'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`tabular-nums text-[11px] ${filterType === tab.id ? 'text-black/70' : 'text-zinc-500'}`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {healthStats.total > 0 && (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#0e0e13] border border-white/[0.08] shrink-0">
              {[
                { id: 'all' as const, label: 'Tous' },
                { id: 'online' as const, label: `En ligne (${healthStats.online})` },
                { id: 'offline' as const, label: `Hors ligne (${healthStats.offline})` }
              ].map((hf) => (
                <button
                  key={hf.id}
                  type="button"
                  onClick={() => setHealthFilter(hf.id)}
                  className={`h-8 px-3 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    healthFilter === hf.id
                      ? hf.id === 'online'
                        ? 'bg-emerald-500/20 text-emerald-300 font-semibold'
                        : hf.id === 'offline'
                        ? 'bg-red-500/20 text-red-300 font-semibold'
                        : 'bg-white/15 text-white font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {hf.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Responsive Sources Container */}
      {filtered.length === 0 ? (
        <div className="text-center py-14 sm:py-16 rounded-2xl bg-[#0d0d12] px-6 border border-white/[0.08] space-y-3">
          <FileText className="w-10 h-10 mx-auto text-zinc-600" />
          <h3 className="font-display text-lg font-semibold text-white">Aucun flux trouvé</h3>
          <p className="text-zinc-400 text-sm max-w-sm mx-auto">
            Aucun élément ne correspond à votre recherche ou au filtre sélectionné.
          </p>
          <button
            type="button"
            onClick={handleOpenAddModal}
            className="mt-2 h-10 px-5 bg-[#E50914] hover:bg-[#F40612] rounded-xl text-sm font-semibold text-white transition-colors"
          >
            Ajouter une source
          </button>
        </div>
      ) : (
        <div className="rounded-2xl bg-[#0c0c10] border border-white/[0.08] divide-y divide-white/[0.06] overflow-hidden">
          {displayedItems.map((item, idx) => {
            const health = healthResults[item.id];
            const headerLabel = getHeaderLabel(item);
            const isLocked = isChannelLockedByParental(item, parentalControl, parentalUnlockedUntil);

            return (
              <div
                key={`${item.id}-${idx}`}
                className="p-3.5 sm:px-4 sm:py-3.5 flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 hover:bg-white/[0.03] transition-colors group"
              >
                {/* Top/Left: Icon + Title + Unboxed Metadata */}
                <div
                  onClick={() => handlePlayItem(item)}
                  className="flex items-start sm:items-center gap-3.5 flex-1 min-w-0 cursor-pointer"
                >
                  <div className="shrink-0">
                    {item.type === 'radio' ? (
                      <StationIcon station={item} size="sm" />
                    ) : (
                      <ChannelIcon channel={{ ...item, logo: item.poster || item.logo }} size="sm" />
                    )}
                  </div>

                  <div className="flex-1 min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <h4 className="text-sm sm:text-[15px] font-semibold truncate text-zinc-100 group-hover:text-white transition-colors">
                        {item.title}
                      </h4>
                      {isLocked && (
                        <Lock className="w-3.5 h-3.5 text-[#E50914] shrink-0" aria-label="Verrouillé par code PIN" />
                      )}
                    </div>

                    {/* Clean Unboxed Metadata Line */}
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-zinc-400">
                      <span className="inline-flex items-center gap-1 text-zinc-300 font-medium">
                        {item.type === 'live' ? (
                          <Tv className="w-3 h-3 text-[#E50914]" />
                        ) : (
                          <Radio className="w-3 h-3 text-cyan-400" />
                        )}
                        {item.type === 'live' ? 'TV direct' : 'Radio'}
                      </span>

                      {item.group && (
                        <>
                          <span className="text-zinc-700" aria-hidden="true">·</span>
                          <span className="truncate max-w-[160px] sm:max-w-[220px]">{item.group}</span>
                        </>
                      )}

                      {headerLabel && (
                        <>
                          <span className="text-zinc-700" aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-emerald-400/90">
                            <ShieldCheck className="w-3 h-3" />
                            <span>{headerLabel}</span>
                          </span>
                        </>
                      )}

                      {health && (
                        <>
                          <span className="text-zinc-700" aria-hidden="true">·</span>
                          <span
                            className={`font-mono font-medium tabular-nums ${
                              health.ok ? 'text-emerald-400' : 'text-red-400'
                            }`}
                            title={health.ok ? `HTTP ${health.status}` : health.error || `HTTP ${health.status}`}
                          >
                            {health.ok ? `En ligne ${health.latencyMs}ms` : 'Hors ligne'}
                          </span>
                        </>
                      )}
                    </div>

                    <p className="text-[11px] sm:text-xs text-zinc-500 truncate font-mono">
                      {item.url}
                    </p>
                  </div>
                </div>

                {/* Bottom/Right: Ergonomic Touch-Friendly Action Controls (>=40px on mobile) */}
                <div className="flex items-center justify-between sm:justify-end gap-2 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/[0.05] shrink-0">
                  <button
                    type="button"
                    onClick={() => handlePlayItem(item)}
                    className="flex-1 sm:flex-initial h-10 sm:h-9 px-3.5 rounded-xl bg-[#E50914] hover:bg-[#F40612] text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                    title="Lancer la lecture"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Lire</span>
                  </button>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setEditingItem(item);
                      }}
                      className="min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36px] rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-300 hover:text-white flex items-center justify-center transition-colors"
                      title="Configurer les en-têtes HTTP (User-Agent, Referer, jeton)"
                      aria-label="Configurer les en-têtes HTTP"
                    >
                      <Sliders className="w-4 h-4" />
                    </button>

                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36px] rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-300 hover:text-white flex items-center justify-center transition-colors"
                      title="Ouvrir le lien direct dans un nouvel onglet"
                      aria-label="Ouvrir le lien direct"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>

                    <button
                      type="button"
                      onClick={() => removeSource(item.id)}
                      className="min-w-[40px] min-h-[40px] sm:min-w-[36px] sm:min-h-[36px] rounded-xl bg-red-950/30 hover:bg-red-500/25 border border-red-500/25 text-red-400 hover:text-red-300 flex items-center justify-center transition-colors"
                      title="Supprimer de la bibliothèque"
                      aria-label="Supprimer de la bibliothèque"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}

          {visibleCount < filtered.length && (
            <div className="p-4 flex justify-center bg-[#09090d]">
              <button
                type="button"
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="h-10 px-6 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-white font-semibold text-xs flex items-center gap-2 transition-colors tabular-nums"
              >
                <span>Afficher plus ({filtered.length - visibleCount} restants)</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Footer Cleanup Actions */}
      <footer className="pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs text-zinc-500">
        <span>
          NOVASTREAM ne stocke aucun média. Vos playlists sont synchronisées avec votre compte et sauvegardées localement.
        </span>
        <div className="flex flex-wrap items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={() => {
              if (window.confirm("Voulez-vous vraiment vider tout l'historique de lecture ?")) {
                clearHistory();
                showToast('Historique vidé avec succès.');
              }
            }}
            className="text-zinc-300 hover:text-white transition-colors underline underline-offset-4 py-1"
          >
            Vider l'historique
          </button>
          <button
            type="button"
            onClick={() => {
              if (
                window.confirm(
                  "Voulez-vous réinitialiser tous les réglages et sources aux valeurs d'usine ? Cette action est irréversible."
                )
              ) {
                resetAll();
                showToast("Réinitialisation aux réglages d'usine effectuée.");
              }
            }}
            className="text-red-400 hover:text-red-300 transition-colors underline underline-offset-4 py-1"
          >
            Réinitialiser tout
          </button>
        </div>
      </footer>

      {/* Add Modal */}
      <AddSourceModal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} />

      {/* Edit Headers Modal */}
      {editingItem && (
        <EditItemHeadersModal
          item={editingItem}
          onClose={() => setEditingItem(null)}
          onSave={(headers) => {
            updateSource(editingItem.id, {
              headers,
              userAgent: headers?.['User-Agent'],
              referer: headers?.['Referer'],
              origin: headers?.['Origin']
            });
            setEditingItem(null);
            showToast(`En-têtes mis à jour pour ${editingItem.title}.`);
          }}
        />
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

function EditItemHeadersModal({
  item,
  onClose,
  onSave
}: {
  item: MediaItem;
  onClose: () => void;
  onSave: (headers?: Record<string, string>) => void;
}) {
  const [userAgent, setUserAgent] = useState(item.headers?.['User-Agent'] || item.userAgent || '');
  const [referer, setReferer] = useState(item.headers?.['Referer'] || item.referer || '');
  const [origin, setOrigin] = useState(item.headers?.['Origin'] || item.origin || '');
  const [authorization, setAuthorization] = useState(item.headers?.['Authorization'] || '');

  const handleSave = () => {
    const built: Record<string, string> = {};
    if (userAgent.trim()) built['User-Agent'] = userAgent.trim();
    if (referer.trim()) built['Referer'] = referer.trim();
    if (origin.trim()) built['Origin'] = origin.trim();
    if (authorization.trim()) built['Authorization'] = authorization.trim();
    onSave(Object.keys(built).length > 0 ? built : undefined);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
      <div className="bg-[#0e0e14] border border-white/15 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4 animate-fade-in">
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ShieldCheck className="w-5 h-5 text-[#E50914] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white">En-têtes HTTP du flux</h3>
              <p className="text-xs text-zinc-400 truncate">{item.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Presets */}
        <div>
          <span className="text-xs font-medium text-zinc-400 block mb-2">Profils rapides</span>
          <div className="flex flex-wrap gap-1.5">
            {[
              { label: 'Standard', ua: '' },
              { label: 'VLC Player', ua: 'VLC/3.0.20 LibVLC/3.0.20' },
              { label: 'TiviMate', ua: 'TiviMate/4.7.0 (Android TV)' },
              {
                label: 'Apple TV',
                ua: 'AppleCoreMedia/1.0.0.19F72 (iPad; U; CPU OS 15_5 like Mac OS X; fr_fr)'
              },
              {
                label: 'Chrome PC',
                ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
              }
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setUserAgent(p.ua)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  userAgent === p.ua
                    ? 'bg-white text-black border-white font-semibold'
                    : 'bg-white/[0.04] hover:bg-white/[0.1] border-white/[0.08] text-zinc-300'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Inputs */}
        <div className="space-y-3 text-xs">
          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">User-Agent</label>
            <input
              type="text"
              value={userAgent}
              onChange={(e) => setUserAgent(e.target.value)}
              placeholder="Ex : VLC/3.0.20 LibVLC/3.0.20"
              className="w-full h-10 px-3 rounded-xl bg-black/60 border border-white/[0.12] text-white font-mono text-xs focus:border-[#E50914] outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Referer</label>
              <input
                type="text"
                value={referer}
                onChange={(e) => setReferer(e.target.value)}
                placeholder="https://domaine.com/"
                className="w-full h-10 px-3 rounded-xl bg-black/60 border border-white/[0.12] text-white font-mono text-xs focus:border-[#E50914] outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-zinc-300 mb-1">Origin</label>
              <input
                type="text"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="https://domaine.com"
                className="w-full h-10 px-3 rounded-xl bg-black/60 border border-white/[0.12] text-white font-mono text-xs focus:border-[#E50914] outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-zinc-300 mb-1">Authorization (Jeton)</label>
            <input
              type="text"
              value={authorization}
              onChange={(e) => setAuthorization(e.target.value)}
              placeholder="Bearer eyJ..."
              className="w-full h-10 px-3 rounded-xl bg-black/60 border border-white/[0.12] text-white font-mono text-xs focus:border-[#E50914] outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={() => {
              setUserAgent('');
              setReferer('');
              setOrigin('');
              setAuthorization('');
            }}
            className="px-3 py-2 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            Effacer
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-9 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-white transition-colors"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="h-9 px-4 rounded-xl bg-[#E50914] hover:bg-[#F40612] text-white text-xs font-semibold transition-colors"
            >
              Enregistrer
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Library;
