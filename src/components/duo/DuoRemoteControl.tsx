import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Smartphone,
  Play,
  Pause,
  FastForward,
  Rewind,
  Volume2,
  VolumeX,
  Maximize2,
  ChevronUp,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Tv,
  Wifi,
  Layers
} from 'lucide-react';
import { useDuoStore } from '../../store/useDuoStore';
import { useAppStore } from '../../store/useAppStore';
import { useAudioStore } from '../../store/useAudioStore';
import { DuoMediaSelectorModal } from './DuoMediaSelectorModal';

export function DuoRemoteControl() {
  const navigate = useNavigate();
  const {
    activeMedia,
    playback,
    isPaired,
    tvDeviceName,
    sendRemoteAction,
    pullToPhone,
    castToTV
  } = useDuoStore();

  const { sources } = useAppStore();
  const { playTrack } = useAudioStore();
  const [feedbackEffect, setFeedbackEffect] = useState<string | null>(null);
  const [isMediaSelectorOpen, setIsMediaSelectorOpen] = useState(false);

  const triggerHaptic = (btnName: string) => {
    setFeedbackEffect(btnName);
    setTimeout(() => setFeedbackEffect(null), 1400);
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    sendRemoteAction('seek', val);
  };

  const handleVolume = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = parseFloat(e.target.value);
    sendRemoteAction('volume', val);
  };

  const handlePullToPhone = () => {
    const pulled = pullToPhone();
    if (pulled) {
      if (pulled.media.type === 'radio') {
        playTrack(pulled.media);
        navigate('/radio');
      } else if (
        pulled.media.group?.includes('TV en Ligne') ||
        pulled.media.group?.includes('Portail') ||
        pulled.media.group?.includes('Sites Web')
      ) {
        navigate(`/browser?url=${encodeURIComponent(pulled.media.url)}`);
      } else if (pulled.media.type === 'live') {
        navigate(`/tv/${pulled.media.id}`);
      } else {
        navigate(`/browser?url=${encodeURIComponent(pulled.media.url)}`);
      }
    }
  };

  const formatTime = (secs: number) => {
    if (isNaN(secs) || secs < 0) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const handleNextChannel = () => {
    const channels = sources.filter(
      (s) => s.type === 'live' || s.group?.includes('Portail') || s.group === 'TV en Ligne'
    );
    if (channels.length === 0) return;
    const currentIdx = channels.findIndex((s) => s.id === activeMedia?.id);
    const nextIdx = currentIdx === -1 ? 0 : (currentIdx + 1) % channels.length;
    const nextItem = channels[nextIdx];
    if (nextItem) {
      castToTV(nextItem, 0);
      triggerHaptic(`CH+ : ${nextItem.title}`);
    }
  };

  const handlePrevChannel = () => {
    const channels = sources.filter(
      (s) => s.type === 'live' || s.group?.includes('Portail') || s.group === 'TV en Ligne'
    );
    if (channels.length === 0) return;
    const currentIdx = channels.findIndex((s) => s.id === activeMedia?.id);
    const prevIdx = currentIdx === -1 ? 0 : (currentIdx - 1 + channels.length) % channels.length;
    const prevItem = channels[prevIdx];
    if (prevItem) {
      castToTV(prevItem, 0);
      triggerHaptic(`CH- : ${prevItem.title}`);
    }
  };

  const defaultLive = sources.find((s) => s.type === 'live');
  const currentMediaTitle = activeMedia?.title || defaultLive?.title || 'Flux TV en direct';
  const currentDuration = playback.duration || 596;

  return (
    <div className="relative mx-auto w-full max-w-[360px] rounded-3xl sm:rounded-[36px] p-3.5 sm:p-4 bg-gradient-to-b from-[#16162b] via-[#0d0d1f] to-[#070712] border-2 sm:border-[3px] border-cyan-500/30 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.85),0_0_32px_rgba(6,182,212,0.12)] flex flex-col justify-between gap-2.5 text-white select-none">
      {/* Smartphone Top Bezel */}
      <div className="flex items-center justify-between px-2 pb-2 border-b border-white/10 gap-2">
        <div className="flex items-center gap-1.5 text-[10px] font-mono text-cyan-300 shrink-0">
          <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
          <span className="font-bold tracking-wider">DUO PILOTE</span>
        </div>

        <div className="w-16 h-3.5 rounded-full bg-black/80 border border-white/10 flex items-center justify-center shrink-0">
          <div className="w-1.5 h-1.5 rounded-full bg-cyan-400/60" />
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className={`w-2 h-2 rounded-full ${isPaired ? 'bg-emerald-400' : 'bg-amber-400'}`} />
          <span className="text-[10px] font-mono text-white/60">{isPaired ? 'DIRECT' : 'PAIR'}</span>
        </div>
      </div>

      {/* Feedback pill (non-blocking) */}
      {feedbackEffect && (
        <div className="px-3 py-1 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-200 font-semibold text-[11px] text-center truncate animate-fade-in">
          {feedbackEffect}
        </div>
      )}

      {/* Connection Indicator Bar */}
      <div className="px-3 py-1.5 rounded-xl bg-indigo-950/60 border border-indigo-400/25 flex items-center justify-between gap-2 text-[11px]">
        <div className="flex items-center gap-1.5 min-w-0">
          <Tv className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
          <span className="font-semibold truncate text-indigo-100">{tvDeviceName}</span>
        </div>
        <span className="text-[10px] font-mono text-emerald-400 font-semibold flex items-center gap-1 shrink-0">
          <Wifi className="w-3 h-3" />
          <span>Connecté</span>
        </span>
      </div>

      {/* Mini Screen Preview + Seek */}
      <div className="p-2.5 sm:p-3 rounded-2xl bg-black/55 border border-white/10 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] uppercase font-bold text-cyan-400 tracking-wider truncate">
            En cours sur la télé
          </span>
          <span className="text-[10px] font-mono text-white/50 shrink-0">{playback.quality}</span>
        </div>

        <div className="font-bold text-xs truncate text-white/95">{currentMediaTitle}</div>

        <div className="space-y-1">
          <input
            type="range"
            min={0}
            max={currentDuration}
            step={1}
            value={playback.currentTime}
            onChange={handleSeek}
            aria-label="Position de lecture"
            className="w-full h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-cyan-400"
          />
          <div className="flex justify-between text-[10px] font-mono text-white/50 tabular-nums">
            <span>{formatTime(playback.currentTime)}</span>
            <span>{formatTime(currentDuration)}</span>
          </div>
        </div>
      </div>

      {/* Primary Play / Pause & Skip Row */}
      <div className="flex items-center justify-center gap-4 py-1">
        <button
          type="button"
          onClick={() => {
            triggerHaptic('Recul -10s');
            sendRemoteAction('skip', -10);
          }}
          className="w-11 h-11 rounded-2xl glass hover:bg-white/10 active:scale-95 transition flex flex-col items-center justify-center text-white/85"
          title="Reculer de 10s"
        >
          <Rewind className="w-4 h-4" />
          <span className="text-[9px] font-mono mt-0.5">-10s</span>
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic(playback.isPlaying ? 'Pause' : 'Lecture');
            sendRemoteAction('togglePlay');
          }}
          className={`w-16 h-16 sm:w-[70px] sm:h-[70px] rounded-full flex items-center justify-center transition-all active:scale-95 shadow-xl border-2 ${
            playback.isPlaying
              ? 'bg-gradient-to-br from-cyan-500 via-indigo-600 to-purple-600 border-cyan-300 text-white shadow-cyan-500/30'
              : 'bg-[#1e1e3e] border-white/25 text-white/80 hover:text-white'
          }`}
          title={playback.isPlaying ? 'Mettre en pause' : 'Lancer la lecture'}
        >
          {playback.isPlaying ? <Pause className="w-7 h-7" /> : <Play className="w-7 h-7 ml-0.5" />}
        </button>

        <button
          type="button"
          onClick={() => {
            triggerHaptic('Avance +10s');
            sendRemoteAction('skip', 10);
          }}
          className="w-11 h-11 rounded-2xl glass hover:bg-white/10 active:scale-95 transition flex flex-col items-center justify-center text-white/85"
          title="Avancer de 10s"
        >
          <FastForward className="w-4 h-4" />
          <span className="text-[9px] font-mono mt-0.5">+10s</span>
        </button>
      </div>

      {/* Volume Slider & Mute */}
      <div className="px-3 py-2 rounded-xl bg-black/40 border border-white/10 flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={() => {
            triggerHaptic(playback.isMuted ? 'Son activé' : 'Son coupé');
            sendRemoteAction('mute');
          }}
          className="p-1 text-white/80 hover:text-white shrink-0"
          aria-label="Couper ou rétablir le son"
        >
          {playback.isMuted || playback.volume === 0 ? (
            <VolumeX className="w-4 h-4 text-red-400" />
          ) : (
            <Volume2 className="w-4 h-4 text-cyan-400" />
          )}
        </button>
        <input
          type="range"
          min={0}
          max={1}
          step={0.05}
          value={playback.isMuted ? 0 : playback.volume}
          onChange={handleVolume}
          aria-label="Volume TV"
          className="min-w-0 flex-1 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-cyan-400"
        />
        <span className="text-[10px] font-mono text-white/60 w-8 text-right shrink-0 tabular-nums">
          {playback.isMuted ? '0%' : `${Math.round(playback.volume * 100)}%`}
        </span>
      </div>

      {/* Channel Zapping Bar: CH-, Chaînes & Flux, CH+ */}
      <div className="grid grid-cols-3 gap-1.5">
        <button
          type="button"
          onClick={handlePrevChannel}
          className="h-11 px-1 rounded-xl glass hover:bg-white/10 border border-white/10 active:scale-95 transition flex flex-col items-center justify-center text-white"
          title="Chaîne précédente (CH -)"
        >
          <ChevronLeft className="w-4 h-4 text-cyan-400" />
          <span className="text-[9px] font-mono font-bold text-white/90">CH -</span>
        </button>

        <button
          type="button"
          onClick={() => setIsMediaSelectorOpen(true)}
          className="h-11 px-1.5 rounded-xl bg-gradient-to-r from-indigo-600/80 to-purple-600/80 hover:from-indigo-500 hover:to-purple-500 border border-indigo-400/40 active:scale-95 transition flex flex-col items-center justify-center text-white shadow-md"
          title="Ouvrir la liste de toutes les chaînes, radios et portails web"
        >
          <Layers className="w-4 h-4 text-cyan-300" />
          <span className="text-[9px] font-bold text-cyan-100 truncate max-w-full">Chaînes & Flux</span>
        </button>

        <button
          type="button"
          onClick={handleNextChannel}
          className="h-11 px-1 rounded-xl glass hover:bg-white/10 border border-white/10 active:scale-95 transition flex flex-col items-center justify-center text-white"
          title="Chaîne suivante (CH +)"
        >
          <ChevronRight className="w-4 h-4 text-cyan-400" />
          <span className="text-[9px] font-mono font-bold text-white/90">CH +</span>
        </button>
      </div>

      {/* Compact Virtual D-Pad */}
      <div className="flex justify-center py-0.5">
        <div className="w-28 h-28 sm:w-32 sm:h-32 rounded-3xl bg-[#12122b] border border-white/10 relative flex items-center justify-center shadow-inner">
          <button
            type="button"
            onClick={() => {
              triggerHaptic('+30s');
              sendRemoteAction('skip', 30);
            }}
            className="absolute top-0.5 w-10 h-8 flex items-center justify-center text-white/65 hover:text-cyan-400 active:scale-90"
            title="+30s"
            aria-label="Avancer de 30 secondes"
          >
            <ChevronUp className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('-30s');
              sendRemoteAction('skip', -30);
            }}
            className="absolute bottom-0.5 w-10 h-8 flex items-center justify-center text-white/65 hover:text-cyan-400 active:scale-90"
            title="-30s"
            aria-label="Reculer de 30 secondes"
          >
            <ChevronDown className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('-10s');
              sendRemoteAction('skip', -10);
            }}
            className="absolute left-0.5 h-10 w-8 flex items-center justify-center text-white/65 hover:text-cyan-400 active:scale-90"
            title="-10s"
            aria-label="Reculer de 10 secondes"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('+10s');
              sendRemoteAction('skip', 10);
            }}
            className="absolute right-0.5 h-10 w-8 flex items-center justify-center text-white/65 hover:text-cyan-400 active:scale-90"
            title="+10s"
            aria-label="Avancer de 10 secondes"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => {
              triggerHaptic('OK');
              sendRemoteAction('togglePlay');
            }}
            className="w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-[11px] font-black tracking-wider text-white shadow-lg active:scale-90"
          >
            OK
          </button>
        </div>
      </div>

      {/* Handoff & Screen Action Footer */}
      <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/10">
        <button
          type="button"
          onClick={handlePullToPhone}
          className="h-10 px-2.5 rounded-xl bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 shadow-md transition active:scale-95"
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">Reprendre ici</span>
        </button>

        <button
          type="button"
          onClick={() => sendRemoteAction('fullscreen')}
          className="h-10 px-2.5 rounded-xl glass hover:bg-white/10 border border-white/10 text-white/85 flex items-center justify-center gap-1.5 text-[11px] font-semibold transition active:scale-95"
        >
          <Maximize2 className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
          <span className="truncate">Plein écran TV</span>
        </button>
      </div>

      {/* Full Media & Web Sites Selector Modal */}
      <DuoMediaSelectorModal
        isOpen={isMediaSelectorOpen}
        onClose={() => setIsMediaSelectorOpen(false)}
        onSelectMedia={(selectedItem) => {
          castToTV(selectedItem, 0);
          triggerHaptic(`Lancé : ${selectedItem.title}`);
        }}
        activeMediaId={activeMedia?.id}
      />
    </div>
  );
}
