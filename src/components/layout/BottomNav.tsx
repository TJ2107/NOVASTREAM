import React, { useState } from 'react';
import { NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Home,
  Tv,
  Film,
  Radio,
  Menu,
  X,
  Tv2,
  Grid2X2,
  Globe,
  Smartphone,
  Library,
  Settings,
  ShieldAlert,
  Share2,
  MessageSquarePlus,
  Tv as TVIcon
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { FeedbackModal } from '../feedback/FeedbackModal';
import { ShareAppModal } from '../common/ShareAppModal';

export function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { tvMode, setTVMode } = useAppStore();
  const { isAdmin } = useAuthStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);

  const primaryTabs = [
    { to: '/', icon: Home, label: 'Accueil' },
    { to: '/tv', icon: Tv, label: 'TV' },
    { to: '/movies', icon: Film, label: 'Films' },
    { to: '/radio', icon: Radio, label: 'Radios' }
  ];

  const secondaryPaths = ['/series', '/multiview', '/browser', '/duo', '/library', '/settings', '/admin'];
  const isMoreActive = secondaryPaths.some((p) => location.pathname.startsWith(p));

  const secondaryLinks = [
    { to: '/series', icon: Tv2, label: 'Séries TV' },
    { to: '/multiview', icon: Grid2X2, label: 'Mode Mosaïque' },
    { to: '/browser', icon: Globe, label: 'Portails web' },
    { to: '/duo', icon: Smartphone, label: 'Duo multi-écrans' },
    { to: '/library', icon: Library, label: 'Bibliothèque' },
    ...(isAdmin ? [{ to: '/admin', icon: ShieldAlert, label: 'Administration' }] : []),
    { to: '/settings', icon: Settings, label: 'Paramètres' }
  ];

  const goTo = (path: string) => {
    setMenuOpen(false);
    navigate(path);
  };

  return (
    <>
      <nav
        aria-label="Navigation mobile"
        className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#09090d]/95 backdrop-blur-xl border-t border-white/[0.08] h-16 pb-[env(safe-area-inset-bottom)] flex justify-around items-center px-1"
      >
        {primaryTabs.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex flex-col items-center justify-center flex-1 h-full min-h-[44px] gap-1 text-[11px] font-medium transition-colors relative whitespace-nowrap ${
                isActive ? 'text-white' : 'text-zinc-500 hover:text-zinc-200'
              } ${tvMode ? 'tv-focusable' : ''}`
            }
          >
            {({ isActive }) => (
              <>
                {isActive && (
                  <span className="absolute top-0 w-8 h-0.5 rounded-full bg-[#E50914]" />
                )}
                <Icon className={`w-5 h-5 ${isActive ? 'text-[#E50914]' : ''}`} />
                <span className="leading-none">{label}</span>
              </>
            )}
          </NavLink>
        ))}

        <button
          type="button"
          onClick={() => setMenuOpen(true)}
          aria-expanded={menuOpen}
          aria-label="Plus de sections"
          className={`flex flex-col items-center justify-center flex-1 h-full min-h-[44px] gap-1 text-[11px] font-medium transition-colors relative whitespace-nowrap ${
            isMoreActive || menuOpen ? 'text-white' : 'text-zinc-500 hover:text-zinc-200'
          }`}
        >
          {isMoreActive && (
            <span className="absolute top-0 w-8 h-0.5 rounded-full bg-[#E50914]" />
          )}
          <Menu className={`w-5 h-5 ${isMoreActive ? 'text-[#E50914]' : ''}`} />
          <span className="leading-none">Plus</span>
        </button>
      </nav>

      {/* Slide-up Navigation Drawer for Secondary Mobile Sections */}
      {menuOpen && (
        <div
          className="md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/70 backdrop-blur-sm animate-fade-in"
          onClick={() => setMenuOpen(false)}
        >
          <div
            className="bg-[#0e0e13] border-t border-white/[0.1] rounded-t-2xl p-4 pb-[max(env(safe-area-inset-bottom),20px)] space-y-4 max-h-[82vh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-2 border-b border-white/[0.07]">
              <h2 className="font-display font-bold text-base text-white">Navigation</h2>
              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                className="p-2 rounded-lg text-zinc-400 hover:text-white hover:bg-white/[0.08]"
                aria-label="Fermer le menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2">
              {secondaryLinks.map(({ to, icon: Icon, label }) => {
                const active = location.pathname.startsWith(to);
                return (
                  <button
                    key={to}
                    type="button"
                    onClick={() => goTo(to)}
                    className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left flex items-center gap-3 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#E50914]/15 border-[#E50914]/40 text-white'
                        : 'bg-white/[0.03] border-white/[0.07] text-zinc-200 hover:bg-white/[0.08]'
                    }`}
                  >
                    <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#E50914]' : 'text-zinc-400'}`} />
                    <span className="truncate">{label}</span>
                  </button>
                );
              })}
            </div>

            <div className="pt-2 border-t border-white/[0.07] space-y-2">
              <button
                type="button"
                onClick={() => {
                  setTVMode(!tvMode);
                  setMenuOpen(false);
                }}
                className={`w-full min-h-[44px] px-3.5 rounded-xl border flex items-center justify-between text-sm font-medium transition-colors ${
                  tvMode
                    ? 'bg-[#E50914]/15 border-[#E50914]/40 text-white'
                    : 'bg-white/[0.03] border-white/[0.07] text-zinc-300'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <TVIcon className={`w-4 h-4 ${tvMode ? 'text-[#E50914]' : 'text-zinc-400'}`} />
                  Mode télécommande TV
                </span>
                <span className="text-xs text-zinc-400">{tvMode ? 'Actif' : 'Désactivé'}</span>
              </button>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setShowShareModal(true);
                  }}
                  className="min-h-[44px] px-3 rounded-xl bg-white/[0.03] border border-white/[0.07] text-zinc-200 text-sm font-medium flex items-center justify-center gap-2"
                >
                  <Share2 className="w-4 h-4 text-zinc-400" />
                  <span>Partager</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    setShowFeedbackModal(true);
                  }}
                  className="min-h-[44px] px-3 rounded-xl bg-white/[0.03] border border-white/[0.07] text-zinc-200 text-sm font-medium flex items-center justify-center gap-2"
                >
                  <MessageSquarePlus className="w-4 h-4 text-zinc-400" />
                  <span>Donner un avis</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <FeedbackModal
        isOpen={showFeedbackModal}
        onClose={() => setShowFeedbackModal(false)}
      />

      <ShareAppModal
        isOpen={showShareModal}
        onClose={() => setShowShareModal(false)}
      />
    </>
  );
}
