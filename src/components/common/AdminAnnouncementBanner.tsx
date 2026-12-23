import React, { useState, useEffect } from 'react';
import {
  AlertTriangle,
  Info,
  Sparkles,
  CheckCircle2,
  X,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import {
  Announcement,
  subscribeToActiveAnnouncements
} from '../../services/announcementService';
import { useAuthStore } from '../../store/useAuthStore';

const STORAGE_KEY = 'novastream_dismissed_announcements';

export function AdminAnnouncementBanner() {
  const { user } = useAuthStore();
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [expandedId, setExpandedId] = useState<string | null>(null);

  useEffect(() => {
    const unsubscribe = subscribeToActiveAnnouncements((list) => {
      const relevant = list.filter((item) => {
        if (!item.active) return false;
        if (item.target === 'all' || !item.target) return true;
        if (user?.email && item.targetEmail && item.targetEmail.toLowerCase() === user.email.toLowerCase()) return true;
        if (user?.uid && item.target === user.uid) return true;
        return false;
      });
      setAnnouncements(relevant);
    });

    return () => unsubscribe();
  }, [user]);

  const handleDismiss = (id: string) => {
    const updated = [...dismissedIds, id];
    setDismissedIds(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore storage errors
    }
  };

  const visibleAnnouncements = announcements.filter((a) => a.pinned || !dismissedIds.includes(a.id));
  if (visibleAnnouncements.length === 0) return null;

  const current = visibleAnnouncements[0];
  const isExpanded = expandedId === current.id;

  const getTypeConfig = (type: string) => {
    switch (type) {
      case 'alert':
        return {
          icon: AlertTriangle,
          accent: 'text-red-400',
          border: 'border-red-500/25',
          label: 'Alerte'
        };
      case 'promotion':
        return {
          icon: Sparkles,
          accent: 'text-amber-400',
          border: 'border-amber-500/25',
          label: 'Offre'
        };
      case 'update':
        return {
          icon: CheckCircle2,
          accent: 'text-emerald-400',
          border: 'border-emerald-500/25',
          label: 'Mise à jour'
        };
      case 'info':
      default:
        return {
          icon: Info,
          accent: 'text-zinc-300',
          border: 'border-white/[0.08]',
          label: 'Annonce'
        };
    }
  };

  const config = getTypeConfig(current.type);
  const IconComponent = config.icon;

  return (
    <div className={`relative z-20 bg-[#0d0d12] border-b ${config.border} px-4 md:px-8 py-2.5`}>
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
          <IconComponent className={`w-4 h-4 shrink-0 mt-0.5 sm:mt-0 ${config.accent}`} />

          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className={`font-semibold ${config.accent}`}>{config.label}</span>
              <span className="text-zinc-600" aria-hidden="true">·</span>
              <span className="font-semibold text-white truncate">{current.title}</span>
              {current.pinned && (
                <>
                  <span className="text-zinc-600" aria-hidden="true">·</span>
                  <span className="text-amber-400">Épinglé</span>
                </>
              )}
            </div>

            <p className={`text-xs text-zinc-400 mt-0.5 leading-relaxed ${isExpanded ? '' : 'line-clamp-1'}`}>
              {current.content}
            </p>
          </div>
        </div>

        <div className="flex items-center justify-end gap-1.5 shrink-0">
          {current.content.length > 80 && (
            <button
              onClick={() => setExpandedId(isExpanded ? null : current.id)}
              className="text-xs text-zinc-400 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-white/[0.06] transition-colors flex items-center gap-1 whitespace-nowrap"
            >
              <span>{isExpanded ? 'Réduire' : 'Détails'}</span>
              {isExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          )}

          <button
            onClick={() => handleDismiss(current.id)}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.08] transition-colors"
            title="Masquer ce message"
            aria-label="Masquer ce message"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
