import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Library as LibraryIcon,
  Search,
  Plus,
  Trash2,
  ExternalLink,
  Download,
  Upload,
  Play,
  Sparkles,
  RefreshCw,
  FileText,
  AlertCircle,
  CheckCircle2,
  RotateCcw,
  Sliders,
  ShieldCheck,
  X
} from 'lucide-react';
import { useAppStore, type MediaType, type MediaItem } from '../store/useAppStore';
import { useAudioStore } from '../store/useAudioStore';
import { AddSourceModal } from '../components/common/AddSourceModal';
import { VPNBadge } from '../components/common/VPNBadge';

export function Library() {
  const navigate = useNavigate();
  const {
    sources,
    removeSource,
    updateSource,
    exportPlaylists,
    importPlaylists,
    addMultipleSources,
    loadDemoSources,
    resetAll,
    clearHistory
  } = useAppStore();
  const { playTrack } = useAudioStore();

  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<MediaItem | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const PAGE_SIZE = 40;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    return sources.filter((item) => {
      const matchType = filterType === 'all' || item.type === filterType;
      const matchSearch =
        !search.trim() ||
        item.title.toLowerCase().includes(search.toLowerCase()) ||
        item.url.toLowerCase().includes(search.toLowerCase()) ||
        (item.group && item.group.toLowerCase().includes(search.toLowerCase()));
      return matchType && matchSearch;
    });
  }, [sources, filterType, search]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [filterType, search]);

  const displayedItems = useMemo(() => {
    return filtered.slice(0, visibleCount);
  }, [filtered, visibleCount]);

  const handleExport = () => {
    const jsonStr = exportPlaylists();
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `streambox-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setStatusMessage('Configuration exportée au format JSON !');
    setTimeout(() => setStatusMessage(null), 3000);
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
          setStatusMessage(`${parsed.sources.length} sources importées avec succès !`);
        } else if (Array.isArray(parsed)) {
          addMultipleSources(parsed);
          setStatusMessage(`${parsed.length} sources importées avec succès !`);
        } else {
          setStatusMessage('Format JSON invalide.');
        }
      } catch (err) {
        setStatusMessage('Erreur lors de la lecture du fichier JSON.');
      }
      setTimeout(() => setStatusMessage(null), 4000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handlePlayItem = (item: MediaItem) => {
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

  return (
    <div className="px-4 py-6 md:px-8 md:py-8 pb-28 md:pb-14 space-y-6 max-w-7xl mx-auto">
      {/* Header and Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-baseline gap-3">
            <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight text-white">
              Bibliothèque
            </h1>
            <span className="text-sm text-zinc-500 tabular-nums">
              {sources.length} éléments
            </span>
          </div>
          <p className="text-zinc-400 text-sm">
            Gérez vos flux, importez vos playlists et sauvegardez votre configuration.
          </p>
        </div>

        {/* Global Toolbar buttons */}
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <VPNBadge compact />

          <button
            type="button"
            onClick={handleExport}
            className="h-10 px-3.5 rounded-lg bg-[#0e0e13] hover:bg-[#17171f] border border-white/[0.08] text-zinc-200 text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap"
            title="Exporter votre bibliothèque au format JSON"
          >
            <Download className="w-4 h-4 text-zinc-400" />
            <span>Exporter</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="h-10 px-3.5 rounded-lg bg-[#0e0e13] hover:bg-[#17171f] border border-white/[0.08] text-zinc-200 text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap"
            title="Importer une sauvegarde JSON"
          >
            <Upload className="w-4 h-4 text-zinc-400" />
            <span>Importer</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".json,application/json"
            onChange={handleImportFile}
            className="hidden"
          />

          <button
            type="button"
            onClick={loadDemoSources}
            className="h-10 px-3 rounded-lg bg-[#0e0e13] hover:bg-[#17171f] border border-white/[0.08] text-zinc-300 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
            title="Recharger les sources de démonstration"
          >
            <Sparkles className="w-4 h-4 text-zinc-400" />
            <span className="hidden sm:inline">Démos</span>
          </button>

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

      {/* Notification Toast */}
      {statusMessage && (
        <div className="px-4 py-3 rounded-xl bg-[#0e0e13] border border-emerald-500/35 text-sm text-emerald-300 flex items-center gap-2.5 animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Search and Filters Bar */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filtrer par titre, groupe ou URL..."
            className="w-full h-10 pl-10 pr-4 rounded-lg bg-[#0e0e13] border border-white/[0.08] text-sm text-white placeholder-zinc-500 focus:border-[#E50914] outline-none transition-colors"
          />
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1 lg:pb-0 scrollbar-none">
          {[
            { id: 'all', label: 'Tout' },
            { id: 'live', label: 'TV direct' },
            { id: 'movie', label: 'Films' },
            { id: 'series', label: 'Séries' },
            { id: 'radio', label: 'Radios' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id)}
              className={`h-9 px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors shrink-0 border ${
                filterType === tab.id
                  ? 'bg-white text-black border-white font-semibold'
                  : 'bg-[#0e0e13] text-zinc-400 border-white/[0.07] hover:text-white hover:border-white/[0.16]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* List Table of Media Sources */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 rounded-2xl bg-[#0d0d12] px-6 border border-white/[0.08] space-y-3">
          <FileText className="w-10 h-10 mx-auto text-zinc-600" />
          <h3 className="font-display text-lg font-semibold text-white">Aucun résultat</h3>
          <p className="text-zinc-400 text-sm max-w-sm mx-auto">
            Aucun élément ne correspond à votre filtre actuel.
          </p>
          <button
            type="button"
            onClick={() => setIsAddModalOpen(true)}
            className="mt-2 h-10 px-5 bg-[#E50914] hover:bg-[#F40612] rounded-lg text-sm font-semibold text-white transition-colors"
          >
            Ajouter une source
          </button>
        </div>
      ) : (
        <div className="rounded-xl bg-[#0c0c10] border border-white/[0.08] divide-y divide-white/[0.06] overflow-hidden">
          {displayedItems.map((item, idx) => (
            <div
              key={`${item.id}-${idx}`}
              className="px-3.5 py-3 flex items-center gap-3.5 hover:bg-white/[0.03] transition-colors group"
            >
              {/* Media Thumbnail */}
              <div
                onClick={() => handlePlayItem(item)}
                className="w-11 h-11 rounded-lg bg-[#14141b] border border-white/[0.08] flex items-center justify-center flex-shrink-0 cursor-pointer overflow-hidden"
              >
                {item.logo || item.poster ? (
                  <img
                    src={item.logo || item.poster}
                    alt={item.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain p-1"
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      (e.currentTarget as HTMLElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <Play className="w-4 h-4 text-zinc-500 ml-0.5" />
                )}
              </div>

              {/* Title & Unboxed Inline Metadata */}
              <div className="flex-1 min-w-0 cursor-pointer" onClick={() => handlePlayItem(item)}>
                <div className="flex items-center gap-2 min-w-0">
                  <h4 className="text-sm font-semibold truncate text-zinc-100 group-hover:text-white transition-colors">
                    {item.title}
                  </h4>
                  <span className="text-xs text-zinc-500 shrink-0 capitalize">{item.type}</span>
                  {item.group && (
                    <>
                      <span className="text-zinc-700 shrink-0" aria-hidden="true">·</span>
                      <span className="text-xs text-zinc-400 truncate">{item.group}</span>
                    </>
                  )}
                  {item.headers && Object.keys(item.headers).length > 0 && (
                    <>
                      <span className="text-zinc-700 shrink-0 hidden sm:inline" aria-hidden="true">·</span>
                      <span className="text-xs text-zinc-400 hidden sm:inline-flex items-center gap-1 shrink-0">
                        <ShieldCheck className="w-3 h-3 text-emerald-400" />
                        <span>
                          {item.headers['User-Agent']?.includes('VLC')
                            ? 'VLC'
                            : item.headers['User-Agent']?.includes('TiviMate')
                            ? 'TiviMate'
                            : item.headers['User-Agent']?.includes('AppleCoreMedia')
                            ? 'Apple'
                            : item.headers['User-Agent']?.includes('Chrome')
                            ? 'Chrome'
                            : 'En-têtes'}
                        </span>
                      </span>
                    </>
                  )}
                </div>
                <p className="text-xs text-zinc-500 truncate font-mono mt-0.5">{item.url}</p>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => handlePlayItem(item)}
                  className="p-1.5 rounded-lg glass hover:bg-purple-600 text-white/80 hover:text-white transition"
                  title="Lancer la lecture"
                >
                  <Play className="w-3.5 h-3.5" />
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setEditingItem(item);
                  }}
                  className="p-1.5 rounded-lg glass hover:bg-white/10 text-white/60 hover:text-purple-300 transition"
                  title="Configurer les en-têtes HTTP de ce flux (User-Agent, Referer, jeton)"
                >
                  <Sliders className="w-3.5 h-3.5" />
                </button>

                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 rounded-lg glass hover:bg-white/10 text-white/60 hover:text-white transition"
                  title="Ouvrir le lien direct dans un nouvel onglet"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>

                <button
                  onClick={() => removeSource(item.id)}
                  className="p-1.5 rounded-lg glass hover:bg-red-500/20 text-red-400 hover:text-red-300 transition"
                  title="Supprimer de la bibliothèque"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}

          {visibleCount < filtered.length && (
            <div className="flex justify-center pt-4 pb-2">
              <button
                onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-purple-950/40 transition transform active:scale-95"
              >
                <span>Afficher plus d'éléments ({filtered.length - visibleCount} restants)</span>
              </button>
            </div>
          )}
        </div>
      )}

      {/* Dangerous Zone: Reset / Clean */}
      <div className="pt-8 border-t border-white/10 flex flex-wrap items-center justify-between gap-4 text-xs text-white/50">
        <span>NOVASTREAM ne stocke aucun média et n'héberge aucun serveur. Données stockées localement.</span>
        <div className="flex items-center gap-3">
          <button
            onClick={() => {
              if (window.confirm('Voulez-vous vraiment vider tout l\'historique de lecture ?')) {
                clearHistory();
                setStatusMessage('Historique vidé avec succès !');
                setTimeout(() => setStatusMessage(null), 3000);
              }
            }}
            className="hover:text-white transition underline"
          >
            Vider l'historique
          </button>
          <button
            onClick={() => {
              if (window.confirm('Voulez-vous réinitialiser tous les réglages et sources aux valeurs d\'usine ? Cette action est irréversible.')) {
                resetAll();
                setStatusMessage('Réinitialisation aux réglages d\'usine effectuée !');
                setTimeout(() => setStatusMessage(null), 3000);
              }
            }}
            className="text-red-400 hover:text-red-300 transition underline"
          >
            Réinitialiser aux réglages d'usine
          </button>
        </div>
      </div>

      {/* Add Modal */}
      <AddSourceModal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
      />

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
            setStatusMessage(`En-têtes mis à jour pour ${editingItem.title}`);
            setTimeout(() => setStatusMessage(null), 3000);
          }}
        />
      )}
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
      <div className="bg-[#12121a] border border-white/20 rounded-2xl max-w-md w-full p-5 shadow-2xl space-y-4 animate-in fade-in zoom-in-95">
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-purple-400" />
            <div>
              <h3 className="text-sm font-bold text-white">En-têtes HTTP de la Source</h3>
              <p className="text-[10px] text-white/50 truncate max-w-[280px]">{item.title}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-lg text-white/50 hover:text-white hover:bg-white/10 transition"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Presets */}
        <div>
          <span className="text-[10px] font-semibold text-white/60 block mb-1.5 uppercase tracking-wider">
            Profils Rapides
          </span>
          <div className="grid grid-cols-3 gap-1.5">
            {[
              { label: 'Standard', ua: '' },
              { label: 'VLC Player', ua: 'VLC/3.0.20 LibVLC/3.0.20' },
              { label: 'TiviMate', ua: 'TiviMate/4.7.0 (Android TV)' },
              { label: 'Apple TV', ua: 'AppleCoreMedia/1.0.0.19F72 (iPad; U; CPU OS 15_5 like Mac OS X; fr_fr)' },
              { label: 'Chrome PC', ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36' }
            ].map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setUserAgent(p.ua)}
                className="px-2 py-1.5 rounded-lg glass text-[10px] font-medium text-white/80 hover:text-white hover:bg-white/10 transition border border-white/5 truncate"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Inputs */}
        <div className="space-y-2.5 text-xs">
          <div>
            <label className="block text-[10px] font-semibold text-white/80 mb-1">
              User-Agent (Agent utilisateur)
            </label>
            <input
              type="text"
              value={userAgent}
              onChange={(e) => setUserAgent(e.target.value)}
              placeholder="Ex: VLC/3.0.20 LibVLC/3.0.20"
              className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-white font-mono text-xs focus:border-purple-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="block text-[10px] font-semibold text-white/80 mb-1">
                Referer
              </label>
              <input
                type="text"
                value={referer}
                onChange={(e) => setReferer(e.target.value)}
                placeholder="https://domaine.com/"
                className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-white font-mono text-xs focus:border-purple-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-white/80 mb-1">
                Origin
              </label>
              <input
                type="text"
                value={origin}
                onChange={(e) => setOrigin(e.target.value)}
                placeholder="https://domaine.com"
                className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-white font-mono text-xs focus:border-purple-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-semibold text-white/80 mb-1">
              Authorization (Jeton)
            </label>
            <input
              type="text"
              value={authorization}
              onChange={(e) => setAuthorization(e.target.value)}
              placeholder="Bearer eyJ..."
              className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-white font-mono text-xs focus:border-purple-500 outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              setUserAgent('');
              setReferer('');
              setOrigin('');
              setAuthorization('');
            }}
            className="px-3 py-1.5 text-xs text-white/60 hover:text-white transition"
          >
            Effacer
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-xl glass hover:bg-white/10 text-xs font-semibold text-white transition"
            >
              Annuler
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="px-4 py-1.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold transition shadow-lg shadow-purple-900/40"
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
