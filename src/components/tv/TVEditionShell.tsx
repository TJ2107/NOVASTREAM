import React, { useState, useEffect } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import {
  Home,
  Tv,
  Calendar,
  Radio,
  Grid2X2,
  Globe,
  Smartphone,
  Library,
  Settings,
  LogOut,
  Moon,
  Lock,
  Shield,
  Menu,
  X
} from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useAuthStore } from '../../store/useAuthStore';
import { useSleepTimerStore } from '../../store/useSleepTimerStore';
import { formatSleepCountdown } from '../common/SleepTimerControl';
import { NovaLogo } from '../common/NovaLogo';
import { PWAInstallButton } from '../common/PWAInstallButton';
import { AndroidBoxInstallBanner } from '../common/AndroidBoxInstallBanner';

interface TVEditionShellProps {
  children: React.ReactNode;
}

const TV_NAV_ITEMS = [
  { to: '/', label: 'Accueil TV', icon: Home, matchExact: true },
  { to: '/tv', label: 'Chaînes TV', icon: Tv, matchExact: true },
  { to: '/tv?view=epg', label: 'Guide EPG', icon: Calendar },
  { to: '/radio', label: 'Radios', icon: Radio },
  { to: '/multiview', label: 'Mosaïque', icon: Grid2X2 },
  { to: '/browser', label: 'TV en Ligne', icon: Globe },
  { to: '/duo', label: 'Télécommande Duo', icon: Smartphone },
  { to: '/library', label: 'Bibliothèque', icon: Library },
  { to: '/settings', label: 'Paramètres', icon: Settings }
];

