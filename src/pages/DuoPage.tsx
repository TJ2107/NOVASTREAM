import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Tv,
  Smartphone,
  Layers,
  BookOpen,
  ArrowLeft,
  Copy,
  Check,
  RotateCcw,
  Users,
  RefreshCw
} from 'lucide-react';
import { useDuoStore } from '../store/useDuoStore';
import { useWatchPartyStore } from '../store/useWatchPartyStore';
import { DuoTVDisplay } from '../components/duo/DuoTVDisplay';
import { DuoRemoteControl } from '../components/duo/DuoRemoteControl';
import { WatchPartyModal } from '../components/duo/WatchPartyModal';

export function DuoPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const searchParams = useMemo(() => new URLSearchParams(location.search), [location.search]);
  const {
    pairingCode,
    isPaired,
    isCloudConnected,
    transferLogs,
    pairWithCode,
    generatePairingCode,
    startCloudDuoSync
  } = useDuoStore();

  const { joinRoom } = useWatchPartyStore();

  const [activeTab, setActiveTab] = useState<'split' | 'phone' | 'tv' | 'guide'>(
    (searchParams.get('tab') as 'split' | 'phone' | 'tv' | 'guide') || 'split'
  );
  const [copiedLink, setCopiedLink] = useState(false);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [joinFeedback, setJoinFeedback] = useState<string | null>(null);
  const [showWatchParty, setShowWatchParty] = useState(false);

  useEffect(() => {
    const unsub = startCloudDuoSync();
    return () => unsub();
  }, [startCloudDuoSync]);

  useEffect(() => {
    const pairQuery = searchParams.get('pair');
    if (pairQuery) {
      pairWithCode(pairQuery);
    }
    const roomQuery = searchParams.get('room');
    if (roomQuery) {
      joinRoom(roomQuery);
      setShowWatchParty(true);
    }
  }, [location.search, pairWithCode, joinRoom]);

  useEffect(() => {
    if (activeTab === 'split' && !isPaired) {
      pairWithCode(pairingCode);
    }
  }, [activeTab, isPaired, pairingCode, pairWithCode]);

  const handleJoinByCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    const ok = pairWithCode(joinCodeInput.trim());
    if (ok) {
      setJoinCodeInput('');
      setJoinFeedback('Connecté à l’écran TV en temps réel');
      setTimeout(() => setJoinFeedback(null), 2500);
    } else {
      setJoinFeedback('Code invalide (6 chiffres requis)');
      setTimeout(() => setJoinFeedback(null), 2500);
    }
  };

  const handleCopyPairLink = () => {
    const link = `${window.location.origin}/duo?pair=${pairingCode}&tab=phone`;
    navigator.clipboard?.writeText(link);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const modeTabs = [
    {
      id: 'split' as const,
      label: 'Simulateur Duo',
      sub: 'Double écran interactif',
      icon: Layers,
      accent: 'text-cyan-400',
      activeBg: 'bg-cyan-500/20 border-cyan-400/50 text-cyan-300'
    },
    {
      id: 'phone' as const,
      label: 'Mode Téléphone',
      sub: 'Télécommande pilote',
      icon: Smartphone,
      accent: 'text-purple-400',
      activeBg: 'bg-purple-500/20 border-purple-400/50 text-purple-300'
    },
    {
      id: 'tv' as const,
      label: 'Mode Écran TV',
      sub: 'Grand écran salon',
      icon: Tv,
      accent: 'text-indigo-400',
      activeBg: 'bg-indigo-500/20 border-indigo-400/50 text-indigo-300'
    },
    {
      id: 'guide' as const,
      label: 'Guide & Astuces',
      sub: 'Tutoriel continuité',
      icon: BookOpen,
      accent: 'text-amber-400',
      activeBg: 'bg-amber-500/20 border-amber-400/50 text-amber-300'
    }
  ];

  return (
    <div className="px-3.5 py-5 sm:px-6 md:px-8 md:py-8 pb-28 md:pb-16 max-w-7xl mx-auto space-y-5 md:space-y-7 select-none">
      {/* Structured Back-to-Menu Navigation Bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="h-9 sm:h-10 px-3.5 sm:px-4 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.12] hover:border-white/[0.22] text-zinc-100 hover:text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap shadow-sm"
        >
          <ArrowLeft className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>Retour au menu</span>
        </button>

        <div className="flex items-center gap-2 text-xs font-mono">
          {isCloudConnected && (
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-cyan-950/70 border border-cyan-500/30 text-cyan-300 text-[10px]">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
              Cloud temps réel
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-mono border ${
              isPaired
                ? 'bg-emerald-950/70 border-emerald-500/30 text-emerald-300'
                : 'bg-amber-950/70 border-amber-500/30 text-amber-300'
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${isPaired ? 'bg-emerald-400' : 'bg-amber-400'}`} />
            <span className="hidden sm:inline">
              {isPaired ? 'Liaison Duo active' : 'En attente'}
            </span>
            <span className="sm:hidden">{isPaired ? 'Connecté' : 'Attente'}</span>
          </span>
        </div>
      </div>

      {/* Hero Header */}
      <header className="relative rounded-2xl sm:rounded-3xl overflow-hidden glass-strong border border-indigo-500/30 p-4 sm:p-6 md:p-8 shadow-2xl">
        <div className="absolute inset-0 bg-gradient-to-br from-indigo-950/45 via-[#0b0b24]/65 to-purple-950/35 pointer-events-none" />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div className="space-y-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-red-950/80 border border-red-500/40 text-[10px] font-bold text-red-300 font-mono">
                <span className="w-2 h-2 rounded-full bg-[#E50914]" />
                NOVASTREAM DUO · CONTINUITÉ
              </span>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-mono border ${
                  isPaired
                    ? 'bg-emerald-950/70 border-emerald-500/30 text-emerald-300'
                    : 'bg-amber-950/70 border-amber-500/30 text-amber-300'
                }`}
              >
                <span className={`w-1.5 h-1.5 rounded-full ${isPaired ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                {isPaired ? 'Liaison synchronisée' : 'En attente de connexion'}
              </span>
            </div>

            <h1 className="font-display text-xl sm:text-2xl md:text-3xl font-black text-white tracking-tight">
              Regardez ensemble, sur tous vos écrans
            </h1>

            <p className="text-xs sm:text-sm text-zinc-300 leading-relaxed">
              Pilotez votre téléviseur depuis un vrai smartphone à distance via le code à 6 chiffres, reprenez un flux en un geste ou invitez vos proches en Watch Party.
            </p>
          </div>

          {/* Primary Actions & Pairing Code Box */}
          <div className="flex flex-col items-stretch gap-2.5 shrink-0 w-full lg:w-[320px]">
            <button
              type="button"
              onClick={() => setShowWatchParty(true)}
              className="h-10 px-4 rounded-xl bg-gradient-to-r from-cyan-500 via-indigo-600 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-lg shadow-indigo-950/50 transition active:scale-95 whitespace-nowrap"
            >
              <Users className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Watch Party avec amis</span>
            </button>

            <div className="flex items-center gap-2">
              <div className="flex-1 h-10 px-3 rounded-xl bg-black/55 border border-white/15 flex items-center justify-between gap-2 text-xs font-mono">
                <span className="text-white/50">Code :</span>
                <span className="text-cyan-300 font-bold tracking-wider">{pairingCode}</span>
              </div>

              <button
                type="button"
                onClick={handleCopyPairLink}
                className="h-10 w-10 sm:w-auto sm:px-3 rounded-xl glass hover:bg-white/10 border border-white/10 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition shrink-0"
                title="Copier le lien d'appairage"
                aria-label="Copier le lien d'appairage"
              >
                {copiedLink ? (
                  <Check className="w-4 h-4 text-emerald-400" />
                ) : (
                  <Copy className="w-4 h-4 text-cyan-400" />
                )}
                <span className="hidden sm:inline lg:hidden">{copiedLink ? 'Copié' : 'Copier'}</span>
              </button>

              <button
                type="button"
                onClick={() => generatePairingCode()}
                className="h-10 w-10 rounded-xl glass hover:bg-white/10 border border-white/10 text-white/75 hover:text-white flex items-center justify-center transition shrink-0"
                title="Générer un nouveau code"
                aria-label="Générer un nouveau code"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleJoinByCode} className="flex items-center gap-2">
              <input
                type="text"
                value={joinCodeInput}
                onChange={(e) => setJoinCodeInput(e.target.value)}
                placeholder="Rejoindre un code TV (ex: 582-419)"
                maxLength={7}
                className="flex-1 h-9 px-3 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white placeholder-white/40 outline-none focus:border-cyan-400 min-w-0"
              />
              <button
                type="submit"
                className="h-9 px-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold transition shrink-0"
              >
                Relier
              </button>
            </form>
            {joinFeedback && (
              <p className="text-[11px] text-cyan-300 font-mono">{joinFeedback}</p>
            )}
          </div>
        </div>
      </header>

      {/* 4 Modes Tab Bar */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <span className="text-[11px] font-bold uppercase tracking-wider text-white/55">
            Modes & Affichages Duo
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 w-full">
          {modeTabs.map(({ id, label, sub, icon: Icon, accent, activeBg }) => {
            const isActive = activeTab === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setActiveTab(id)}
                className={`group p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl text-left transition-all duration-150 flex items-center gap-2.5 sm:gap-3 border min-w-0 ${
                  isActive
                    ? 'bg-gradient-to-br from-indigo-900/60 via-purple-900/40 to-black/80 border-indigo-400/75 shadow-lg shadow-indigo-950/50'
                    : 'glass hover:bg-white/[0.08] border-white/10 hover:border-white/20'
                }`}
              >
                <div
                  className={`w-9 h-9 sm:w-10 sm:h-10 rounded-xl flex items-center justify-center shrink-0 border transition-transform group-hover:scale-105 ${
                    isActive ? activeBg : `bg-white/5 border-white/10 ${accent}`
                  }`}
                >
                  <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <span
                    className={`text-xs sm:text-sm font-extrabold truncate block ${
                      isActive ? 'text-white' : 'text-white/85 group-hover:text-white'
                    }`}
                  >
                    {label}
                  </span>
                  <span className="text-[10px] text-white/50 block truncate">{sub}</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* TAB 1: DUO SPLIT SCREEN SIMULATOR */}
      {activeTab === 'split' && (
        <section className="space-y-4 sm:space-y-5">
          <div className="p-3 sm:p-4 rounded-xl sm:rounded-2xl bg-indigo-950/35 border border-indigo-500/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
            <p className="text-white/80 leading-relaxed">
              <strong className="text-white">Simulateur interactif :</strong> Pilotez la télévision ci-dessous depuis la télécommande mobile, ou lancez une Watch Party avec vos amis.
            </p>
            <button
              type="button"
              onClick={() => setShowWatchParty(true)}
              className="h-9 px-3.5 rounded-xl bg-cyan-500/20 border border-cyan-400/40 text-cyan-300 font-mono text-xs font-bold hover:bg-cyan-500/30 transition flex items-center gap-1.5 shrink-0 w-full sm:w-auto justify-center"
            >
              <Users className="w-3.5 h-3.5" />
              <span>Ouvrir Watch Party</span>
            </button>
          </div>

          {/* On portrait phone: TV Display first (order-1), Remote below (order-2).
              On tablet (md) & desktop (lg/xl): Remote left (md:order-1), TV Display right (md:order-2). */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-7 items-start">
            <div className="order-2 md:order-1 md:col-span-5 lg:col-span-4 flex flex-col items-center">
              <div className="mb-2 text-center">
                <span className="text-[11px] uppercase font-extrabold tracking-wider text-cyan-400 flex items-center gap-1.5 justify-center">
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Téléphone Pilote</span>
                </span>
                <p className="text-[10.5px] text-white/50">Contrôle instantané du téléviseur</p>
              </div>
              <DuoRemoteControl />
            </div>

            <div className="order-1 md:order-2 md:col-span-7 lg:col-span-8 flex flex-col min-w-0">
              <div className="mb-2 flex items-center justify-between gap-2">
                <span className="text-[11px] uppercase font-extrabold tracking-wider text-indigo-400 flex items-center gap-1.5">
                  <Tv className="w-3.5 h-3.5" />
                  <span>Télévision du Salon</span>
                </span>
                <span className="text-[10.5px] text-white/50 hidden sm:inline">Récepteur synchronisé en direct</span>
              </div>
              <DuoTVDisplay />
            </div>
          </div>
        </section>
      )}

      {/* TAB 2: PHONE REMOTE ONLY */}
      {activeTab === 'phone' && (
        <section className="flex flex-col items-center justify-center py-2 sm:py-4 space-y-5">
          <div className="text-center max-w-md space-y-1 px-2">
            <h2 className="text-lg sm:text-2xl font-black text-white">Télécommande Mobile</h2>
            <p className="text-xs text-white/60">
              Contrôlez votre téléviseur à distance. Chaque action est transmise en temps réel.
            </p>
          </div>
          <DuoRemoteControl />
        </section>
      )}

      {/* TAB 3: TV RECEIVER ONLY */}
      {activeTab === 'tv' && (
        <section className="space-y-3 sm:space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-white">Écran Téléviseur Plein Format</h2>
              <p className="text-xs text-white/55">
                Laissez cet écran ouvert sur votre TV ou écran secondaire.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('split')}
              className="h-9 px-3.5 rounded-xl glass hover:bg-white/10 text-xs font-semibold text-white/85 self-start sm:self-auto"
            >
              Afficher aussi la télécommande
            </button>
          </div>
          <DuoTVDisplay fullScreenPage />
        </section>
      )}

      {/* TAB 4: GUIDE */}
      {activeTab === 'guide' && (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 sm:gap-5">
          <div className="glass-strong rounded-2xl sm:rounded-3xl p-5 border border-white/10 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-cyan-600/20 border border-cyan-400/40 flex items-center justify-center text-cyan-400 font-black text-base">
              1
            </div>
            <h3 className="text-sm sm:text-base font-bold text-white">Démarrez sur le téléphone</h3>
            <p className="text-xs text-white/65 leading-relaxed">
              Lancez une chaîne TV en direct ou un portail web sur votre mobile. Votre progression exacte est conservée à la seconde près.
            </p>
          </div>

          <div className="glass-strong rounded-2xl sm:rounded-3xl p-5 border border-white/10 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/20 border border-indigo-400/40 flex items-center justify-center text-indigo-400 font-black text-base">
              2
            </div>
            <h3 className="text-sm sm:text-base font-bold text-white">Passez sur la télé en 1 geste</h3>
            <p className="text-xs text-white/65 leading-relaxed">
              Appuyez sur « Duo TV » ou saisissez le code à 6 chiffres : le flux bascule immédiatement sur grand écran sans interruption.
            </p>
          </div>

          <div className="glass-strong rounded-2xl sm:rounded-3xl p-5 border border-white/10 space-y-2.5">
            <div className="w-10 h-10 rounded-xl bg-purple-600/20 border border-purple-400/40 flex items-center justify-center text-purple-400 font-black text-base">
              3
            </div>
            <h3 className="text-sm sm:text-base font-bold text-white">Watch Party avec vos amis</h3>
            <p className="text-xs text-white/65 leading-relaxed">
              Partagez votre salon, discutez dans le chat en direct et envoyez vos réactions en temps réel depuis téléphone, tablette ou ordinateur.
            </p>
          </div>
        </section>
      )}

      {/* Transfer History Logs Section */}
      <section className="glass-strong rounded-2xl sm:rounded-3xl p-4 sm:p-6 border border-white/10 space-y-3">
        <h3 className="text-sm sm:text-base font-bold text-white flex items-center gap-2">
          <RotateCcw className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>Journal des continuités d'écran Duo</span>
        </h3>

        {transferLogs.length === 0 ? (
          <div className="p-4 rounded-xl sm:rounded-2xl bg-black/30 border border-white/5 text-center text-xs text-white/45">
            Aucun transfert récent. Utilisez « Reprendre ici » ou « Chaînes & Flux » pour tester la continuité.
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {transferLogs.map((log) => (
              <div key={log.id} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className="text-sm sm:text-base shrink-0">
                    {log.from === 'phone' ? '📲 ➔ 📺' : '📺 ➔ 📲'}
                  </span>
                  <div className="min-w-0">
                    <span className="font-bold text-white block truncate">{log.title}</span>
                    <span className="text-[10px] text-white/50 block truncate">
                      {log.from === 'phone' ? 'Transféré du téléphone vers la télé' : 'Repris sur le téléphone'}
                    </span>
                  </div>
                </div>
                <span className="text-[10px] font-mono text-cyan-300 shrink-0">{log.timeFormatted}</span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Watch Party Modal */}
      {showWatchParty && (
        <WatchPartyModal isOpen={showWatchParty} onClose={() => setShowWatchParty(false)} />
      )}
    </div>
  );
}

export default DuoPage;
