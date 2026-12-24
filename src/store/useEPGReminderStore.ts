/**
 * NOVASTREAM EPG Reminder Store
 * Schedules, stores, and triggers alert notifications 5 minutes before scheduled TV programs.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface EPGReminder {
  id: string;
  channelId: string;
  channelName: string;
  channelLogo?: string;
  programTitle: string;
  category?: string;
  startTime: number; // Unix timestamp ms
  endTime: number;
  leadMinutes: number; // e.g., 5 min before
  triggered: boolean;
  createdAt: number;
}

interface EPGReminderState {
  reminders: EPGReminder[];
  activeToastReminder: EPGReminder | null;
  addReminder: (reminder: Omit<EPGReminder, 'id' | 'triggered' | 'createdAt'>) => void;
  removeReminder: (id: string) => void;
  clearAllReminders: () => void;
  isReminderSet: (channelId: string, programTitle: string, startTime: number) => boolean;
  dismissToastReminder: () => void;
  checkAndTriggerReminders: (nowMs?: number) => EPGReminder[];
}

// Gentle pleasant notification sound using Web Audio API
function playChime() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(587.33, now); // D5
    osc1.frequency.exponentialRampToValueAtTime(880.0, now + 0.15); // A5

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(440.0, now + 0.08); // A4
    osc2.frequency.exponentialRampToValueAtTime(659.25, now + 0.25); // E5

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.8);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now + 0.08);
    osc1.stop(now + 0.85);
    osc2.stop(now + 0.85);
  } catch {}
}

export const useEPGReminderStore = create<EPGReminderState>()(
  persist(
    (set, get) => ({
      reminders: [],
      activeToastReminder: null,

      addReminder: (rem) => {
        // Request Web Notification permission seamlessly when user sets their first reminder
        if (typeof window !== 'undefined' && 'Notification' in window) {
          if (Notification.permission === 'default') {
            Notification.requestPermission().catch(() => {});
          }
        }

        const id = `${rem.channelId}_${rem.startTime}_${rem.programTitle.replace(/\s+/g, '_')}`;
        const newReminder: EPGReminder = {
          ...rem,
          id,
          triggered: false,
          createdAt: Date.now()
        };

        set((state) => ({
          reminders: [newReminder, ...state.reminders.filter((r) => r.id !== id)]
        }));
      },

      removeReminder: (id) => {
        set((state) => ({
          reminders: state.reminders.filter((r) => r.id !== id)
        }));
      },

      clearAllReminders: () => {
        set({ reminders: [], activeToastReminder: null });
      },

      isReminderSet: (channelId, programTitle, startTime) => {
        const list = get().reminders;
        return list.some(
          (r) =>
            r.channelId === channelId &&
            r.programTitle.toLowerCase() === programTitle.toLowerCase() &&
            Math.abs(r.startTime - startTime) < 5 * 60 * 1000 &&
            !r.triggered
        );
      },

      dismissToastReminder: () => {
        set({ activeToastReminder: null });
      },

      checkAndTriggerReminders: (nowMs = Date.now()) => {
        const { reminders } = get();
        const triggeredList: EPGReminder[] = [];
        let updated = false;

        const nextReminders = reminders.map((r) => {
          if (r.triggered) return r;

          // Trigger when within leadMinutes (e.g. 5 minutes before start) or up to 2 minutes after start
          const leadMs = (r.leadMinutes || 5) * 60 * 1000;
          const triggerThreshold = r.startTime - leadMs;

          if (nowMs >= triggerThreshold && nowMs <= r.endTime) {
            triggeredList.push(r);
            updated = true;
            return { ...r, triggered: true };
          }

          // If program already ended over 1 hour ago without triggering, mark as dismissed/triggered
          if (nowMs > r.endTime + 60 * 60 * 1000) {
            updated = true;
            return { ...r, triggered: true };
          }

          return r;
        });

        if (updated) {
          set({ reminders: nextReminders });
        }

        if (triggeredList.length > 0) {
          const first = triggeredList[0];
          set({ activeToastReminder: first });
          playChime();

          // Native Web/PWA notification
          if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
            try {
              const minutesLeft = Math.max(0, Math.round((first.startTime - nowMs) / (60 * 1000)));
              const timeNotice = minutesLeft > 0 ? `commence dans ${minutesLeft} min` : 'commence maintenant en direct';
              
              const notif = new Notification(`📺 ${first.channelName} : ${first.programTitle}`, {
                body: `Votre émission ${timeNotice} sur NOVASTREAM. Cliquez pour regarder !`,
                icon: first.channelLogo || '/icon-192.png',
                badge: '/icon-192.png',
                tag: first.id
              });

              notif.onclick = () => {
                window.focus();
                window.location.href = `/tv/${first.channelId}`;
              };
            } catch {}
          }
        }

        return triggeredList;
      }
    }),
    {
      name: 'novastream_epg_reminders',
      partialize: (state) => ({
        reminders: state.reminders.slice(0, 50) // keep last 50 reminders
      })
    }
  )
);
