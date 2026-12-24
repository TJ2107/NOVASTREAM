import React, { useState, useMemo } from 'react';
import {
  AlarmClock,
  Plus,
  Trash2,
  X,
  Radio,
  Volume2,
  Square,
  Bell,
  Clock
} from 'lucide-react';
import { useAppStore, type MediaItem } from '../../store/useAppStore';
import { useAudioStore } from '../../store/useAudioStore';
import {
  useRadioAlarmStore,
  formatAlarmTime,
  formatAlarmDays
} from '../../store/useRadioAlarmStore';
import { StationIcon } from './StationIcon';

interface RadioAlarmModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultStationId?: string;
}

const DAY_LABELS = [
  { day: 1, short: 'L' },
  { day: 2, short: 'M' },
  { day: 3, short: 'M' },
  { day: 4, short: 'J' },
  { day: 5, short: 'V' },
  { day: 6, short: 'S' },
  { day: 0, short: 'D' }
];

export function RadioAlarmModal({ isOpen, onClose, defaultStationId }: RadioAlarmModalProps) {
  const sources = useAppStore((s) => s.sources);
  const favorites = useAppStore((s) => s.favorites);
  const { alarms, addAlarm, toggleAlarm, removeAlarm } = useRadioAlarmStore();

  const radioStations = useMemo(() => {
    const list = sources.filter((s) => s.type === 'radio');
    return [...list].sort((a, b) => {
      const favA = favorites.includes(a.id) ? 1 : 0;
      const favB = favorites.includes(b.id) ? 1 : 0;
      if (favA !== favB) return favB - favA;
      // Prioritize Top Congo FM & Africa Radio for morning wake-up
      const prioA = /top congo|africa radio|rfi/i.test(a.title) ? 1 : 0;
      const prioB = /top congo|africa radio|rfi/i.test(b.title) ? 1 : 0;
      return prioB - prioA;
    });
  }, [sources, favorites]);

  const initialStation =
    radioStations.find((s) => s.id === defaultStationId)?.id ||
    radioStations.find((s) => /top congo/i.test(s.title))?.id ||
    radioStations[0]?.id ||
    '';

  const [timeValue, setTimeValue] = useState('06:30');
  const [label, setLabel] = useState('Réveil Matinal');
  const [selectedStationId, setSelectedStationId] = useState(initialStation);
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [fadeInSeconds, setFadeInSeconds] = useState(20);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!isOpen) return null;

  const toggleDay = (d: number) => {
    setSelectedDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  };

  const handleCreateAlarm = (e: React.FormEvent) => {
    e.preventDefault();
    const station = radioStations.find((s) => s.id === selectedStationId);
    if (!station) return;

    const [hStr, mStr] = timeValue.split(':');
    const hour = Math.max(0, Math.min(23, parseInt(hStr || '6', 10)));
    const minute = Math.max(0, Math.min(59, parseInt(mStr || '30', 10)));

    addAlarm({
      label: label.trim() || `Réveil ${station.name || station.title}`,
      hour,
      minute,
      stationId: station.id,
      stationTitle: station.name || station.title,
      stationUrl: station.url,
      stationLogo: station.logo,
      days: selectedDays,
      enabled: true,
      fadeInSeconds
    });

    setFeedback(`Réveil programmé à ${formatAlarmTime(hour, minute)} sur ${station.name || station.title}.`);
    setTimeout(() => setFeedback(null), 3500);
  };

  const handleTestAlarm = (station: MediaItem | undefined) => {
    if (!station) return;
    useAudioStore.getState().playTrack(station);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg rounded-3xl bg-[#09090d] border border-white/10 p-5 sm:p-6 shadow-2xl text-white space-y-5 max-h-[90vh] overflow-y-auto no-scrollbar"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-[#E50914]/15 border border-[#E50914]/30 flex items-center justify-center text-[#E50914] shrink-0">
              <AlarmClock className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base sm:text-lg font-bold tracking-tight text-white">
                Réveil Radio programmé
              </h3>
              <p className="text-xs text-zinc-400">
                Démarrez automatiquement votre station favorite le matin.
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

        {/* New Alarm Form */}
        <form onSubmit={handleCreateAlarm} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-zinc-300">Heure du réveil</span>
              <input
                type="time"
                value={timeValue}
                onChange={(e) => setTimeValue(e.target.value)}
                required
                className="w-full h-11 px-3.5 rounded-xl bg-white/[0.05] border border-white/[0.1] text-white text-base font-mono tabular-nums focus:border-[#E50914] outline-none"
              />
            </label>

            <label className="space-y-1.5 block">
              <span className="text-xs font-medium text-zinc-300">Nom de l'alarme</span>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Ex. Infos du matin"
                maxLength={40}
                className="w-full h-11 px-3.5 rounded-xl bg-white/[0.05] border border-white/[0.1] text-white text-sm placeholder-zinc-500 focus:border-[#E50914] outline-none"
              />
            </label>
          </div>

          <label className="space-y-1.5 block">
            <span className="text-xs font-medium text-zinc-300">Station radio favorite</span>
            <select
              value={selectedStationId}
              onChange={(e) => setSelectedStationId(e.target.value)}
              className="w-full h-11 px-3.5 rounded-xl bg-[#111118] border border-white/[0.1] text-white text-sm focus:border-[#E50914] outline-none"
            >
              {radioStations.map((st) => (
                <option key={st.id} value={st.id}>
                  {favorites.includes(st.id) ? '★ ' : ''}
                  {st.name || st.title}
                </option>
              ))}
            </select>
          </label>

          {/* Repeat days */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-zinc-300">Répétition</span>
              <span className="text-xs text-zinc-500">{formatAlarmDays(selectedDays)}</span>
            </div>
            <div className="grid grid-cols-7 gap-1.5">
              {DAY_LABELS.map(({ day, short }) => {
                const active = selectedDays.includes(day);
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleDay(day)}
                    className={`h-10 rounded-xl text-xs font-semibold transition-colors border ${
                      active
                        ? 'bg-[#E50914] border-[#E50914] text-white'
                        : 'bg-white/[0.04] border-white/[0.08] text-zinc-400 hover:text-white hover:bg-white/[0.08]'
                    }`}
                  >
                    {short}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Progressive fade-in */}
          <div className="flex items-center justify-between gap-3 pt-1">
            <span className="text-xs text-zinc-300 flex items-center gap-1.5">
              <Volume2 className="w-3.5 h-3.5 text-zinc-400" />
              <span>Montée progressive du volume</span>
            </span>
            <select
              value={fadeInSeconds}
              onChange={(e) => setFadeInSeconds(Number(e.target.value))}
              className="h-9 px-2.5 rounded-lg bg-[#111118] border border-white/[0.1] text-white text-xs font-mono tabular-nums focus:border-[#E50914] outline-none"
            >
              <option value={0}>Immédiat</option>
              <option value={10}>10 sec</option>
              <option value={20}>20 sec</option>
              <option value={40}>40 sec</option>
            </select>
          </div>

          {feedback && (
            <div className="p-3 rounded-xl bg-emerald-950/50 border border-emerald-500/30 text-xs text-emerald-200">
              {feedback}
            </div>
          )}

          <div className="flex items-center gap-2.5">
            <button
              type="submit"
              className="flex-1 h-11 rounded-xl bg-[#E50914] hover:bg-[#F40612] text-white text-xs sm:text-sm font-semibold transition-colors flex items-center justify-center gap-2 active:scale-[0.98]"
            >
              <Plus className="w-4 h-4" />
              <span>Ajouter ce réveil</span>
            </button>
            <button
              type="button"
              onClick={() => handleTestAlarm(radioStations.find((s) => s.id === selectedStationId))}
              className="h-11 px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-zinc-200 text-xs font-medium transition-colors whitespace-nowrap"
            >
              Tester la station
            </button>
          </div>
        </form>

        {/* Active Alarms List */}
        <div className="space-y-2.5 pt-3 border-t border-white/[0.08]">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-semibold text-zinc-300">
              Alarmes programmées ({alarms.length})
            </h4>
            <span className="text-[11px] text-zinc-500">
              Gardez l'onglet ouvert ou installé (PWA)
            </span>
          </div>

          {alarms.length === 0 ? (
            <p className="text-xs text-zinc-500 py-6 text-center">
              Aucun réveil radio programmé pour le moment.
            </p>
          ) : (
            <div className="space-y-2">
              {alarms.map((alarm) => (
                <div
                  key={alarm.id}
                  className={`p-3 rounded-2xl border transition-colors flex items-center justify-between gap-3 ${
                    alarm.enabled
                      ? 'bg-white/[0.04] border-white/[0.1]'
                      : 'bg-white/[0.02] border-white/[0.05] opacity-60'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2.5">
                      <span className="text-lg font-mono font-bold text-white tabular-nums">
                        {formatAlarmTime(alarm.hour, alarm.minute)}
                      </span>
                      <span className="text-xs text-zinc-400 truncate">{alarm.label}</span>
                    </div>
                    <div className="flex items-center gap-2 text-[11px] text-zinc-500 truncate mt-0.5">
                      <Radio className="w-3 h-3 shrink-0" />
                      <span className="truncate">{alarm.stationTitle}</span>
                      <span aria-hidden="true">·</span>
                      <span>{formatAlarmDays(alarm.days)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleAlarm(alarm.id)}
                      className={`px-3 h-8 rounded-lg text-[11px] font-semibold transition-colors ${
                        alarm.enabled
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                          : 'bg-white/[0.06] text-zinc-400 border border-white/[0.08]'
                      }`}
                    >
                      {alarm.enabled ? 'Actif' : 'Pause'}
                    </button>

                    <button
                      type="button"
                      onClick={() => removeAlarm(alarm.id)}
                      className="min-w-[36px] min-h-[36px] rounded-lg text-zinc-500 hover:text-red-400 hover:bg-white/[0.06] flex items-center justify-center transition-colors"
                      aria-label="Supprimer l'alarme"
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
    </div>
  );
}

/**
 * Global Wake-Up Toast shown when a scheduled radio alarm fires
 */
export function RadioAlarmToast() {
  const { activeRingingAlarm, dismissRingingAlarm, snoozeRingingAlarm } = useRadioAlarmStore();

  if (!activeRingingAlarm) return null;

  return (
    <div className="fixed bottom-24 md:bottom-8 left-3 right-3 sm:left-auto sm:right-6 z-50 sm:w-96 animate-fade-in">
      <div className="rounded-2xl p-4 bg-[#120b0d]/95 border border-[#E50914]/50 shadow-2xl text-white backdrop-blur-xl space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-[#E50914] flex items-center justify-center text-white shrink-0">
              <Bell className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-red-300 tabular-nums">
                Réveil · {formatAlarmTime(activeRingingAlarm.hour, activeRingingAlarm.minute)}
              </div>
              <h4 className="text-sm font-bold text-white truncate">
                {activeRingingAlarm.label}
              </h4>
              <p className="text-xs text-zinc-300 truncate">
                {activeRingingAlarm.stationTitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={dismissRingingAlarm}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10"
            aria-label="Fermer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 pt-2 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              useAudioStore.getState().pause();
              snoozeRingingAlarm(5);
            }}
            className="flex-1 h-10 rounded-xl bg-white/10 hover:bg-white/15 text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Répéter (+5 min)</span>
          </button>
          <button
            type="button"
            onClick={dismissRingingAlarm}
            className="flex-1 h-10 rounded-xl bg-[#E50914] hover:bg-[#F40612] text-white text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>Arrêter</span>
          </button>
        </div>
      </div>
    </div>
  );
}
