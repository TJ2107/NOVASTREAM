import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  Tv,
  Radio,
  Film,
  Calendar,
  X,
  QrCode,
  CornerDownLeft,
  Clock
} from 'lucide-react';
import { useAppStore, type MediaItem } from '../../store/useAppStore';
import { useAudioStore } from '../../store/useAudioStore';
import { loadXmltvGuide, matchChannelToXmltvId } from '../../services/xmltvService';
import { ShareQRModal } from './ShareQRModal';

interface SpotlightSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type ResultKind = 'epg' | 'live' | 'radio' | 'vod';

interface SpotlightResult {
  key: string;
  kind: ResultKind;
  title: string;
  subtitle: string;
  metaRight?: string;
  isLiveNow?: boolean;
  media: MediaItem;
}

function normalizeText(value: string): string {
  return (value || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

function formatHourMin(ms: number): string {
  const d = new Date(ms);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function SpotlightSearchModal({ isOpen, onClose }: SpotlightSearchModalProps) {
  const navigate = useNavigate();
  const sources = useAppStore((s) => s.sources);
  const favorites = useAppStore((s) => s.favorites);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [shareTarget, setShareTarget] = useState<MediaItem | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setActiveIndex(0);
      setShareTarget(null);
      const t = setTimeout(() => inputRef.current?.focus(), 20);
      return () => clearTimeout(t);
    }
  }, [isOpen]);

  // Index currently airing & upcoming EPG programs mapped to actual app live channels
  const epgIndex = useMemo(() => {
    if (!isOpen) return [];
    const guide = loadXmltvGuide();
    if (!guide) return [];

    const now = Date.now();
    const horizon = now + 8 * 3600 * 1000;
    const liveChannels = sources.filter((s) => s.type === 'live');
    const items: SpotlightResult[] = [];

    for (const channel of liveChannels) {
      const xmlId = matchChannelToXmltvId(channel, guide);
      if (!xmlId) continue;
      const progs = guide.programsByXmlChannel[xmlId] || [];
      for (const prog of progs) {
        if (prog.endMs < now || prog.startMs > horizon) continue;
        const isLiveNow = now >= prog.startMs && now < prog.endMs;
        items.push({
          key: `epg-${channel.id}-${prog.id}`,
          kind: 'epg',
          title: prog.title,
          subtitle: `${channel.title} · ${prog.category}`,
          metaRight: isLiveNow
            ? `En cours · jusqu’à ${formatHourMin(prog.endMs)}`
            : `${formatHourMin(prog.startMs)} – ${formatHourMin(prog.endMs)}`,
          isLiveNow,
          media: channel
        });
      }
    }

    items.sort((a, b) => Number(Boolean(b.isLiveNow)) - Number(Boolean(a.isLiveNow)));
    return items;
  }, [isOpen, sources]);

  // Compute instant categorized results
  const { results, groupedSections } = useMemo(() => {
    const q = normalizeText(query.trim());

    const liveChannels = sources.filter((s) => s.type === 'live');
    const radios = sources.filter((s) => s.type === 'radio');
    const vods = sources.filter((s) => s.type === 'movie' || s.type === 'series');

    const matchesMedia = (item: MediaItem) => {
      if (!q) return true;
      const hay = normalizeText(
        `${item.title} ${item.name || ''} ${item.group || ''} ${item.country || ''} ${item.language || ''} ${item.description || ''}`
      );
      return hay.includes(q);
    };

    const epgMatches: SpotlightResult[] = epgIndex
      .filter((entry) => {
        if (!q) return entry.isLiveNow;
        const hay = normalizeText(`${entry.title} ${entry.subtitle}`);
        return hay.includes(q);
      })
      .slice(0, q ? 8 : 4);

    const liveMatches: SpotlightResult[] = liveChannels
      .filter(matchesMedia)
      .sort((a, b) => Number(favorites.includes(b.id)) - Number(favorites.includes(a.id)))
      .slice(0, q ? 10 : 5)
      .map((ch) => ({
        key: `live-${ch.id}`,
        kind: 'live',
        title: ch.title,
        subtitle: [ch.group || 'TV en direct', ch.country?.toUpperCase()].filter(Boolean).join(' · '),
        metaRight: favorites.includes(ch.id) ? 'Favori' : undefined,
        media: ch
      }));

    const radioMatches: SpotlightResult[] = radios
      .filter(matchesMedia)
      .sort((a, b) => Number(favorites.includes(b.id)) - Number(favorites.includes(a.id)))
      .slice(0, q ? 8 : 4)
      .map((st) => ({
        key: `radio-${st.id}`,
        kind: 'radio',
        title: st.title,
        subtitle: [st.group || 'Radio en direct', st.country?.toUpperCase()].filter(Boolean).join(' · '),
        metaRight: favorites.includes(st.id) ? 'Favori' : undefined,
        media: st
      }));

    const vodMatches: SpotlightResult[] = vods
      .filter(matchesMedia)
      .slice(0, q ? 8 : 3)
      .map((v) => ({
        key: `vod-${v.id}`,
        kind: 'vod',
        title: v.title,
        subtitle: [v.type === 'series' ? 'Série' : 'Film', v.group].filter(Boolean).join(' · '),
        media: v
      }));

    const rawSections: { id: ResultKind; label: string; items: SpotlightResult[] }[] = [
      { id: 'epg', label: q ? 'Programmes EPG' : 'En ce moment à la TV', items: epgMatches },
      { id: 'live', label: 'Chaînes TV en direct', items: liveMatches },
      { id: 'radio', label: 'Stations Radio', items: radioMatches },
      { id: 'vod', label: 'Films & Séries', items: vodMatches }
    ];
    const sections = rawSections.filter((sec) => sec.items.length > 0);

    const flat = sections.flatMap((s) => s.items);
    return { results: flat, groupedSections: sections };
  }, [query, sources, favorites, epgIndex]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  // Keep selected row visible during keyboard navigation
  useEffect(() => {
    const activeEl = listRef.current?.querySelector(`[data-spotlight-index="${activeIndex}"]`);
    if (activeEl) {
      activeEl.scrollIntoView({ block: 'nearest' });
    }
  }, [activeIndex]);

  const handleSelectResult = (entry: SpotlightResult) => {
    onClose();
    if (entry.kind === 'radio') {
      useAudioStore.getState().playTrack(entry.media);
      navigate(`/radio?station=${encodeURIComponent(entry.media.id)}`);
    } else if (entry.kind === 'live' || entry.kind === 'epg') {
      navigate(`/tv/${encodeURIComponent(entry.media.id)}`);
    } else {
      navigate('/library');
    }
  };

  useEffect(() => {
    if (!isOpen || shareTarget) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (results.length === 0 ? 0 : (prev + 1) % results.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          results.length === 0 ? 0 : (prev - 1 + results.length) % results.length
        );
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        handleSelectResult(results[activeIndex]);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, shareTarget, results, activeIndex, onClose]);

  if (!isOpen) return null;

  let runningIndex = -1;

  const renderKindIcon = (kind: ResultKind, isLiveNow?: boolean) => {
    if (kind === 'epg') {
      return isLiveNow ? (
        <Clock className="w-4 h-4 text-[#E50914] shrink-0" />
      ) : (
        <Calendar className="w-4 h-4 text-amber-400 shrink-0" />
      );
    }
    if (kind === 'live') return <Tv className="w-4 h-4 text-zinc-300 shrink-0" />;
    if (kind === 'radio') return <Radio className="w-4 h-4 text-emerald-400 shrink-0" />;
    return <Film className="w-4 h-4 text-indigo-400 shrink-0" />;
  };

  return (
    <>
      <div
        className="fixed inset-0 z-[60] flex items-start justify-center pt-[8vh] sm:pt-[12vh] px-3 sm:px-4 bg-black/80 backdrop-blur-md animate-fade-in"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="Recherche universelle rapide"
      >
        <div
          className="w-full max-w-2xl rounded-2xl bg-[#0c0c12] border border-white/[0.12] shadow-2xl overflow-hidden flex flex-col max-h-[76vh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Search Input Row */}
          <div className="flex items-center gap-3 px-4 h-14 border-b border-white/[0.08] shrink-0">
            <Search className="w-5 h-5 text-zinc-400 shrink-0" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher une chaîne TV, un programme EPG, une radio ou un film..."
              className="flex-1 min-w-0 bg-transparent text-white placeholder-zinc-500 text-sm sm:text-base outline-none"
              autoComplete="off"
              spellCheck={false}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="w-8 h-8 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.08] flex items-center justify-center transition-colors shrink-0"
                aria-label="Effacer"
              >
                <X className="w-4 h-4" />
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="px-2 py-1 rounded-md bg-white/[0.06] border border-white/[0.08] text-[11px] font-mono text-zinc-400 hover:text-white transition-colors shrink-0"
            >
              Échap
            </button>
          </div>

          {/* Categorized Results */}
          <div ref={listRef} className="flex-1 overflow-y-auto py-2 px-2 space-y-4">
            {groupedSections.length === 0 ? (
              <div className="py-12 text-center space-y-1.5">
                <p className="text-sm font-semibold text-zinc-200">Aucun résultat trouvé</p>
                <p className="text-xs text-zinc-500">
                  Essayez le nom d’une chaîne, d’une radio (ex. Top Congo FM) ou d’une émission.
                </p>
              </div>
            ) : (
              groupedSections.map((section) => (
                <div key={section.id} className="space-y-1">
                  <div className="px-3 pt-1 pb-0.5 text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                    {section.label}
                  </div>

                  {section.items.map((entry) => {
                    runningIndex += 1;
                    const idx = runningIndex;
                    const isActive = idx === activeIndex;

                    return (
                      <div
                        key={entry.key}
                        data-spotlight-index={idx}
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => handleSelectResult(entry)}
                        role="button"
                        tabIndex={-1}
                        className={`group flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl cursor-pointer transition-colors ${
                          isActive
                            ? 'bg-white/[0.1] text-white'
                            : 'text-zinc-200 hover:bg-white/[0.06]'
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                              isActive
                                ? 'bg-[#E50914]/15 border-[#E50914]/40'
                                : 'bg-white/[0.04] border-white/[0.07]'
                            }`}
                          >
                            {renderKindIcon(entry.kind, entry.isLiveNow)}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="text-sm font-semibold truncate text-white">
                              {entry.title}
                            </div>
                            <div className="text-xs text-zinc-400 truncate flex items-center gap-1.5">
                              <span className="truncate">{entry.subtitle}</span>
                              {entry.metaRight && (
                                <>
                                  <span aria-hidden="true" className="text-zinc-600">·</span>
                                  <span
                                    className={`shrink-0 tabular-nums ${
                                      entry.isLiveNow ? 'text-[#E50914] font-medium' : 'text-zinc-400'
                                    }`}
                                  >
                                    {entry.metaRight}
                                  </span>
                                </>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setShareTarget(entry.media);
                            }}
                            className="w-9 h-9 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.1] flex items-center justify-center transition-colors"
                            title={`Partager ${entry.media.title} (QR Code)`}
                            aria-label={`Partager ${entry.media.title}`}
                          >
                            <QrCode className="w-4 h-4" />
                          </button>

                          {isActive && (
                            <CornerDownLeft className="w-4 h-4 text-zinc-500 hidden sm:block mr-1" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ))
            )}
          </div>

          {/* Subtle Keyboard Hint Footer */}
          <div className="hidden sm:flex items-center justify-between px-4 py-2.5 border-t border-white/[0.07] bg-[#08080c] text-[11px] text-zinc-500">
            <div className="flex items-center gap-3">
              <span>↑↓ Naviguer</span>
              <span aria-hidden="true" className="text-zinc-700">·</span>
              <span>Entrée Ouvrir</span>
              <span aria-hidden="true" className="text-zinc-700">·</span>
              <span>Échap Fermer</span>
            </div>
            <span className="font-mono text-zinc-500 tabular-nums">
              {results.length} résultat{results.length > 1 ? 's' : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Inline QR Share Modal triggered from a Spotlight row */}
      <ShareQRModal
        isOpen={Boolean(shareTarget)}
        onClose={() => setShareTarget(null)}
        item={shareTarget}
      />
    </>
  );
}