export function TVEditionShell({ children }: TVEditionShellProps) {
  const location = useLocation();
  const navigate = useNavigate();
  const { setTVMode, vpnEnabled, parentalControl, parentalUnlockedUntil } = useAppStore();
  const { user } = useAuthStore();
  const { endTime: sleepEndTime, remainingSeconds: sleepRemaining } = useSleepTimerStore();

  const [railExpanded, setRailExpanded] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [clock, setClock] = useState(() =>
    new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
  );

  useEffect(() => {
    const t = setInterval(() => {
      setClock(new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }));
    }, 15000);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname, location.search]);

  const isParentalLocked = Boolean(
    parentalControl?.enabled && parentalControl?.pinHash && Date.now() > parentalUnlockedUntil
  );

  const isRouteActive = (to: string, matchExact?: boolean) => {
    if (to === '/tv?view=epg') {
      return location.pathname === '/tv' && location.search.includes('view=epg');
    }
    if (to === '/tv') {
      return location.pathname === '/tv' && !location.search.includes('view=epg');
    }
    if (matchExact) {
      return location.pathname === to;
    }
    return location.pathname.startsWith(to);
  };

  const handleExitTVMode = () => {
    setTVMode(false);
    if (location.pathname === '/') navigate('/');
  };

  return (
    <div className="min-h-screen w-full flex bg-[#050507] text-white tv-mode select-none overflow-x-hidden">
      {/* Slim Auto-Expanding 10-Foot TV Rail (Tablet Landscape / Desktop / Smart TV) */}
      <aside
        onMouseEnter={() => setRailExpanded(true)}
        onMouseLeave={() => setRailExpanded(false)}
        onFocusCapture={() => setRailExpanded(true)}
        onBlurCapture={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node)) {
            setRailExpanded(false);
          }
        }}
        className={`hidden md:flex fixed left-0 top-0 bottom-0 z-40 flex-col bg-[#08080e]/95 backdrop-blur-2xl border-r border-white/[0.08] transition-all duration-200 ease-out py-6 ${
          railExpanded ? 'w-64 shadow-[24px_0_60px_rgba(0,0,0,0.85)]' : 'w-[84px]'
        }`}
      >
        <div className={`px-5 pb-6 flex items-center gap-3 ${railExpanded ? 'justify-start' : 'justify-center'}`}>
          <NovaLogo size="sm" showText={railExpanded} />
        </div>

        <nav className="flex-1 px-3 space-y-1.5 overflow-y-auto scrollbar-none" aria-label="Navigation Version Télé">
          {TV_NAV_ITEMS.map(({ to, label, icon: Icon, matchExact }) => {
            const active = isRouteActive(to, matchExact);
            return (
              <NavLink
                key={to}
                to={to}
                className={`tv-focusable h-12 rounded-xl flex items-center transition-all ${
                  railExpanded ? 'px-4 gap-3.5 justify-start' : 'justify-center px-0'
                } ${
                  active
                    ? 'bg-[#E50914] text-white font-semibold shadow-lg shadow-[#E50914]/30'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.08]'
                }`}
                title={label}
              >
                <Icon className="w-5 h-5 shrink-0" />
                {railExpanded && <span className="text-[15px] truncate">{label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="px-3 pt-4 border-t border-white/[0.08]">
          <button
            type="button"
            onClick={handleExitTVMode}
            className={`tv-focusable w-full h-12 rounded-xl bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.1] text-zinc-200 hover:text-white flex items-center transition-colors ${
              railExpanded ? 'px-4 gap-3.5 justify-start' : 'justify-center px-0'
            }`}
            title="Quitter la version Télé"
          >
            <LogOut className="w-5 h-5 shrink-0 text-zinc-400" />
            {railExpanded && <span className="text-sm font-medium truncate">Mode Standard</span>}
          </button>
        </div>
      </aside>

      {/* Mobile TV Slide-over Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-sm"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative w-72 max-w-[85vw] bg-[#090910] border-r border-white/[0.1] flex flex-col py-5 px-3 z-10 shadow-2xl">
            <div className="flex items-center justify-between px-2 pb-4 border-b border-white/[0.08]">
              <NovaLogo size="sm" showText={true} />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-xl text-zinc-400 hover:text-white hover:bg-white/10"
                aria-label="Fermer le menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 py-4 space-y-1 overflow-y-auto scrollbar-none">
              {TV_NAV_ITEMS.map(({ to, label, icon: Icon, matchExact }) => {
                const active = isRouteActive(to, matchExact);
                return (
                  <NavLink
                    key={to}
                    to={to}
                    className={`h-11 px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors ${
                      active
                        ? 'bg-[#E50914] text-white font-semibold'
                        : 'text-zinc-300 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="truncate">{label}</span>
                  </NavLink>
                );
              })}
            </nav>

            <div className="pt-3 border-t border-white/[0.08]">
              <button
                type="button"
                onClick={handleExitTVMode}
                className="w-full h-11 px-3.5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-zinc-200 text-sm font-medium flex items-center gap-3"
              >
                <LogOut className="w-4 h-4 shrink-0 text-zinc-400" />
                <span>Revenir au Mode Standard</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Responsive 10-Foot Viewport */}
      <div className="flex-1 min-w-0 md:pl-[84px] flex flex-col">
        {/* Clean Minimal Top HUD */}
        <header className="h-14 sm:h-16 px-4 sm:px-6 md:px-10 lg:px-12 flex items-center justify-between gap-3 border-b border-white/[0.05] bg-[#050507]/95 backdrop-blur-md sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="md:hidden min-w-[40px] min-h-[40px] rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] flex items-center justify-center text-white shrink-0"
              aria-label="Ouvrir le menu Version Télé"
            >
              <Menu className="w-5 h-5" />
            </button>

            <span className="font-display font-bold text-white tracking-tight text-sm sm:text-base truncate">
              NOVASTREAM TV
            </span>
            <span aria-hidden="true" className="text-zinc-700 hidden lg:inline">·</span>
            <span className="text-xs text-zinc-400 hidden lg:inline">
              Navigation télécommande (Flèches + OK)
            </span>
          </div>

          <div className="flex items-center gap-3 sm:gap-5 text-sm shrink-0">
            {sleepEndTime && sleepRemaining > 0 && (
              <div className="flex items-center gap-1.5 text-indigo-300 font-mono text-xs sm:text-sm tabular-nums">
                <Moon className="w-4 h-4" />
                <span>{formatSleepCountdown(sleepRemaining)}</span>
              </div>
            )}

            {isParentalLocked && (
              <div className="hidden sm:flex items-center gap-1.5 text-amber-300 text-xs font-medium">
                <Lock className="w-4 h-4" />
                <span className="hidden md:inline">PIN Actif</span>
              </div>
            )}

            <div className="hidden sm:flex items-center gap-1.5 text-xs text-zinc-400">
              <Shield className={`w-4 h-4 ${vpnEnabled ? 'text-emerald-400' : 'text-zinc-600'}`} />
              <span className="hidden lg:inline">{vpnEnabled ? 'VPN Protégé' : 'VPN Off'}</span>
            </div>

            {user?.photoURL && (
              <img
                src={user.photoURL}
                alt={user.displayName || 'Profil'}
                className="w-7 h-7 sm:w-8 sm:h-8 rounded-full border border-white/20 object-cover"
              />
            )}

            <PWAInstallButton variant="compact" />

            <span className="font-mono text-sm sm:text-lg font-semibold text-white tabular-nums">
              {clock}
            </span>

            <button
              type="button"
              onClick={handleExitTVMode}
              className="md:hidden h-9 px-2.5 rounded-lg bg-white/[0.06] border border-white/[0.1] text-xs font-medium text-zinc-200 whitespace-nowrap"
            >
              Standard
            </button>
          </div>
        </header>

        <AndroidBoxInstallBanner />

        <main className="flex-1 min-w-0 pb-16 md:pb-0">{children}</main>

        {/* Compact Mobile Bottom Quick Bar for TV Mode */}
        <nav
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 h-14 bg-[#08080e]/95 backdrop-blur-xl border-t border-white/[0.08] grid grid-cols-5 items-center px-1"
          aria-label="Navigation rapide TV"
        >
          {[
            { to: '/', label: 'Accueil', icon: Home, matchExact: true },
            { to: '/tv', label: 'Chaînes', icon: Tv, matchExact: true },
            { to: '/tv?view=epg', label: 'Guide', icon: Calendar },
            { to: '/radio', label: 'Radios', icon: Radio },
            { to: '/library', label: 'Bibliothèque', icon: Library }
          ].map(({ to, label, icon: Icon, matchExact }) => {
            const active = isRouteActive(to, matchExact);
            return (
              <NavLink
                key={to}
                to={to}
                className={`flex flex-col items-center justify-center gap-0.5 h-full text-[10px] font-medium transition-colors ${
                  active ? 'text-[#E50914]' : 'text-zinc-400 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="truncate max-w-full px-1">{label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
