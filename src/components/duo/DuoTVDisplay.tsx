import React, { useRef, useEffect, useState } from 'react';
import {
  Tv,
  Wifi,
  Smartphone,
  Maximize2,
  Minimize2
} from 'lucide-react';
import { useDuoStore } from '../../store/useDuoStore';
import { useAppStore, type MediaItem } from '../../store/useAppStore';
import { VideoPlayer } from '../player/VideoPlayer';

interface Props {
  fullScreenPage?: boolean;
}

export function DuoTVDisplay({ fullScreenPage = false }: Props) {
  const {
    activeMedia,
    playback,
    isPaired,
    pairingCode,
    phoneDeviceName,
    tvDeviceName,
    lastAction,
    updateTVPlayback
  } = useDuoStore();

  const { sources } = useAppStore();
  const [hudMessage, setHudMessage] = useState<string | null>(null);
  const [isTvFullscreen, setIsTvFullscreen] = useState(false);
  const tvContainerRef = useRef<HTMLDivElement>(null);

  const defaultLive = sources.find((s) => s.type === 'live');
  const effectiveMedia: MediaItem = activeMedia || defaultLive || {
    id: 'demo-bbb',
    name: 'Flux Démo HLS',
    title: 'Flux TV Démo (HD)',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    type: 'live',
    group: 'TV en direct',
    category: 'general',
    description: 'Continuité multi-écrans Duo active.'
  };

  const initialMediaPositionRef = useRef(playback.currentTime || 0);
  useEffect(() => {
    initialMediaPositionRef.current = playback.currentTime || 0;
  }, [effectiveMedia.url]);

  const toggleTvFullscreen = () => {
    if (!tvContainerRef.current) return;
    if (!document.fullscreenElement) {
      tvContainerRef.current.requestFullscreen().then(() => setIsTvFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsTvFullscreen(false)).catch(() => {});
    }
  };

  useEffect(() => {
    if (!lastAction) return;

    const videoEl = tvContainerRef.current?.querySelector('video');
    if (videoEl) {
      if (lastAction.type === 'play' && videoEl.paused) {
        videoEl.play().catch(() => {});
      } else if (lastAction.type === 'pause' && !videoEl.paused) {
        videoEl.pause();
      } else if (lastAction.type === 'togglePlay') {
        if (videoEl.paused) videoEl.play().catch(() => {});
        else videoEl.pause();
      } else if (lastAction.type === 'skip' && typeof lastAction.payload === 'number') {
        videoEl.currentTime = Math.max(0, videoEl.currentTime + lastAction.payload);
      } else if (lastAction.type === 'seek' && typeof lastAction.payload === 'number') {
        videoEl.currentTime = lastAction.payload;
      } else if (lastAction.type === 'volume' && typeof lastAction.payload === 'number') {
        videoEl.volume = Math.max(0, Math.min(1, lastAction.payload));
        videoEl.muted = false;
      } else if (lastAction.type === 'mute') {
        videoEl.muted = !videoEl.muted;
      }
    }

    let msg = '';
    switch (lastAction.type) {
      case 'play':
        msg = 'Lecture lancée par le téléphone';
        break;
      case 'pause':
        msg = 'Pause demandée par le téléphone';
        break;
      case 'togglePlay':
        msg = playback.isPlaying ? 'Lecture' : 'Pause';
        break;
      case 'skip':
        msg = lastAction.payload > 0 ? `+${lastAction.payload}s` : `${lastAction.payload}s`;
        break;
      case 'seek': {
        const mins = Math.floor(lastAction.payload / 60);
        const secs = Math.floor(lastAction.payload % 60);
        msg = `Position ${mins}:${secs.toString().padStart(2, '0')}`;
        break;
      }
      case 'volume':
        msg = `Volume : ${Math.round(lastAction.payload * 100)}%`;
        break;
      case 'mute':
        msg = playback.isMuted ? 'Son coupé par le téléphone' : 'Son réactivé';
        break;
      case 'fullscreen':
        toggleTvFullscreen();
        msg = 'Bascule plein écran TV';
        break;
      case 'cast':
        msg = `Nouveau flux depuis ${phoneDeviceName}`;
        break;
      default:
        break;
    }

    if (msg) {
      setHudMessage(msg);
      const timer = setTimeout(() => setHudMessage(null), 2200);
      return () => clearTimeout(timer);
    }
  }, [lastAction]);

  const formatTime = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  return (
    <div
      ref={tvContainerRef}
      className={`relative w-full rounded-2xl sm:rounded-3xl overflow-hidden glass-strong border border-indigo-500/30 sm:border-2 shadow-2xl flex flex-col bg-black ${
        fullScreenPage ? 'min-h-[240px] sm:min-h-[420px] lg:min-h-[540px]' : ''
      }`}
    >
      {/* TV Bezel / Header Bar */}
      <div className="absolute top-0 left-0 right-0 z-30 p-2 sm:p-3 bg-gradient-to-b from-black/90 via-black/45 to-transparent flex items-center justify-between gap-2 pointer-events-none">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 pointer-events-auto">
          <div className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-indigo-950/90 border border-indigo-400/40 flex items-center gap-1 shadow-md max-w-[130px] sm:max-w-none">
            <Tv className="w-3 h-3 text-indigo-400 shrink-0" />
            <span className="text-[9px] sm:text-[11px] font-black tracking-wider text-indigo-200 font-mono truncate">
              {tvDeviceName.toUpperCase()}
            </span>
          </div>

          {isPaired ? (
            <div className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-emerald-950/85 border border-emerald-500/40 flex items-center gap-1 text-[9px] sm:text-[10px] font-mono text-emerald-300 max-w-[120px] sm:max-w-none">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
              <span className="hidden md:inline shrink-0">Piloté par :</span>
              <span className="truncate">{phoneDeviceName}</span>
            </div>
          ) : (
            <div className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-amber-950/85 border border-amber-500/40 flex items-center gap-1 text-[9px] sm:text-[10px] font-mono text-amber-300 shrink-0">
              <span>Code : {pairingCode}</span>
            </div>
          )}
        </div>

        <button
          type="button"
          onClick={toggleTvFullscreen}
          className="pointer-events-auto p-1.5 sm:p-2 rounded-lg sm:rounded-xl glass hover:bg-white/10 text-white/80 hover:text-white transition shrink-0"
          title="Plein écran TV"
          aria-label="Plein écran TV"
        >
          {isTvFullscreen ? <Minimize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> : <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4" />}
        </button>
      </div>

      {/* Main TV 16:9 Video Canvas */}
      <div
        className={`relative w-full bg-black flex items-center justify-center ${
          fullScreenPage ? 'flex-1 aspect-video' : 'aspect-video'
        }`}
      >
        <VideoPlayer
          src={effectiveMedia.url}
          title={effectiveMedia.title}
          poster={effectiveMedia.poster || effectiveMedia.logo}
          initialTime={initialMediaPositionRef.current}
          isPlaying={playback.isPlaying}
          autoPlay={playback.isPlaying}
          onProgress={(time) => {
            updateTVPlayback({ currentTime: time });
          }}
        />

        {/* Real-time Phone HUD Overlay */}
        {hudMessage && (
          <div className="absolute top-12 sm:top-14 left-1/2 -translate-x-1/2 z-40 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-xl bg-indigo-950/90 border border-indigo-400/50 text-white font-semibold text-[11px] sm:text-xs shadow-2xl backdrop-blur-md flex items-center gap-2 max-w-[85%] truncate animate-fade-in">
            <Smartphone className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
            <span className="truncate">{hudMessage}</span>
          </div>
        )}

        {/* Pairing overlay when not paired */}
        {!isPaired && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-md flex flex-col items-center justify-center p-4 sm:p-6 text-center z-20 space-y-3 sm:space-y-4">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-indigo-600/20 border border-indigo-400/40 flex items-center justify-center text-indigo-400">
              <Tv className="w-6 h-6 sm:w-7 sm:h-7" />
            </div>

            <div className="space-y-1 max-w-md">
              <h3 className="text-base sm:text-xl font-black text-white">Écran Téléviseur prêt pour Duo</h3>
              <p className="text-[11px] sm:text-xs text-white/65">
                Démarrez un flux sur votre téléphone et transférez-le ici avec ce code de synchronisation :
              </p>
            </div>

            <div className="px-4 py-2 sm:px-6 sm:py-2.5 rounded-2xl bg-black/60 border-2 border-indigo-400 text-xl sm:text-3xl font-black text-cyan-300 font-mono tracking-widest shadow-xl">
              {pairingCode}
            </div>

            <p className="text-[10px] sm:text-[11px] text-white/45 max-w-xs">
              Ouvrez le mode Téléphone sur un autre appareil ou utilisez le simulateur Duo.
            </p>
          </div>
        )}
      </div>

      {/* TV Bottom Status Banner */}
      <div className="p-2.5 sm:p-3 bg-[#08081a] border-t border-indigo-500/20 flex items-center justify-between gap-2 text-xs z-20">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <span className="w-2 h-2 rounded-full bg-cyan-400 shrink-0" />
          <span className="font-bold text-white truncate text-xs sm:text-sm">{effectiveMedia.title}</span>
          <span className="text-[10px] text-white/45 font-mono hidden sm:inline shrink-0 tabular-nums">
            ({formatTime(playback.currentTime)} / {formatTime(playback.duration)})
          </span>
        </div>

        <div className="flex items-center gap-2 text-white/65 text-[10px] sm:text-[11px] font-mono shrink-0">
          <span className="flex items-center gap-1 text-emerald-300">
            <Wifi className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
            <span className="hidden xs:inline sm:inline">Synchronisé</span>
          </span>
          <span className="hidden md:inline">• {playback.quality}</span>
        </div>
      </div>
    </div>
  );
}
