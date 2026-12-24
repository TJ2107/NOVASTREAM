import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Bell,
  BellRing,
  Clock,
  Play,
  Trash2,
  X,
  Tv,
  CheckCircle2,
  Sparkles,
  Calendar
} from 'lucide-react';
import { useEPGReminderStore, type EPGReminder } from '../../store/useEPGReminderStore';

interface EPGRemindersListModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectChannel?: (channelId: string) => void;
}

export function EPGRemindersListModal({ isOpen, onClose, onSelectChannel }: EPGRemindersListModalProps) {
  const navigate = useNavigate();
  const { reminders, removeReminder, clearAllReminders } = useEPGReminderStore();

  if (!isOpen) return null;

  const now = Date.now();
  const pendingReminders = reminders.filter((r) => !r.triggered && r.endTime > now);
  const passedReminders = reminders.filter((r) => r.triggered || r.endTime <= now);

  const formatTime = (ts: number) => {
    return new Date(ts).toLocaleTimeString('fr-FR', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDate = (ts: number) => {
    const d = new Date(ts);
    const today = new Date();
    if (d.toDateString() === today.toDateString()) return "Aujourd'hui";
    return d.toLocaleDateString('fr-FR', { weekday: 'short', day: 'numeric', month: 'short' });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fade-in select-none">
      <div
        className="relative w-full max-w-lg rounded-3xl bg-[#09090d] border border-white/10 p-5 sm:p-6 shadow-2xl text-white space-y-4 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Glow */}
        <div
          className="absolute -top-20 -right-20 w-52 h-52 rounded-full pointer-events-none opacity-20 blur-3xl"
          style={{ background: 'radial-gradient(circle, #E50914 0%, transparent 70%)' }}
        />

        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] pb-3.5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-red-950/60 border border-red-500/30 flex items-center justify-center text-[#E50914]">
              <BellRing className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-black tracking-tight text-white">
                  Mes Rappels EPG
                </h3>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-red-950/80 text-red-300 border border-red-500/30 font-bold">
                  {pendingReminders.length} ACTIF{pendingReminders.length > 1 ? 'S' : ''}
                </span>
              </div>
              <p className="text-xs text-[#A1A1A6]">
                Notification automatique 5 min avant le début de votre émission
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/50 hover:text-white hover:bg-white/10 transition"
            title="Fermer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content list */}
        <div className="space-y-3 max-h-[60vh] overflow-y-auto no-scrollbar pr-0.5">
          {pendingReminders.length === 0 ? (
            <div className="py-12 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-white/[0.04] border border-white/10 mx-auto flex items-center justify-center text-white/40">
                <Bell className="w-6 h-6" />
              </div>
              <div>
                <p className="text-sm font-bold text-white/80">Aucun rappel programmé</p>
                <p className="text-xs text-white/40 max-w-xs mx-auto mt-1">
                  Cliquez sur la cloche d'un programme dans le Guide TV pour ne manquer aucun début d'émission.
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              {pendingReminders.map((rem) => {
                const startsInMin = Math.round((rem.startTime - now) / (60 * 1000));
                return (
                  <div
                    key={rem.id}
                    className="p-3 sm:p-3.5 rounded-2xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.08] transition flex items-center justify-between gap-3 group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-xl bg-red-950/40 border border-red-500/20 flex items-center justify-center flex-shrink-0 text-[#E50914]">
                        <Tv className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs sm:text-sm font-bold text-white truncate group-hover:text-red-300 transition-colors">
                          {rem.programTitle}
                        </div>
                        <div className="flex items-center gap-2 text-[11px] text-[#A1A1A6] truncate mt-0.5">
                          <span className="font-semibold text-white/80">{rem.channelName}</span>
                          <span>•</span>
                          <span className="font-mono text-zinc-400">
                            {formatDate(rem.startTime)} à {formatTime(rem.startTime)}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-[10px] font-mono font-bold text-emerald-400 bg-emerald-950/40 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                        {startsInMin > 0 ? `dans ${startsInMin}m` : 'En direct !'}
                      </span>

                      <button
                        onClick={() => {
                          if (onSelectChannel) {
                            onSelectChannel(rem.channelId);
                          } else {
                            navigate(`/tv/${rem.channelId}`);
                          }
                          onClose();
                        }}
                        className="p-2 rounded-xl bg-[#E50914] hover:bg-[#ff1a26] text-white text-xs font-bold transition flex items-center gap-1 active:scale-95 shadow-md shadow-red-950"
                        title="Regarder la chaîne"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" />
                      </button>

                      <button
                        onClick={() => removeReminder(rem.id)}
                        className="p-2 rounded-xl text-white/40 hover:text-red-400 hover:bg-white/10 transition"
                        title="Supprimer ce rappel"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {passedReminders.length > 0 && (
            <div className="pt-3 border-t border-white/[0.06] space-y-2">
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-white/40 block">
                Rappels passés ({passedReminders.length})
              </span>
              <div className="space-y-1.5 opacity-60">
                {passedReminders.slice(0, 5).map((rem) => (
                  <div
                    key={rem.id}
                    className="p-2 rounded-xl bg-white/[0.02] border border-white/[0.04] flex items-center justify-between text-xs text-white/60"
                  >
                    <div className="truncate">
                      <span className="font-semibold">{rem.programTitle}</span>
                      <span className="text-[10px] ml-2 text-white/40">({rem.channelName})</span>
                    </div>
                    <button
                      onClick={() => removeReminder(rem.id)}
                      className="p-1 hover:text-red-400 transition"
                      title="Effacer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex items-center justify-between pt-2 border-t border-white/[0.08] text-xs">
          {reminders.length > 0 ? (
            <button
              onClick={clearAllReminders}
              className="text-white/40 hover:text-red-400 transition text-[11px] flex items-center gap-1"
            >
              <Trash2 className="w-3 h-3" />
              <span>Tout effacer</span>
            </button>
          ) : (
            <div />
          )}

          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs transition"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * Animated In-App Global Toast when a TV program reminder triggers
 */
export function EPGReminderToast() {
  const navigate = useNavigate();
  const { activeToastReminder, dismissToastReminder } = useEPGReminderStore();

  if (!activeToastReminder) return null;

  const now = Date.now();
  const minutesLeft = Math.max(0, Math.round((activeToastReminder.startTime - now) / (60 * 1000)));

  return (
    <div className="fixed bottom-20 md:bottom-8 right-2 sm:right-6 z-50 max-w-md w-[calc(100vw-16px)] sm:w-auto animate-bounce-subtle">
      <div className="rounded-2xl p-4 bg-gradient-to-r from-[#18090b] via-[#200a0d] to-[#0c0507] border border-[#E50914]/50 shadow-2xl shadow-red-950/80 text-white space-y-2.5 backdrop-blur-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-[#E50914] flex items-center justify-center text-white shadow-md shadow-red-900/60 animate-pulse flex-shrink-0">
              <BellRing className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono font-bold uppercase tracking-wider text-red-400 flex items-center gap-1.5">
                <span>Rappel de programme</span>
                <span>•</span>
                <span className="text-emerald-400">
                  {minutesLeft > 0 ? `Débute dans ${minutesLeft} min` : 'En direct maintenant !'}
                </span>
              </div>
              <h4 className="text-sm font-black text-white truncate max-w-[240px]">
                {activeToastReminder.programTitle}
              </h4>
              <p className="text-xs text-white/70 truncate max-w-[240px]">
                Sur {activeToastReminder.channelName}
              </p>
            </div>
          </div>

          <button
            onClick={dismissToastReminder}
            className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition"
            title="Ignorer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center gap-2 pt-1 border-t border-white/10">
          <button
            onClick={() => {
              dismissToastReminder();
              navigate(`/tv/${activeToastReminder.channelId}`);
            }}
            className="flex-1 py-2 rounded-xl bg-[#E50914] hover:bg-[#ff1a26] text-white text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-md shadow-red-950 active:scale-95"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Regarder maintenant</span>
          </button>

          <button
            onClick={dismissToastReminder}
            className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-white/70 hover:text-white text-xs font-bold transition"
          >
            Plus tard
          </button>
        </div>
      </div>
    </div>
  );
}
