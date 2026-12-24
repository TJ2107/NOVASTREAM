import React, { useState, useRef, useEffect } from 'react';
import { Moon, X, Clock } from 'lucide-react';
import { useSleepTimerStore } from '../../store/useSleepTimerStore';

interface SleepTimerControlProps {
  compact?: boolean;
  align?: 'left' | 'right';
}

const PRESET_MINUTES = [15, 30, 45, 60];

export function formatSleepCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function SleepTimerControl({ compact = false, align = 'right' }: SleepTimerControlProps) {
  const { endTime, remainingSeconds, startTimer, cancelTimer } = useSleepTimerStore();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const isActive = endTime !== null && remainingSeconds > 0;

  useEffect(() => {
    if (!isOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [isOpen]);

  return (
    <div ref={containerRef} className="relative inline-flex">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen((prev) => !prev);
        }}
        className={`flex items-center justify-center gap-1.5 rounded-xl border transition text-xs font-semibold whitespace-nowrap ${
          compact ? 'h-9 px-2.5' : 'h-9 px-3'
        } ${
          isActive
            ? 'bg-indigo-600/25 border-indigo-400/50 text-indigo-200 hover:bg-indigo-600/35'
            : 'glass border-white/10 text-white/75 hover:text-white hover:bg-white/10'
        }`}
        title={isActive ? `Minuterie de veille active (${formatSleepCountdown(remainingSeconds)})` : 'Minuterie de veille'}
        aria-label="Minuterie de veille"
      >
        <Moon className={`w-3.5 h-3.5 ${isActive ? 'text-indigo-300 fill-indigo-400/30' : 'text-zinc-400'}`} />
        {isActive ? (
          <span className="font-mono text-[11px] font-bold tabular-nums">
            {formatSleepCountdown(remainingSeconds)}
          </span>
        ) : (
          !compact && <span className="hidden sm:inline">Veille</span>
        )}
      </button>

      {isOpen && (
        <div
          onClick={(e) => e.stopPropagation()}
          className={`absolute top-full mt-2 z-50 w-56 rounded-2xl bg-[#11111d]/95 backdrop-blur-xl border border-white/15 p-3 shadow-2xl space-y-2.5 ${
            align === 'right' ? 'right-0' : 'left-0'
          }`}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-white">
              <Clock className="w-3.5 h-3.5 text-indigo-400" />
              <span>Minuterie de veille</span>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="p-1 rounded-lg text-white/50 hover:text-white hover:bg-white/10"
              aria-label="Fermer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-[10.5px] text-white/60 leading-snug">
            Arrêt automatique TV & Radio avec baisse progressive du volume.
          </p>

          <div className="grid grid-cols-2 gap-1.5">
            {PRESET_MINUTES.map((mins) => (
              <button
                key={mins}
                type="button"
                onClick={() => {
                  startTimer(mins);
                  setIsOpen(false);
                }}
                className="h-9 rounded-xl bg-white/[0.06] hover:bg-indigo-600/30 border border-white/10 hover:border-indigo-400/50 text-xs font-semibold text-white transition"
              >
                {mins} min
              </button>
            ))}
          </div>

          {isActive && (
            <button
              type="button"
              onClick={() => {
                cancelTimer();
                setIsOpen(false);
              }}
              className="w-full h-8 rounded-xl bg-red-600/20 hover:bg-red-600/35 border border-red-500/35 text-red-200 text-xs font-semibold transition"
            >
              Annuler ({formatSleepCountdown(remainingSeconds)})
            </button>
          )}
        </div>
      )}
    </div>
  );
}
