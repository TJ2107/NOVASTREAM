import React, { useState, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import {
  Home,
  Tv,
  Radio,
  Library,
  Globe,
  Smartphone,
  Tv as TVIcon,
  Settings as SettingsIcon,
  PanelLeftClose,
  PanelLeftOpen,
  Grid2X2,
  ShieldAlert,
  MessageSquarePlus,
  Share2,
  Search
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { NovaLogo } from '../common/NovaLogo';
import { AuthWidget } from '../auth/AuthWidget';
import { FeedbackModal } from '../feedback/FeedbackModal';
import { ShareAppModal } from '../common/ShareAppModal';
import { subscribeToUnreadNotificationsCount } from '../../services/notificationService';

interface NavEntry {
  to: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  isAdmin?: boolean;
}

interface NavGroup {
  title: string;
  items: NavEntry[];
}

const navGroups: NavGroup[] = [
  {
    title: 'Découvrir',
    items: [
      { to: '/', icon: Home, label: 'Accueil' },
      { to: '/tv', icon: Tv, label: 'TV en direct' },
      { to: '/browser', icon: Globe, label: 'TV en Ligne' },
      { to: '/radio', icon: Radio, label: 'Radios' }
    ]
  },
  {
    title: 'Espace & Outils',
    items: [
      { to: '/multiview', icon: Grid2X2, label: 'Mosaïque' },
      { to: '/duo', icon: Smartphone, label: 'Duo multi-écrans' },
      { to: '/library', icon: Library, label: 'Bibliothèque' }
    ]
  },
  {
    title: 'Système',
    items: [
      { to: '/admin', icon: ShieldAlert, label: 'Administration', isAdmin: true },
      { to: '/settings', icon: SettingsIcon, label: 'Paramètres' }
    ]
  }
];

interface SidebarProps {
  isCollapsed?: boolean;
  onToggleCollapse?: () => void;
}

export function Sidebar({
  isCollapsed: externalCollapsed,
  onToggleCollapse: externalToggle
}: SidebarProps = {}) {
  const { tvMode, setTVMode } = useAppStore();
  const { isAdmin } = useAuthStore();
  const [internalCollapsed, setInternalCollapsed] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [adminUnreadCount, setAdminUnreadCount] = useState<number>(0);

  useEffect(() => {
    if (!isAdmin) {
      setAdminUnreadCount(0);
      return;
    }
    const unsub = subscribeToUnreadNotificationsCount((count) => {
      setAdminUnreadCount(count);
    });
    return () => unsub();
  }, [isAdmin]);

  const isCollapsed = externalCollapsed !== undefined ? externalCollapsed : internalCollapsed;
  const toggleCollapse = () => {
    if (externalToggle) {
      externalToggle();
    } else {
      setInternalCollapsed((prev) => !prev);
    }
  };

  return (
    <>
      <aside
        className={`hidden md:flex md:flex-col bg-[#09090d] border-r border-white/[0.08] h-screen sticky top-0 z-30 select-none transition-all duration-200 ease-out shrink-0 ${
          isCollapsed ? 'w-[68px]' : 'w-60'
        }`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 px-3.5 flex items-center ${
            isCollapsed ? 'justify-center' : 'justify-between'
          } border-b border-white/[0.07] shrink-0`}
        >
          <NavLink
            to="/"
            className="flex items-center min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] rounded-lg"
            title="Accueil NOVASTREAM"
          >
            <NovaLogo size="sm" showText={!isCollapsed} />
          </NavLink>

          {!isCollapsed && (
            <button
              onClick={toggleCollapse}
              className="p-2 rounded-lg text-zinc-500 hover:text-white hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
              title="Réduire la barre latérale"
              aria-label="Réduire la barre latérale"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Expand Button when collapsed */}
        {isCollapsed && (
          <div className="py-2 flex justify-center border-b border-white/[0.06]">
            <button
              onClick={toggleCollapse}
              className="p-2 rounded-lg text-zinc-500 hover:text-white hover:bg-white/[0.06] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914]"
              title="Agrandir la barre latérale"
              aria-label="Agrandir la barre latérale"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Universal Spotlight Quick Search Trigger */}
        <div className="px-2.5 pt-3 shrink-0">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('novastream:open-spotlight'))}
            className={`w-full h-10 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] border border-white/[0.08] text-zinc-400 hover:text-white flex items-center transition-colors ${
              isCollapsed ? 'justify-center px-0' : 'justify-between px-3'
            }`}
            title="Recherche rapide (Ctrl+K)"
            aria-label="Recherche rapide"
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <Search className="w-4 h-4 shrink-0" />
              {!isCollapsed && <span className="text-xs font-medium truncate">Rechercher...</span>}
            </span>
            {!isCollapsed && (
              <span className="text-[10px] font-mono text-zinc-500 shrink-0">Ctrl K</span>
            )}
          </button>
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 py-4 px-2.5 space-y-5 overflow-y-auto scrollbar-none" aria-label="Navigation principale">
          {navGroups.map((group) => {
            const visibleItems = group.items.filter((item) => !item.isAdmin || isAdmin);
            if (visibleItems.length === 0) return null;

            return (
              <div key={group.title} className="space-y-1">
                {!isCollapsed && (
                  <p className="px-3 pb-1 text-[11px] font-medium text-zinc-500 tracking-wide">
                    {group.title}
                  </p>
                )}

                {visibleItems.map(({ to, icon: Icon, label, isAdmin: itemIsAdmin }) => (
                  <NavLink
                    key={to}
                    to={to}
                    end={to === '/'}
                    title={isCollapsed ? label : undefined}
                    className={({ isActive }) =>
                      `group flex items-center ${
                        isCollapsed ? 'justify-center px-0 h-10' : 'justify-between px-3 h-10'
                      } rounded-lg text-[13.5px] font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] ${
                        isActive
                          ? 'bg-white/[0.09] text-white'
                          : 'text-zinc-400 hover:text-white hover:bg-white/[0.04]'
                      } ${tvMode ? 'tv-focusable' : ''}`
                    }
                  >
                    {({ isActive }) => (
                      <>
                        <div className={`flex items-center ${isCollapsed ? 'justify-center' : 'gap-3'} min-w-0`}>
                          <Icon
                            className={`w-[18px] h-[18px] shrink-0 transition-colors ${
                              isActive
                                ? 'text-[#E50914]'
                                : 'text-zinc-500 group-hover:text-zinc-200'
                            }`}
                          />
                          {!isCollapsed && <span className="truncate">{label}</span>}
                        </div>

                        {!isCollapsed && itemIsAdmin && adminUnreadCount > 0 && (
                          <span className="text-xs font-mono font-semibold text-[#E50914] tabular-nums">
                            {adminUnreadCount}
                          </span>
                        )}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            );
          })}
        </nav>

        {/* Compact Ergonomic Footer */}
        <div className="p-2.5 border-t border-white/[0.07] space-y-2 shrink-0 bg-[#08080b]">
          {/* Mode TV Toggle */}
          <button
            onClick={() => setTVMode(!tvMode)}
            className={`w-full flex items-center ${
              isCollapsed ? 'justify-center h-10 px-0' : 'justify-between h-10 px-3'
            } rounded-lg text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] ${
              tvMode
                ? 'bg-[#E50914]/15 text-white border border-[#E50914]/40'
                : 'text-zinc-400 hover:text-white hover:bg-white/[0.05] border border-transparent'
            } ${tvMode ? 'tv-focusable' : ''}`}
            title="Activer ou désactiver la Version Télé (interface grand écran)"
            aria-label="Version Télé"
            aria-pressed={tvMode}
          >
            <span className="flex items-center gap-2.5 min-w-0">
              <TVIcon className={`w-4 h-4 shrink-0 ${tvMode ? 'text-[#E50914]' : 'text-zinc-500'}`} />
              {!isCollapsed && <span className="truncate">Version Télé</span>}
            </span>
            {!isCollapsed && (
              <span className={`text-[11px] font-medium ${tvMode ? 'text-[#E50914]' : 'text-zinc-500'}`}>
                {tvMode ? 'Actif' : 'Off'}
              </span>
            )}
          </button>

          {!isCollapsed && <PWAInstallButton />}

          <AuthWidget collapsed={isCollapsed} />

          {!isCollapsed && (
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              <button
                onClick={() => setShowShareModal(true)}
                className="h-9 px-2.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.06] text-zinc-300 hover:text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                title="Partager l'application"
              >
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>Partager</span>
              </button>

              <button
                onClick={() => setShowFeedbackModal(true)}
                className="h-9 px-2.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.06] text-zinc-300 hover:text-white text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
                title="Envoyer un avis ou signaler un souci"
              >
                <MessageSquarePlus className="w-3.5 h-3.5 shrink-0" />
                <span>Avis</span>
              </button>
            </div>
          )}
        </div>
      </aside>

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
