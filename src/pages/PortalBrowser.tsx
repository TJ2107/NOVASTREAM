import React, { useState, useRef, useMemo, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Globe,
  ArrowLeft,
  ArrowRight,
  RotateCw,
  ExternalLink,
  Maximize2,
  Tv,
  Film,
  Tv2,
  Radio,
  Plus,
  Layers,
  Sparkles,
  CheckCircle2,
  AlertTriangle,
  HelpCircle,
  Shield,
  ShieldCheck,
  Lock,
  X
} from 'lucide-react';
import { useAppStore, type MediaType } from '../store/useAppStore';
import { DnsHelpModal } from '../components/common/DnsHelpModal';
import { proxyIframeUrl } from '../services/secureStream';

interface PortalInfo {
  domain: string;
  name: string;
  desc: string;
  badgeColor: string;
  ipHint?: string;
}

const PORTAL_LIST: PortalInfo[] = [
  { domain: 'vavoo.to', name: 'VAVOO', desc: 'Portail IPTV & multimédia universel', badgeColor: 'border-pink-500/40 text-pink-300', ipHint: '131.123.43.89' },
  { domain: 'vavoo.top', name: 'VAVOO TOP', desc: 'Miroir alternatif actif (souvent non bloqué par les FAI)', badgeColor: 'border-purple-500/40 text-purple-300', ipHint: '80.96.112.16' },
  { domain: 'oha.to', name: 'OHA', desc: 'Portail de streaming TV, films et séries', badgeColor: 'border-cyan-500/40 text-cyan-300', ipHint: '131.123.43.217' },
  { domain: 'oha.cx', name: 'OHA CX', desc: 'Miroir alternatif actif OHA', badgeColor: 'border-cyan-500/40 text-cyan-300', ipHint: '131.123.43.218' },
  { domain: 'huhu.to', name: 'HUHU', desc: 'Catalogue TV direct et chaînes en ligne', badgeColor: 'border-emerald-500/40 text-emerald-300', ipHint: '131.123.43.88' },
  { domain: 'huhu.bz', name: 'HUHU BZ', desc: 'Miroir alternatif actif HUHU', badgeColor: 'border-emerald-500/40 text-emerald-300', ipHint: '131.123.43.89' },
  { domain: 'kool.ws', name: 'KOOL', desc: 'Portail web de divertissement multi-formats', badgeColor: 'border-amber-500/40 text-amber-300', ipHint: '80.96.112.128' },
  { domain: 'voltop.net', name: 'VOLTOP', desc: 'Flux TV interactifs et médias en continu', badgeColor: 'border-indigo-500/40 text-indigo-300', ipHint: '131.123.43.89' }
];

