import { create } from 'zustand';

interface SleepTimerState {
  endTime: number | null;
  durationMinutes: number | null;
  remainingSeconds: number;
  fadeVolumeMultiplier: number;
  completedMessage: string | null;

  startTimer: (minutes: number) => void;
  cancelTimer: () => void;
  tick: () => { expired: boolean; multiplier: number };
  clearCompletedMessage: () => void;
}

export const useSleepTimerStore = create<SleepTimerState>((set, get) => ({
  endTime: null,
  durationMinutes: null,
  remainingSeconds: 0,
  fadeVolumeMultiplier: 1,
  completedMessage: null,

  startTimer: (minutes) => {
    const cleanMin = Math.max(1, Math.min(240, Math.round(minutes)));
    const endTime = Date.now() + cleanMin * 60 * 1000;
    set({
      endTime,
      durationMinutes: cleanMin,
      remainingSeconds: cleanMin * 60,
      fadeVolumeMultiplier: 1,
      completedMessage: null
    });
  },

  cancelTimer: () =>
    set({
      endTime: null,
      durationMinutes: null,
      remainingSeconds: 0,
      fadeVolumeMultiplier: 1
    }),

  tick: () => {
    const { endTime } = get();
    if (!endTime) {
      return { expired: false, multiplier: 1 };
    }

    const msLeft = endTime - Date.now();
    if (msLeft <= 0) {
      set({
        endTime: null,
        durationMinutes: null,
        remainingSeconds: 0,
        fadeVolumeMultiplier: 1,
        completedMessage: 'Minuterie de veille terminée : lecture arrêtée.'
      });
      return { expired: true, multiplier: 0 };
    }

    const secsLeft = Math.ceil(msLeft / 1000);
    // Progressive smooth volume fade-out across final 15 seconds
    const multiplier = secsLeft <= 15 ? Math.max(0.04, secsLeft / 15) : 1;

    set({
      remainingSeconds: secsLeft,
      fadeVolumeMultiplier: multiplier
    });

    return { expired: false, multiplier };
  },

  clearCompletedMessage: () => set({ completedMessage: null })
}));
