import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import Hls from 'hls.js';
import { Play, Pause, Volume2, VolumeX, X, Radio, Waves, Cast, Sparkles } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAudioStore } from '../../store/useAudioStore';
import { useSleepTimerStore } from '../../store/useSleepTimerStore';
import { SleepTimerControl } from '../common/SleepTimerControl';
import { RadioVisualizerModal } from '../radio/RadioVisualizerModal';
import { SpatialAudioPlayer } from './SpatialAudioPlayer';
import { CastModal } from '../common/CastModal';
import { secureUrl } from '../../services/secureStream';
import { StationIcon } from '../radio/StationIcon';
import { useRadioMetadata } from '../../hooks/useRadioMetadata';

export function AudioPlayer() {
  const location = useLocation();
  const {
    currentTrack,
    isPlaying,
    volume,
    isMuted,
    togglePlay,
    close,
    setVolume,
    toggleMute,
    resume,
    pause,
    setCurrentTime,
    setDuration,
    requestedSeekTime,
    clearSeek,
    isSpatialEnabled,
    bassGain,
    trebleGain,
    stereoWidth,
    activePresetId
  } = useAudioStore();
  const fadeVolumeMultiplier = useSleepTimerStore((s) => s.fadeVolumeMultiplier);

  const audioRef = useRef<HTMLAudioElement>(null);
  const hlsRef = useRef<Hls | null>(null);

  // Web Audio API Nodes refs
  const audioCtxRef = useRef<AudioContext | null>(null);
  const sourceNodeRef = useRef<MediaElementAudioSourceNode | null>(null);
  const bassFilterRef = useRef<BiquadFilterNode | null>(null);
  const trebleFilterRef = useRef<BiquadFilterNode | null>(null);
  const pannerNodeRef = useRef<StereoPannerNode | null>(null);
  const compressorRef = useRef<DynamicsCompressorNode | null>(null);
  const gainNodeRef = useRef<GainNode | null>(null);
  type PlaybackStage = 'proxy-cors' | 'direct-cors' | 'direct-nocors';

  const [loadError, setLoadError] = useState(false);
  const [isVisualizerOpen, setIsVisualizerOpen] = useState(false);
  const [isSpatialSheetOpen, setIsSpatialSheetOpen] = useState(false);
  const [isCastModalOpen, setIsCastModalOpen] = useState(false);
  const [stage, setStage] = useState<PlaybackStage>('proxy-cors');
  const [candidateIndex, setCandidateIndex] = useState(0);
  const [artworkFailedUrl, setArtworkFailedUrl] = useState<string | null>(null);

  const liveMeta = useRadioMetadata(
    currentTrack?.type === 'radio' ? currentTrack.url : null,
    isPlaying && currentTrack?.type === 'radio'
  );
  const liveArtworkUrl =
    liveMeta?.artworkUrl && liveMeta.artworkUrl !== artworkFailedUrl
      ? liveMeta.artworkUrl
      : null;

  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  // Candidate URLs list
  const candidates = useMemo(() => {
    if (!currentTrack?.url) return [];
    const list = [currentTrack.url];
    if (Array.isArray(currentTrack.alternativeUrls)) {
      currentTrack.alternativeUrls.forEach((u) => {
        if (u && !list.includes(u)) list.push(u);
      });
    }
    return list;
  }, [currentTrack]);

  const rawUrl = candidates[candidateIndex] || currentTrack?.url;

  const isLocalFile = useMemo(() => {
    return !!rawUrl && (rawUrl.startsWith('blob:') || rawUrl.startsWith('data:'));
  }, [rawUrl]);

  const hasCustomPipeHeaders = useMemo(() => {
    return !!rawUrl && rawUrl.includes('|');
  }, [rawUrl]);

  const useProxy = !isLocalFile && stage === 'proxy-cors';
  const bypassWebAudio = !isLocalFile && stage === 'direct-nocors';
  const corsMode: 'anonymous' | undefined =
    isLocalFile || bypassWebAudio ? undefined : 'anonymous';

  // Resolve active URL according to current playback stage
  const resolvedUrl = useMemo(() => {
    if (!rawUrl) return '';
    if (isLocalFile) return rawUrl;
    if (useProxy) return `/proxy?url=${encodeURIComponent(rawUrl)}`;
    const cleanRaw = hasCustomPipeHeaders ? rawUrl.split('|')[0].trim() : rawUrl;
    return secureUrl(cleanRaw);
  }, [rawUrl, useProxy, isLocalFile, hasCustomPipeHeaders]);

  const attemptKey = currentTrack
    ? `${currentTrack.id}|${candidateIndex}|${stage}|${resolvedUrl}`
    : '';
  const activeAttemptRef = useRef<string | null>(null);

  // Reset stage & candidate index when track ID changes
  useEffect(() => {
    activeAttemptRef.current = null;
    setCandidateIndex(0);
    setStage('proxy-cors');
    setLoadError(false);
  }, [currentTrack?.id]);

  // Initialize Web Audio API chain (stable)
  const initWebAudio = useCallback(() => {
    if (!audioRef.current) return;
    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;

      const ctx = audioCtxRef.current || new AudioCtx();
      audioCtxRef.current = ctx;

      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }

      if (!sourceNodeRef.current) {
        // Media Element Source
        const source = ctx.createMediaElementSource(audioRef.current);
        sourceNodeRef.current = source;

        // Bass Filter (Low Shelf 100 Hz)
        const bass = ctx.createBiquadFilter();
        bass.type = 'lowshelf';
        bass.frequency.value = 100;
        bassFilterRef.current = bass;

        // Treble Filter (High Shelf 8000 Hz)
        const treble = ctx.createBiquadFilter();
        treble.type = 'highshelf';
        treble.frequency.value = 8000;
        trebleFilterRef.current = treble;

        // Stereo Panner (Width)
        const panner = ctx.createStereoPanner ? ctx.createStereoPanner() : null;
        pannerNodeRef.current = panner;

        // Dynamics Compressor
        const compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -24;
        compressor.knee.value = 12;
        compressor.ratio.value = 4;
        compressor.attack.value = 0.003;
        compressor.release.value = 0.25;
        compressorRef.current = compressor;

        // Master Gain Node (Controlled by Volume slider)
        const gain = ctx.createGain();
        gainNodeRef.current = gain;

        // Audio Chain Routing: source -> bass -> treble -> (panner) -> compressor -> gain -> destination
        if (panner) {
          source.connect(bass);
          bass.connect(treble);
          treble.connect(panner);
          panner.connect(compressor);
          compressor.connect(gain);
          gain.connect(ctx.destination);
        } else {
          source.connect(bass);
          bass.connect(treble);
          treble.connect(compressor);
          compressor.connect(gain);
          gain.connect(ctx.destination);
        }
      }
    } catch (e) {
      console.warn('[Web Audio] Initialization warning, direct fallback active:', e);
    }
  }, []);

  // Reset MediaElementAudioSourceNode whenever we switch between WebAudio and direct non-CORS <audio>
  useEffect(() => {
    return () => {
      if (sourceNodeRef.current) {
        try {
          sourceNodeRef.current.disconnect();
        } catch {}
        sourceNodeRef.current = null;
      }
    };
  }, [bypassWebAudio]);

  // Resume Web Audio Context on user gestures
  const resumeAudioContext = useCallback(() => {
    if (audioCtxRef.current && audioCtxRef.current.state === 'suspended') {
      audioCtxRef.current.resume().catch(() => {});
    }
  }, []);

  // Update volume & mute in real-time across both Web Audio GainNode & HTMLAudioElement
  useEffect(() => {
    const effectiveVol = isMuted ? 0 : Math.max(0, Math.min(1, volume * fadeVolumeMultiplier));
    if (!bypassWebAudio && gainNodeRef.current && audioCtxRef.current) {
      try {
        gainNodeRef.current.gain.setValueAtTime(effectiveVol, audioCtxRef.current.currentTime);
      } catch {
        gainNodeRef.current.gain.value = effectiveVol;
      }
    }
    if (audioRef.current) {
      audioRef.current.volume = effectiveVol;
      audioRef.current.muted = isMuted;
    }
  }, [volume, fadeVolumeMultiplier, isMuted, bypassWebAudio]);

  // Update Bass EQ in real-time
  useEffect(() => {
    if (bassFilterRef.current && audioCtxRef.current) {
      const val = isSpatialEnabled ? bassGain : 0;
      try {
        bassFilterRef.current.gain.setValueAtTime(val, audioCtxRef.current.currentTime);
      } catch {
        bassFilterRef.current.gain.value = val;
      }
    }
  }, [bassGain, isSpatialEnabled]);

  // Update Treble EQ in real-time
  useEffect(() => {
    if (trebleFilterRef.current && audioCtxRef.current) {
      const val = isSpatialEnabled ? trebleGain : 0;
      try {
        trebleFilterRef.current.gain.setValueAtTime(val, audioCtxRef.current.currentTime);
      } catch {
        trebleFilterRef.current.gain.value = val;
      }
    }
  }, [trebleGain, isSpatialEnabled]);

  // Update Stereo Width / Panner in real-time
  useEffect(() => {
    if (pannerNodeRef.current && audioCtxRef.current) {
      const panVal = isSpatialEnabled ? (stereoWidth - 0.5) * 0.8 : 0;
      try {
        pannerNodeRef.current.pan.setValueAtTime(panVal, audioCtxRef.current.currentTime);
      } catch {
        pannerNodeRef.current.pan.value = panVal;
      }
    }
  }, [stereoWidth, isSpatialEnabled]);

  // Update Dynamics Compressor when preset changes
  useEffect(() => {
    if (compressorRef.current && audioCtxRef.current) {
      const val = isSpatialEnabled ? -24 : 0;
      try {
        compressorRef.current.threshold.setValueAtTime(val, audioCtxRef.current.currentTime);
      } catch {
        compressorRef.current.threshold.value = val;
      }
    }
  }, [activePresetId, isSpatialEnabled]);

  // Handle stream error recovery:
  // Stage 0: proxy-cors -> Stage 1: direct-cors -> Stage 2: direct-nocors (no WebAudio taint) -> next alternativeUrl
  const handleAudioError = useCallback(
    (failedAttemptKey?: string) => {
      // Ignore stale error events from an earlier attempt or HLS-managed m3u8 tag
      if (failedAttemptKey && failedAttemptKey !== activeAttemptRef.current) {
        return;
      }
      if (resolvedUrl?.includes('.m3u8') && hlsRef.current && !failedAttemptKey) {
        return;
      }

      activeAttemptRef.current = null;

      if (!isLocalFile) {
        if (stage === 'proxy-cors') {
          setStage('direct-cors');
          return;
        }
        if (stage === 'direct-cors') {
          setStage('direct-nocors');
          return;
        }
      }

      if (candidateIndex + 1 < candidates.length) {
        setCandidateIndex((prev) => prev + 1);
        setStage('proxy-cors');
        return;
      }

      console.warn('[AudioPlayer] All stream fallback attempts failed for:', currentTrack?.title);
      setLoadError(true);
    },
    [isLocalFile, stage, candidateIndex, candidates.length, resolvedUrl, currentTrack?.title]
  );

  // Load and attach media source when attemptKey changes
  useEffect(() => {
    if (!currentTrack || !audioRef.current || !resolvedUrl || !attemptKey) return;

    if (activeAttemptRef.current === attemptKey) {
      return;
    }

    const thisAttempt = attemptKey;
    activeAttemptRef.current = thisAttempt;
    setLoadError(false);

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const audio = audioRef.current;
    audio.volume = isMuted ? 0 : volume;
    audio.muted = isMuted;

    // Attach Web Audio API nodes only when stream is CORS-safe (proxy or CORS-enabled direct)
    if (!bypassWebAudio) {
      initWebAudio();
    }

    if (resolvedUrl.includes('.m3u8') && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true, lowLatencyMode: true });
      hlsRef.current = hls;
      hls.loadSource(resolvedUrl);
      hls.attachMedia(audio);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        if (!bypassWebAudio) resumeAudioContext();
        if (isPlayingRef.current) {
          audio.play().catch(() => {});
        }
      });
      hls.on(Hls.Events.ERROR, (_, data) => {
        if (data.fatal) {
          handleAudioError(thisAttempt);
        }
      });
    } else {
      audio.src = resolvedUrl;
      audio.load();
      if (!bypassWebAudio) resumeAudioContext();
      if (isPlayingRef.current) {
        audio.play().catch(() => {});
      }
    }

    return () => {
      // Cleanup handled on next attempt or track switch
    };
  }, [attemptKey, currentTrack, resolvedUrl, bypassWebAudio, initWebAudio, resumeAudioContext, handleAudioError, volume, isMuted]);

  // Play / Pause synchronization
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;
    if (isPlaying) {
      resumeAudioContext();
      audio.play().catch(() => {});
    } else {
      audio.pause();
    }
  }, [isPlaying, resumeAudioContext]);

  // Seek synchronization
  useEffect(() => {
    if (requestedSeekTime !== null && audioRef.current) {
      audioRef.current.currentTime = requestedSeekTime;
      clearSeek();
    }
  }, [requestedSeekTime, clearSeek]);

  // Hide the floating bottom mini-player when user is on the /radio page
  // because the large Spatial Audio deck already displays all controls!
  const isRadioPage = location.pathname === '/radio';

  if (!currentTrack) return null;

  return (
    <>
      <AnimatePresence>
        {!isRadioPage && (
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 80, opacity: 0 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed bottom-[72px] sm:bottom-20 md:bottom-6 right-2 left-2 md:left-auto md:right-6 md:w-96 z-40 glass-strong rounded-2xl p-2.5 sm:p-3 shadow-2xl border border-white/15 bg-black/90 backdrop-blur-2xl select-none"
          >
            <div className="flex items-center gap-2.5 sm:gap-3">
              {/* Logo or Station Icon with Equalizer effect */}
              <button
                type="button"
                onClick={() => setIsVisualizerOpen(true)}
                className="relative flex-shrink-0 cursor-pointer group hover:scale-105 transition-transform rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
                title="Ouvrir le visualiseur d'ondes"
                aria-label="Ouvrir le visualiseur d'ondes"
              >
                {liveArtworkUrl ? (
                  <div className="w-11 h-11 rounded-xl overflow-hidden border border-white/15 bg-black">
                    <img
                      src={liveArtworkUrl}
                      alt={liveMeta?.rawTitle || currentTrack.title}
                      referrerPolicy="no-referrer"
                      onError={() => setArtworkFailedUrl(liveArtworkUrl)}
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <StationIcon
                    station={currentTrack}
                    size="md"
                    isPlaying={isPlaying && !loadError}
                  />
                )}
              </button>

              {/* Station Title & Status: opens the responsive Studio Player Sheet */}
              <div
                onClick={() => setIsSpatialSheetOpen(true)}
                className="flex-1 min-w-0 cursor-pointer py-0.5 group"
                title="Agrandir la feuille du lecteur Studio 3D"
              >
                <div className="font-extrabold text-xs sm:text-sm truncate text-white group-hover:text-red-300 transition-colors">
                  {currentTrack.title}
                </div>
                <div className="flex items-center gap-1.5 text-[10px] text-[#E50914] font-mono font-semibold">
                  {!liveMeta?.rawTitle && (
                    <span className="w-1.5 h-1.5 rounded-full bg-[#E50914] animate-ping shrink-0" />
                  )}
                  <span className={`truncate ${liveMeta?.rawTitle ? 'text-zinc-300 font-sans font-medium text-[11px]' : ''}`}>
                    {loadError
                      ? 'Flux indisponible'
                      : isPlaying && liveMeta?.rawTitle
                        ? liveMeta.rawTitle
                        : isSpatialEnabled
                          ? 'SON SPATIAL 3D'
                          : 'RADIO EN DIRECT'}
                  </span>
                </div>
              </div>

              {/* Volume Slider directly in mini player for desktop */}
              <div className="hidden lg:flex items-center gap-1.5">
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => setVolume(parseFloat(e.target.value))}
                  className="w-16 accent-red-500 h-1 bg-white/20 rounded cursor-pointer"
                  title={`Volume: ${Math.round((isMuted ? 0 : volume) * 100)}%`}
                />
              </div>

              {/* Responsive Touch Controls */}
              <div className="flex items-center gap-1 shrink-0">
                {/* 3D Studio Spatial Audio Sheet Trigger */}
                <button
                  type="button"
                  onClick={() => setIsSpatialSheetOpen(true)}
                  className="text-purple-300 hover:text-white rounded-xl hover:bg-white/10 transition min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer active:scale-95 touch-manipulation"
                  title="Ouvrir la feuille du lecteur Studio 3D"
                  aria-label="Ouvrir la console audio 3D"
                >
                  <Sparkles className="w-4 h-4 text-purple-400" />
                </button>

                {/* Waves Visualizer Modal Trigger */}
                <button
                  type="button"
                  onClick={() => setIsVisualizerOpen(true)}
                  className="hidden sm:flex text-white/70 hover:text-white rounded-xl hover:bg-white/10 transition min-w-[44px] min-h-[44px] items-center justify-center cursor-pointer active:scale-95 touch-manipulation"
                  title="Ouvrir le visualiseur d'ondes"
                  aria-label="Ouvrir le visualiseur d'ondes"
                >
                  <Waves className="w-4 h-4 text-[#E50914]" />
                </button>

                {/* Cast Modal Trigger */}
                <button
                  type="button"
                  onClick={() => setIsCastModalOpen(true)}
                  className="hidden md:flex text-white/70 hover:text-white rounded-xl hover:bg-white/10 transition min-w-[44px] min-h-[44px] items-center justify-center cursor-pointer active:scale-95 touch-manipulation"
                  title="Diffuser la radio sur TV / Enceinte Wi-Fi / Cast"
                  aria-label="Diffuser sur TV ou enceinte"
                >
                  <Cast className="w-4 h-4 text-[#E50914]" />
                </button>

                <div className="hidden sm:flex items-center">
                  <SleepTimerControl compact />
                </div>

                {/* Play / Pause Primary Button */}
                <button
                  type="button"
                  onClick={togglePlay}
                  className="rounded-xl bg-[#E50914] hover:bg-[#F40612] text-white transition shadow-md tv-focusable active:scale-95 min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer touch-manipulation"
                  title={isPlaying ? 'Pause' : 'Lecture'}
                  aria-label={isPlaying ? 'Pause' : 'Lecture'}
                >
                  {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 ml-0.5 fill-current" />}
                </button>

                {/* Mute Button */}
                <button
                  type="button"
                  onClick={toggleMute}
                  className="text-white/70 hover:text-white rounded-xl hover:bg-white/10 transition tv-focusable min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer active:scale-95 touch-manipulation"
                  title={isMuted ? 'Activer le son' : 'Couper le son'}
                  aria-label={isMuted ? 'Activer le son' : 'Couper le son'}
                >
                  {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4" />}
                </button>

                {/* Close Mini Bar */}
                <button
                  type="button"
                  onClick={close}
                  className="text-white/50 hover:text-white rounded-xl hover:bg-white/10 transition tv-focusable min-w-[44px] min-h-[44px] flex items-center justify-center cursor-pointer active:scale-95 touch-manipulation"
                  title="Fermer le lecteur radio"
                  aria-label="Fermer le lecteur radio"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Global authoritative audio tag (remounts clean element if switching to non-CORS direct playback) */}
      <audio
        key={bypassWebAudio ? 'direct-raw' : 'webaudio-eq'}
        ref={audioRef}
        crossOrigin={corsMode}
        preload="auto"
        onPlaying={() => {
          setLoadError(false);
        }}
        onPlay={() => {
          resume();
          if (!bypassWebAudio) resumeAudioContext();
        }}
        onPause={() => {
          // Ignore automatic pause emitted while swapping/reloading fallback source
          if (audioRef.current && audioRef.current.networkState === HTMLMediaElement.NETWORK_EMPTY) {
            return;
          }
          pause();
        }}
        onTimeUpdate={() => {
          if (audioRef.current) {
            setCurrentTime(audioRef.current.currentTime);
          }
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) {
            setDuration(audioRef.current.duration || 0);
          }
        }}
        onEnded={() => pause()}
        onError={() => {
          const audio = audioRef.current;
          // Ignore false positive error events while HLS is handling stream or if audio element has no active source
          if (resolvedUrl?.includes('.m3u8') && hlsRef.current) {
            return;
          }
          if (!audio || (!audio.src && !audio.currentSrc)) {
            return;
          }
          handleAudioError(attemptKey);
        }}
      />

      {/* Responsive Studio Audio Player Bottom Sheet */}
      <SpatialAudioPlayer
        isOpen={isSpatialSheetOpen}
        onClose={() => setIsSpatialSheetOpen(false)}
      />

      {/* Fullscreen Radio Visualizer Modal */}
      <RadioVisualizerModal
        isOpen={isVisualizerOpen}
        onClose={() => setIsVisualizerOpen(false)}
      />

      {currentTrack && (
        <CastModal
          isOpen={isCastModalOpen}
          onClose={() => setIsCastModalOpen(false)}
          media={{
            url: currentTrack.url,
            title: currentTrack.title || 'Radio NOVASTREAM',
            poster: currentTrack.logo,
            isLive: true
          }}
        />
      )}
    </>
  );
}
