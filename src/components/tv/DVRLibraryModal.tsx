import React, { useState, useEffect, useCallback } from 'react';
import {
  Film,
  Play,
  Download,
  Trash2,
  X,
  HardDrive,
  Clock
} from 'lucide-react';
import {
  getAllDVRRecordings,
  deleteDVRRecording,
  downloadDVRRecording,
  type DVRRecordingItem
} from '../../services/dvrService';

interface DVRLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 Mo';
  const mb = bytes / (1024 * 1024);
  if (mb < 1) return `${Math.round(bytes / 1024)} Ko`;
  return `${mb.toFixed(1)} Mo`;
}

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function DVRLibraryModal({ isOpen, onClose }: DVRLibraryModalProps) {
  const [recordings, setRecordings] = useState<DVRRecordingItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [playingItem, setPlayingItem] = useState<DVRRecordingItem | null>(null);
  const [playingUrl, setPlayingUrl] = useState<string | null>(null);

  const loadRecordings = useCallback(async () => {
    setLoading(true);
    try {
      const list = await getAllDVRRecordings();
      setRecordings(list);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadRecordings();
    } else {
      if (playingUrl) {
        URL.revokeObjectURL(playingUrl);
        setPlayingUrl(null);
      }
      setPlayingItem(null);
    }
  }, [isOpen, loadRecordings]);

  const handlePlay = (item: DVRRecordingItem) => {
    if (!item.blob) return;
    if (playingUrl) URL.revokeObjectURL(playingUrl);
    const url = URL.createObjectURL(item.blob);
    setPlayingUrl(url);
    setPlayingItem(item);
  };

  const handleDelete = async (id: string) => {
    await deleteDVRRecording(id);
    if (playingItem?.id === id) {
      if (playingUrl) URL.revokeObjectURL(playingUrl);
      setPlayingUrl(null);
      setPlayingItem(null);
    }
    loadRecordings();
  };

  if (!isOpen) return null;

  const totalSize = recordings.reduce((acc, r) => acc + (r.sizeBytes || 0), 0);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-[#09090d] border border-white/10 p-5 sm:p-6 shadow-2xl text-white space-y-5 max-h-[90vh] overflow-y-auto no-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#E50914]/15 border border-[#E50914]/30 flex items-center justify-center text-[#E50914] shrink-0">
              <Film className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold tracking-tight text-white">
                Mes Replays & Enregistrements DVR
              </h3>
              <p className="text-xs text-zinc-400 tabular-nums">
                {recordings.length} extrait{recordings.length > 1 ? 's' : ''} hors ligne · {formatBytes(totalSize)} stockés sur l'appareil
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-xl text-zinc-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors"
            aria-label="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Inline Offline Video Player */}
        {playingItem && playingUrl && (
          <div className="space-y-2.5 bg-black rounded-2xl overflow-hidden border border-white/10">
            <video
              src={playingUrl}
              controls
              autoPlay
              className="w-full max-h-[340px] bg-black"
            />
            <div className="px-4 pb-3 flex items-center justify-between gap-2 text-xs">
              <div className="min-w-0">
                <div className="font-semibold text-white truncate">{playingItem.channelTitle}</div>
                <div className="text-zinc-400 text-[11px] tabular-nums">
                  {new Date(playingItem.createdAt).toLocaleString('fr-FR')} · {formatDuration(playingItem.durationSeconds)}
                </div>
              </div>
              <button
                type="button"
                onClick={() => playingItem.blob && downloadDVRRecording(playingItem, playingItem.blob)}
                className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white font-medium flex items-center gap-1.5 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Télécharger</span>
              </button>
            </div>
          </div>
        )}

        {/* List */}
        {loading ? (
          <p className="text-xs text-zinc-400 py-10 text-center">Chargement des enregistrements...</p>
        ) : recordings.length === 0 ? (
          <div className="py-12 text-center space-y-2.5">
            <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 mx-auto flex items-center justify-center text-zinc-500">
              <HardDrive className="w-6 h-6" />
            </div>
            <p className="text-sm font-semibold text-zinc-200">Aucun replay sauvegardé</p>
            <p className="text-xs text-zinc-500 max-w-sm mx-auto">
              Pendant le visionnage d'une chaîne TV en direct, cliquez sur le bouton d'enregistrement (REC) dans la barre du lecteur pour sauvegarder un extrait hors ligne.
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {recordings.map((item) => (
              <div
                key={item.id}
                className={`p-3 rounded-2xl border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  playingItem?.id === item.id
                    ? 'bg-red-950/30 border-[#E50914]/40'
                    : 'bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.06]'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-white truncate">
                    {item.programTitle || item.channelTitle}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400 mt-0.5 tabular-nums">
                    <span>{item.channelTitle}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      {formatDuration(item.durationSeconds)}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{formatBytes(item.sizeBytes)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{new Date(item.createdAt).toLocaleDateString('fr-FR')}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handlePlay(item)}
                    className="h-9 px-3 rounded-xl bg-[#E50914] hover:bg-[#F40612] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Lire</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => item.blob && downloadDVRRecording(item, item.blob)}
                    className="h-9 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-zinc-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
                    title="Exporter le fichier vidéo"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item.id)}
                    className="h-9 w-9 rounded-xl text-zinc-500 hover:text-red-400 hover:bg-white/[0.06] flex items-center justify-center transition-colors"
                    aria-label="Supprimer l'enregistrement"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