export function PortalBrowser() {
  const location = useLocation();
  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const navigate = useNavigate();
  const { addPortalPack, addSource, tvMode, vpnEnabled, vpnServer, toggleVPN } = useAppStore();

  const iframeRef = useRef<HTMLIFrameElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Initial domain from URL query params or default to huhu.bz
  const queryDomain = searchParams.get('url') || searchParams.get('domain') || 'huhu.bz';
  const queryCategory = (searchParams.get('category') as MediaType) || 'live';

  const [currentDomain, setCurrentDomain] = useState<string>(queryDomain);
  const [inputUrl, setInputUrl] = useState<string>(queryDomain);
  const [activeCategory, setActiveCategory] = useState<MediaType | 'portal'>(queryCategory || 'portal');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showDnsHelp, setShowDnsHelp] = useState(false);
  const [proxyHttpsMode, setProxyHttpsMode] = useState(false);

  // Sync state if URL query params change
  useEffect(() => {
    const d = searchParams.get('domain') || searchParams.get('url');
    if (d && d !== currentDomain) {
      setCurrentDomain(d);
      setInputUrl(d);
    }
  }, [searchParams, currentDomain]);

  const fullUrl = useMemo(() => {
    const raw = currentDomain.trim();
    if (/^https?:\/\//i.test(raw)) {
      return raw;
    }
    return `https://${raw}`;
  }, [currentDomain]);

  const isHttpTarget = /^http:\/\//i.test(fullUrl);
  const iframeSrc = useMemo(() => proxyIframeUrl(fullUrl, proxyHttpsMode), [fullUrl, proxyHttpsMode]);

  const activePortalInfo = useMemo(() => {
    return PORTAL_LIST.find((p) => fullUrl.includes(p.domain)) || {
      domain: currentDomain,
      name: currentDomain.toUpperCase(),
      desc: 'Portail Multimédia Web',
      badgeColor: 'border-cyan-500/40 text-cyan-300'
    };
  }, [fullUrl, currentDomain]);

  const handleNavigateDomain = (domain: string, category: MediaType | 'portal' = 'portal') => {
    setCurrentDomain(domain);
    setInputUrl(domain);
    setActiveCategory(category);
    navigate(`?domain=${encodeURIComponent(domain)}&category=${encodeURIComponent(category)}`, { replace: true });
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 800);
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputUrl.trim()) return;
    
    // Support full URLs
    let urlToNavigate = inputUrl.trim();
    if (!urlToNavigate.startsWith('http://') && !urlToNavigate.startsWith('https://')) {
      urlToNavigate = `https://${urlToNavigate}`;
    }
    
    handleNavigateDomain(urlToNavigate, 'portal');
  };

  const handleReload = () => {
    if (iframeRef.current) {
      setIsLoading(true);
      const src = iframeRef.current.src;
      iframeRef.current.src = '';
      setTimeout(() => {
        if (iframeRef.current) {
          iframeRef.current.src = src;
          setIsLoading(false);
        }
      }, 200);
    }
  };

  const handleFullscreen = () => {
    const c = containerRef.current;
    if (!c) return;
    if (!document.fullscreenElement) {
      c.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  const handleAddPack = () => {
    addPortalPack(activePortalInfo.domain);
    setToastMessage(`Pack complet ${activePortalInfo.name} ajouté (TV Direct, Films, Séries, Radios) !`);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const [isTopBarRetracted, setIsTopBarRetracted] = useState(false);

  const handleSendToApp = (type: MediaType) => {
    const typeTitles: Record<MediaType, string> = {
      live: 'TV en direct',
      movie: 'Films VOD',
      series: 'Séries TV',
      radio: 'Radios Web'
    };
    const cleanHost = activePortalInfo.domain.replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase();
    const item = {
      id: `portal-${cleanHost.replace(/[^a-zA-Z0-9]/g, '-')}-${type}`,
      type,
      title: `${activePortalInfo.name} (${typeTitles[type]})`,
      url: fullUrl,
      group: 'Portails Multimédia',
      category: type === 'radio' ? ('music' as const) : type === 'movie' ? ('cinema' as const) : ('general' as const),
      description: `Accès direct ${typeTitles[type]} depuis le portail ${cleanHost}.`
    };
    addSource(item);

    // Retract address bar & header to maximize viewing space as requested
    setIsTopBarRetracted(true);

    if (type === 'live') {
      navigate(`/tv/${item.id}`);
    } else if (type === 'series') {
      navigate(`/series/${item.id}`);
    } else if (type === 'movie') {
      navigate(`/movies/${item.id}`);
    } else {
      navigate('/radio');
    }
  };

  return (
    <div
      ref={containerRef}
      className={`h-[calc(100vh-4rem)] md:h-screen w-full flex flex-col bg-[#070716] text-white select-none relative overflow-hidden ${
        tvMode ? 'tv-mode' : ''
      }`}
    >
      {/* Retraction toggle floating tab when retracted */}
      {isTopBarRetracted && (
        <button
          type="button"
          onClick={() => setIsTopBarRetracted(false)}
          className="absolute top-3 left-1/2 -translate-x-1/2 z-30 h-9 px-4 rounded-lg bg-[#121218]/95 hover:bg-[#1c1c24] text-white text-xs font-medium shadow-lg border border-white/15 flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap backdrop-blur-md"
          title="Afficher la barre d'adresse"
        >
          <span>Afficher la barre d'adresse</span>
        </button>
      )}

      {/* Top Browser Command Bar (Retractable upwards) */}
      <div
        className={`bg-[#09090d] border-b border-white/[0.08] px-3.5 py-2.5 flex flex-col gap-2.5 z-20 flex-shrink-0 transition-all duration-200 ease-out ${
          isTopBarRetracted
            ? '-translate-y-full opacity-0 pointer-events-none h-0 py-0 overflow-hidden border-0'
            : 'translate-y-0 opacity-100'
        }`}
      >
        <div className="flex items-center justify-between gap-2.5">
          {/* History & Back Controls */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="h-9 w-9 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-300 hover:text-white transition-colors flex items-center justify-center"
              title="Retour à l'accueil"
              aria-label="Retour à l'accueil"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleReload}
              className={`h-9 w-9 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-300 hover:text-white transition-colors flex items-center justify-center ${
                isLoading ? 'text-[#E50914]' : ''
              }`}
              title="Recharger le portail"
              aria-label="Recharger le portail"
            >
              <RotateCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </button>

            <span className="hidden lg:inline-block pl-2 text-xs font-display font-semibold text-zinc-300 whitespace-nowrap">
              Navigateur
            </span>
          </div>

          {/* Interactive URL Input Bar */}
          <form onSubmit={handleUrlSubmit} className="flex-1 max-w-2xl relative">
            <div className="relative flex items-center">
              <Globe className="absolute left-3 w-4 h-4 text-zinc-500 pointer-events-none" />
              <input
                type="text"
                value={inputUrl}
                onChange={(e) => setInputUrl(e.target.value)}
                placeholder="Entrez une URL (ex: voltop.net, vavoo.top...)"
                className="w-full h-9 pl-9 pr-20 rounded-lg bg-[#121218] border border-white/[0.1] text-white placeholder-zinc-500 text-xs md:text-sm font-mono focus:border-[#E50914] outline-none transition-colors"
              />
              <button
                type="submit"
                className="absolute right-1 h-7 px-3 rounded-md bg-[#E50914] hover:bg-[#F40612] text-white text-xs font-semibold transition-colors"
              >
                Aller
              </button>
            </div>
          </form>

          {/* Action buttons */}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <button
              type="button"
              onClick={() => setProxyHttpsMode((prev) => !prev)}
              className={`h-9 px-3 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium border whitespace-nowrap ${
                proxyHttpsMode || isHttpTarget
                  ? 'bg-emerald-950/60 border-emerald-500/35 text-emerald-300'
                  : 'bg-white/[0.04] border-white/[0.08] text-zinc-300 hover:text-white hover:bg-white/[0.08]'
              }`}
              title="Relayer la page et ses flux vidéo HTTP via le proxy HTTPS serveur"
            >
              <Lock className={`w-3.5 h-3.5 ${proxyHttpsMode || isHttpTarget ? 'text-emerald-400' : 'text-zinc-400'}`} />
              <span className="hidden sm:inline">
                {isHttpTarget ? 'Proxy (auto)' : proxyHttpsMode ? 'Proxy HTTPS' : 'Proxy'}
              </span>
            </button>

            <button
              type="button"
              onClick={toggleVPN}
              className={`h-9 px-3 rounded-lg transition-colors flex items-center gap-1.5 text-xs font-medium border whitespace-nowrap ${
                vpnEnabled
                  ? 'bg-emerald-950/60 border-emerald-500/35 text-emerald-300'
                  : 'bg-white/[0.04] border-white/[0.08] text-zinc-300 hover:text-white hover:bg-white/[0.08]'
              }`}
              title="Activer ou désactiver le bouclier VPN Suisse"
            >
              <Shield className={`w-3.5 h-3.5 ${vpnEnabled ? 'text-emerald-400' : 'text-zinc-400'}`} />
              <span className="hidden sm:inline">
                {vpnEnabled ? `${vpnServer.flag} VPN` : 'VPN'}
              </span>
            </button>

            <button
              type="button"
              onClick={handleAddPack}
              className="hidden sm:flex items-center gap-1.5 h-9 px-3 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-white text-xs font-medium transition-colors whitespace-nowrap"
              title="Installer ce domaine dans les 4 catégories"
            >
              <Layers className="w-3.5 h-3.5 text-zinc-300" />
              <span>Ajouter pack</span>
            </button>

            <button
              type="button"
              onClick={handleFullscreen}
              className="h-9 w-9 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-300 hover:text-white transition-colors flex items-center justify-center"
              title="Plein écran"
              aria-label="Plein écran"
            >
              <Maximize2 className="w-4 h-4" />
            </button>

            <a
              href={fullUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 w-9 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-300 hover:text-white transition-colors flex items-center justify-center"
              title="Ouvrir dans un nouvel onglet"
              aria-label="Ouvrir dans un nouvel onglet"
            >
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>

        {/* 2nd Row: Quick Domain Switchers + Category Shortcuts */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
            <span className="text-xs text-zinc-500 mr-1 hidden sm:inline shrink-0">
              Miroirs
            </span>
            {PORTAL_LIST.map((p) => {
              const isActive = fullUrl.includes(p.domain);
              return (
                <button
                  key={p.domain}
                  type="button"
                  onClick={() => handleNavigateDomain(p.domain, activeCategory)}
                  className={`h-7 px-2.5 rounded-md text-xs font-mono font-medium transition-colors whitespace-nowrap border shrink-0 ${
                    isActive
                      ? 'bg-white text-black border-white font-semibold'
                      : 'bg-white/[0.03] hover:bg-white/[0.08] text-zinc-400 hover:text-white border-white/[0.07]'
                  }`}
                  title={`${p.name} (${p.domain})`}
                >
                  {p.domain}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none py-0.5">
            <span className="text-xs text-zinc-500 mr-1 hidden md:inline shrink-0">
              Ouvrir dans
            </span>
            {[
              { type: 'live' as MediaType, icon: Tv, label: 'TV' },
              { type: 'movie' as MediaType, icon: Film, label: 'Films' },
              { type: 'series' as MediaType, icon: Tv2, label: 'Séries' },
              { type: 'radio' as MediaType, icon: Radio, label: 'Radios' }
            ].map(({ type, icon: Icon, label }) => (
              <button
                key={type}
                type="button"
                onClick={() => handleSendToApp(type)}
                className="h-7 px-2.5 rounded-md bg-white/[0.03] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-300 hover:text-white text-xs font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
              >
                <Icon className="w-3.5 h-3.5 text-zinc-400" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div className="absolute top-24 right-4 z-40 px-4 py-2.5 rounded-xl bg-[#0e0e13] border border-emerald-500/40 text-emerald-300 text-xs flex items-center gap-2 shadow-xl animate-fade-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 flex-shrink-0" />
          <span className="font-medium">{toastMessage}</span>
        </div>
      )}

      {/* DNS Diagnostic & Help Modal */}
      {showDnsHelp && (
        <DnsHelpModal
          onClose={() => setShowDnsHelp(false)}
          onReload={handleReload}
          handleNavigateDomain={handleNavigateDomain}
        />
      )}

      {/* Main Interactive Browser Viewport */}
      <div className="flex-1 w-full h-full relative bg-black flex flex-col overflow-hidden">
        {isLoading && (
          <div className="absolute top-0 left-0 right-0 h-0.5 bg-[#E50914] z-30" />
        )}

        {/* Compact Portal Status Line */}
        <div className="bg-[#0c0c10] px-4 py-1.5 flex items-center justify-between gap-3 text-xs border-b border-white/[0.06] text-zinc-400">
          <div className="flex items-center gap-2 min-w-0 truncate">
            <span className="text-zinc-200 font-mono font-medium shrink-0">{activePortalInfo.domain}</span>
            <span aria-hidden="true" className="text-zinc-700">·</span>
            <span className="truncate">
              {isHttpTarget || proxyHttpsMode
                ? 'Proxy HTTPS actif — flux HTTP internes chiffrés automatiquement'
                : activePortalInfo.desc}
            </span>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            {!isHttpTarget && (
              <button
                type="button"
                onClick={() => setProxyHttpsMode((prev) => !prev)}
                className={`font-medium flex items-center gap-1 transition-colors whitespace-nowrap ${
                  proxyHttpsMode ? 'text-emerald-400 hover:text-emerald-300' : 'text-cyan-400 hover:text-cyan-300'
                }`}
              >
                <Lock className="w-3 h-3" />
                <span>{proxyHttpsMode ? 'Revenir en direct' : 'Flux HTTP bloqué ? Activer Proxy HTTPS'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setShowDnsHelp(true)}
              className="text-amber-400 hover:text-amber-300 font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Aide DNS</span>
            </button>
          </div>
        </div>

        {/* Full-Feature Web Viewframe */}
        <iframe
          ref={iframeRef}
          key={`${fullUrl}-${proxyHttpsMode ? 'proxy' : 'direct'}`}
          src={iframeSrc}
          className="w-full flex-1 border-0 bg-black min-h-0"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write; display-capture"
          allowFullScreen
          title={`Portail ${activePortalInfo.name}`}
        />
      </div>
    </div>
  );
}

export default PortalBrowser;
