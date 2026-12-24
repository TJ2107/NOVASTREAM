/**
 * NOVASTREAM Radio Alarm Store
 * Persists scheduled wake-up alarms and automatically triggers the selected radio station
 * with progressive fade-in volume.
 */
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { MediaItem } from './useAppStore';

export interface RadioAlarm {
  id: string;
  label: string;
  hour: number; // 0-23
  minute: number; // 0-59
  stationId: string;
  stationTitle: string;
  stationUrl: string;
  stationLogo?: string;
  days: number[]; // 0=Sun, 1=Mon, ..., 6=Sat. Empty = once
  enabled: boolean;
  fadeInSeconds: number; // e.g. 20s gentle volume ramp
  lastTriggeredKey?: string; // YYYY-MM-DD-HH-MM to avoid double-triggering in same minute
  createdAt: number;
}

interface RadioAlarmState {
  alarms: RadioAlarm[];
  activeRingingAlarm: RadioAlarm | null;
  snoozedAlarm: RadioAlarm | null;
  snoozeUntil: number | null;
  addAlarm: (alarm: Omit<RadioAlarm, 'id' | 'createdAt' | 'lastTriggeredKey'>) => void;
  updateAlarm: (id: string, partial: Partial<RadioAlarm>) => void;
  toggleAlarm: (id: string) => void;
  removeAlarm: (id: string) => void;
  dismissRingingAlarm: () => void;
  snoozeRingingAlarm: (minutes?: number) => void;
  checkAndTriggerAlarms: (
    allSources: MediaItem[],
    onTriggerPlay: (station: MediaItem, fadeInSeconds: number) => void
  ) => RadioAlarm | null;
}

export const useRadioAlarmStore = create<RadioAlarmState>()(
  persist(
    (set, get) => ({
      alarms: [],
      activeRingingAlarm: null,
      snoozedAlarm: null,
      snoozeUntil: null,

      addAlarm: (alarm) => {
        if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
          Notification.requestPermission().catch(() => {});
        }
        const id = `alarm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
        set((state) => ({
          alarms: [
            {
              ...alarm,
              id,
              createdAt: Date.now()
            },
            ...state.alarms
          ]
        }));
      },

      updateAlarm: (id, partial) => {
        set((state) => ({
          alarms: state.alarms.map((a) => (a.id === id ? { ...a, ...partial } : a))
        }));
      },

      toggleAlarm: (id) => {
        set((state) => ({
          alarms: state.alarms.map((a) =>
            a.id === id ? { ...a, enabled: !a.enabled, lastTriggeredKey: undefined } : a
          )
        }));
      },

      removeAlarm: (id) => {
        set((state) => ({
          alarms: state.alarms.filter((a) => a.id !== id),
          activeRingingAlarm: state.activeRingingAlarm?.id === id ? null : state.activeRingingAlarm,
          snoozedAlarm: state.snoozedAlarm?.id === id ? null : state.snoozedAlarm
        }));
      },

      dismissRingingAlarm: () => {
        set({ activeRingingAlarm: null, snoozedAlarm: null, snoozeUntil: null });
      },

      snoozeRingingAlarm: (minutes = 5) => {
        const current = get().activeRingingAlarm;
        if (!current) return;
        set({
          activeRingingAlarm: null,
          snoozedAlarm: current,
          snoozeUntil: Date.now() + minutes * 60 * 1000
        });
      },

      checkAndTriggerAlarms: (allSources, onTriggerPlay) => {
        const now = new Date();
        const nowMs = now.getTime();
        const { alarms, snoozeUntil, snoozedAlarm, activeRingingAlarm } = get();

        const triggerStation = (alarm: RadioAlarm) => {
          const found = allSources.find((s) => s.id === alarm.stationId && s.type === 'radio');
          const station: MediaItem = found || {
            id: alarm.stationId,
            title: alarm.stationTitle,
            name: alarm.stationTitle,
            url: alarm.stationUrl,
            type: 'radio',
            logo: alarm.stationLogo,
            group: 'Réveil Radio'
          };
          set({ activeRingingAlarm: alarm, snoozedAlarm: null, snoozeUntil: null });
          onTriggerPlay(station, alarm.fadeInSeconds || 0);

          if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'granted') {
            try {
              new Notification(`Réveil Radio · ${alarm.stationTitle}`, {
                body: alarm.label || 'Bonjour ! Votre station favorite démarre maintenant.',
                icon: alarm.stationLogo || '/icon-192.png',
                tag: alarm.id
              });
            } catch {}
          }
        };

        // 1. Check snooze
        if (snoozeUntil && nowMs >= snoozeUntil) {
          const lastAlarm = snoozedAlarm || activeRingingAlarm || alarms.find((a) => a.enabled);
          if (lastAlarm) {
            triggerStation(lastAlarm);
            return lastAlarm;
          }
          set({ snoozeUntil: null, snoozedAlarm: null });
        }

        // 2. Check scheduled alarms
        const curDay = now.getDay();
        const curHour = now.getHours();
        const curMinute = now.getMinutes();
        const dateKey = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}-${curHour}-${curMinute}`;

        let matchedAlarm: RadioAlarm | null = null;
        let changed = false;

        const nextAlarms = alarms.map((alarm) => {
          if (!alarm.enabled) return alarm;
          if (alarm.hour !== curHour || alarm.minute !== curMinute) return alarm;
          if (alarm.lastTriggeredKey === dateKey) return alarm;
          if (alarm.days.length > 0 && !alarm.days.includes(curDay)) return alarm;

          matchedAlarm = alarm;
          changed = true;
          return {
            ...alarm,
            lastTriggeredKey: dateKey,
            // One-shot alarms disable themselves after ringing
            enabled: alarm.days.length === 0 ? false : true
          };
        });

        if (changed) {
          set({ alarms: nextAlarms });
        }

        if (matchedAlarm) {
          triggerStation(matchedAlarm);
        }

        return matchedAlarm;
      }
    }),
    {
      name: 'novastream_radio_alarms',
      partialize: (state) => ({
        alarms: state.alarms
      })
    }
  )
);

export function formatAlarmTime(hour: number, minute: number): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

export function formatAlarmDays(days: number[]): string {
  if (!days || days.length === 0) return 'Une fois';
  if (days.length === 7) return 'Tous les jours';
  const sorted = [...days].sort((a, b) => a - b);
  if (sorted.join(',') === '1,2,3,4,5') return 'Lun – Ven';
  if (sorted.join(',') === '0,6') return 'Week-end';
  const names = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
  return sorted.map((d) => names[d]).join(', ');
}
