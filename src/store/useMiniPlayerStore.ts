import { create } from 'zustand';
import type { MediaItem } from './useAppStore';
import { useAudioStore } from './useAudioStore';

interface MiniPlayerState {
  miniChannel: MediaItem | null;
  isPlaying: boolean;
  isMuted: boolean;
  isMinimized: boolean;
  openMiniTV: (channel: MediaItem) => void;
  closeMiniTV: () => void;
  setPlaying: (playing: boolean) => void;
  togglePlay: () => void;
  toggleMute: () => void;
  setMinimized: (minimized: boolean) => void;
}

export const useMiniPlayerStore = create<MiniPlayerState>((set) => ({
  miniChannel: null,
  isPlaying: false,
  isMuted: false,
  isMinimized: false,

  openMiniTV: (channel) => {
    // Pause radio audio player so audio streams don't overlap
    try {
      const audio = useAudioStore.getState();
      if (audio.isPlaying) {
        audio.pause();
      }
    } catch {}
    set({
      miniChannel: channel,
      isPlaying: true,
      isMinimized: false
    });
  },

  closeMiniTV: () =>
    set({
      miniChannel: null,
      isPlaying: false,
      isMinimized: false
    }),

  setPlaying: (playing) => set({ isPlaying: playing }),
  togglePlay: () => set((s) => ({ isPlaying: !s.isPlaying })),
  toggleMute: () => set((s) => ({ isMuted: !s.isMuted })),
  setMinimized: (minimized) => set({ isMinimized: minimized })
}));
