import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Hls from 'hls.js';
import { Play, Pause, Volume2, VolumeX, Maximize2, X, Minimize2 } from 'lucide-react';
import { useMiniPlayerStore } from '../../store/useMiniPlayerStore';
import { useAppStore } from '../../store/useAppStore';
import { useSleepTimerStore } from '../../store/useSleepTimerStore';
import { secureUrl } from '../../services/secureStream';
import { ChannelIcon } from '../tv/ChannelIcon';
import { formatSleepCountdown } from '../common/SleepTimerControl';

export function MiniTVPlayer() {
  const navigate = useNavigate();
  const {
    miniChannel,
    isPlaying,
    isMuted,
    isMinimized,
    closeMiniTV,
    setPlaying,
    togglePlay,
    toggleMute,
    setMinimized
  } = useMiniPlayerStore();

  const { volume } = useAppStore();
  const { endTime, remainingSeconds, fadeVolumeMultiplier } = useSleepTimerStore();

  const videoRef = useRef<HTMLVideoElement>(null);
  const hlsRef = useRef<Hls | null>(null);
  const [useProxyFallback, setUseProxyFallback] = useState(false);
  const [streamError, setStreamError] = useState(false);

  // Reset fallback mode when channel changes
  useEffect(() => {
    setUseProxyFallback(false);
    setStreamError(false);
  }, [miniChannel?.id, miniChannel?.url]);

  // Attach HLS or direct stream to mini video element
  useEffect(() => {
    const video = videoRef.current;
    if (!miniChannel || !video) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const rawUrl = miniChannel.url.includes('|') ? miniChannel.url.split('|')[0].trim() : miniChannel.url;
    const targetUrl = useProxyFallback
      ? `/proxy?url=${encodeURIComponent(rawUrl)}`
      : secureUrl(rawUrl, miniChannel.headers);

    const isHls =
      rawUrl.toLowerCase().includes('.m3u8') ||
      (!rawUrl.toLowerCase().includes('.mp4') && !rawUrl.toLowerCase().includes('.webm'));

    if (isHls && Hls.isSupported()) {
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true,
        maxBufferLength: 20
      });
      hlsRef.current = hls;
      hls.loadSource(targetUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (isPlaying) {
          video.play().catch(() => {});
        }
      });
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          if (!useProxyFallback) {
            setUseProxyFallback(true);
          } else {
            setStreamError(true);
          }
        }
      });
    } else {
      video.src = targetUrl;
      if (isPlaying) {
        video.play().catch(() => {});
      }
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [miniChannel, useProxyFallback]);

  // Sync play/pause
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    if (isPlaying && video.paused) {
      video.play().catch(() => {});
    } else if (!isPlaying && !video.paused) {
      video.pause();
    }
  }, [isPlaying]);

  // Sync volume + sleep timer progressive fade-out
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const effectiveVol = Math.max(0, Math.min(1, volume * fadeVolumeMultiplier));
    video.volume = effectiveVol;
    video.muted = isMuted;
  }, [volume, fadeVolumeMultiplier, isMuted]);

  if (!miniChannel) return null;

  const handleExpand = () => {
    const id = miniChannel.id;
    closeMiniTV();
    navigate(`/tv/${id}`);
  };

  return (
    <div
      className={`fixed bottom-[74px] sm:bottom-20 md:bottom-5 right-3 sm:right-5 z-40 rounded-2xl overflow-hidden bg-[#0a0a14]/95 border border-white/15 shadow-[0_20px_50px_rgba(0,0,0,0.85)] backdrop-blur-xl transition-all duration-200 select-none ${
        isMinimized ? 'w-64 sm:w-72' : 'w-64 sm:w-80'
      }`}
    >
      {/* Top Bar */}
      <div className="px-2.5 py-2 flex items-center justify-between gap-2 border-b border-white/10 bg-black/50">
        <div
          onClick={handleExpand}
          className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer group"
          title="Agrandir en plein lecteur TV"
        >
          <ChannelIcon channel={miniChannel} size="xs" />
          <div className="min-w-0 flex-1">
            <div className="text-xs font-bold text-white truncate group-hover:text-[#E50914] transition-colors">
              {miniChannel.title}
            </div>
            <div className="flex items-center gap-1.5 text-[10px] font-mono text-zinc-400">
              <span className="w-1.5 h-1.5 rounded-full bg-[#E50914] animate-pulse shrink-0" />
              <span>{streamError ? 'Flux hors ligne' : 'MINI-LECTEUR TV'}</span>
              {endTime && remainingSeconds > 0 && (
                <span className="text-indigo-300 font-bold ml-1">
                  · {formatSleepCountdown(remainingSeconds)}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {isMinimized && (
            <button
              type="button"
              onClick={togglePlay}
              className="w-7 h-7 rounded-lg bg-[#E50914] hover:bg-[#F40612] text-white flex items-center justify-center transition"
              aria-label={isPlaying ? 'Pause' : 'Lecture'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
            </button>
          )}
          <button
            type="button"
            onClick={() => setMinimized(!isMinimized)}
            className="w-7 h-7 rounded-lg bg-white/5 hover:bg-white/15 text-white/75 hover:text-white flex items-center justify-center transition"
            title={isMinimized ? 'Afficher la vidéo' : 'Réduire en barre compacte'}
            aria-label={isMinimized ? 'Afficher la vidéo' : 'Réduire'}
          >
            {isMinimized ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={closeMiniTV}
            className="w-7 h-7 rounded-lg bg-white/5 hover:bg-red-500/25 text-white/60 hover:text-red-300 flex items-center justify-center transition"
            title="Fermer le mini-lecteur TV"
            aria-label="Fermer le mini-lecteur TV"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Video Surface */}
      <div className={isMinimized ? 'hidden' : 'relative aspect-video bg-black group'}>
        <video
          ref={videoRef}
          className="w-full h-full object-contain cursor-pointer"
          playsInline
          onClick={togglePlay}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          onError={() => {
            if (!useProxyFallback) setUseProxyFallback(true);
            else setStreamError(true);
          }}
        />

        {/* Hover / Touch Quick Controls Overlay */}
        <div className="absolute inset-x-0 bottom-0 p-2 bg-gradient-to-t from-black/90 via-black/45 to-transparent flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={togglePlay}
              className="w-8 h-8 rounded-lg bg-[#E50914] hover:bg-[#F40612] text-white flex items-center justify-center transition shadow"
              title={isPlaying ? 'Pause' : 'Lecture'}
              aria-label={isPlaying ? 'Pause' : 'Lecture'}
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
            </button>
            <button
              type="button"
              onClick={toggleMute}
              className="w-8 h-8 rounded-lg bg-black/60 hover:bg-white/15 border border-white/15 text-white/85 flex items-center justify-center transition"
              title={isMuted ? 'Activer le son' : 'Couper le son'}
              aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-red-400" /> : <Volume2 className="w-3.5 h-3.5" />}
            </button>
          </div>

          <button
            type="button"
            onClick={handleExpand}
            className="h-8 px-2.5 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-white text-[11px] font-semibold flex items-center gap-1.5 transition"
            title="Revenir au lecteur TV complet"
          >
            <Maximize2 className="w-3 h-3" />
            <span>Agrandir</span>
          </button>
        </div>
      </div>
    </div>
  );
}
