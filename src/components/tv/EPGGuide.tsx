import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Clock,
  Play,
  Calendar,
  Tv,
  Search,
  CheckCircle2,
  X,
  Upload,
  Globe,
  Trash2,
  RefreshCw,
  List,
  Columns,
  Bell,
  BellRing,
  Check
} from 'lucide-react';
import { type MediaItem } from '../../store/useAppStore';
import { ChannelIcon } from './ChannelIcon';
import { useEPGReminderStore } from '../../store/useEPGReminderStore';
import { EPGRemindersListModal } from './EPGReminderModal';
import {
  loadXmltvGuide,
  saveXmltvGuide,
  clearXmltvGuide,
  parseXmltvText,
  matchChannelToXmltvId,
  type XmltvGuideStore
} from '../../services/xmltvService';

interface EPGProgram {
  id: string;
  channelId: string;
  title: string;
  category: string;
  start: Date;
  end: Date;
  synopsis: string;
  rating?: string;
}

interface EPGGuideProps {
  channels: MediaItem[];
  onSelectChannel: (channel: MediaItem) => void;
}

// Generate realistic daily schedules aligned with current date & time
function generateProgramsForChannel(channel: MediaItem, baseDate: Date): EPGProgram[] {
  const isRtnc = channel.id.includes('rtnc') || channel.title.toLowerCase().includes('rtnc');
  const isTeleCongo =
    channel.id.includes('telecongo') ||
    channel.title.toLowerCase().includes('télé congo') ||
    channel.title.toLowerCase().includes('tele congo');
  const isNews = channel.category === 'news' || channel.group?.toLowerCase().includes('actu');
  const isSport = channel.category === 'sport' || channel.group?.toLowerCase().includes('sport');
  const isCinema = channel.category === 'cinema' || channel.group?.toLowerCase().includes('ciné');
  const isMusic = channel.category === 'music' || channel.group?.toLowerCase().includes('musi');

  const programsTemplate = isRtnc
    ? [
        { title: 'Matinale RTNC : Kinshasa Réveil', durationMin: 180, category: 'Information', synopsis: 'Actualités nationales de la RDC, météo, revue des journaux kinois et invités en direct de Kinshasa.' },
        { title: 'Journal Télévisé en Langues Nationales', durationMin: 120, category: 'Journal', synopsis: "Édition spéciale d'informations en Lingala, Swahili, Kikongo et Tshiluba." },
        { title: 'Le Grand Journal de 13 Heures', durationMin: 90, category: 'Journal', synopsis: "Le tour complet de l'actualité politique, économique et provinciale en RDC." },
        { title: 'Karibu Variétés & Culture Congolaise', durationMin: 150, category: 'Culture', synopsis: 'Musique congolaise, découverte des talents, artistes et patrimoine culturel des provinces.' },
        { title: 'Débat Citoyen & Institutions', durationMin: 120, category: 'Politique', synopsis: "Analyses des grands dossiers de la République et interventions d'experts." },
        { title: 'Le Grand Journal Télévisé de 20h', durationMin: 60, category: 'Journal', synopsis: 'La grande édition nationale d’information présentée en direct depuis la Cité de la Voix du Peuple.' },
        { title: 'Émission Spéciale & Grand Forum', durationMin: 120, category: 'Talk-Show', synopsis: 'Entretiens exclusifs, dossiers parlementaires et développement économique.' },
        { title: 'Nuit Congolaise & Rumba Nostalgie', durationMin: 360, category: 'Divertissement', synopsis: 'Concerts d’anthologie des grands maîtres de la rumba et rediffusions des grands magazines.' }
      ]
    : isTeleCongo
    ? [
        { title: 'Brazzaville Matin & Réveil du Congo', durationMin: 180, category: 'Matinale', synopsis: 'Actualités du matin en République du Congo, revue de la presse brazzavilloise et météo.' },
        { title: 'Journal Télévisé en Langues (Kituba & Lingala)', durationMin: 120, category: 'Information', synopsis: "Flashs d'information et reportages de proximité dans les départements." },
        { title: 'Le Journal de 13 Heures Télé Congo', durationMin: 90, category: 'Journal', synopsis: "Toute l'actualité nationale et internationale en direct du plateau de Télé Congo." },
        { title: "Congo Terre d'Avenir & Écologie", durationMin: 150, category: 'Magazine', synopsis: 'Protection du Bassin du Congo, agriculture et développement durable.' },
        { title: 'Magazine des Arts & Rumba Congolaise', durationMin: 120, category: 'Culture', synopsis: 'Rencontres avec les orchestres et artistes de Brazzaville et Pointe-Noire.' },
        { title: 'Le Journal Télévisé de 20 Heures', durationMin: 60, category: 'Journal', synopsis: "L'édition reine de l'information de la République du Congo en direct." },
        { title: 'La Grande Soirée de Télé Congo', durationMin: 120, category: 'Société', synopsis: "Grand format d'investigation et débat en direct avec les acteurs congolais." },
        { title: 'Télé Congo Nuit & Archives Historiques', durationMin: 360, category: 'Archives', synopsis: 'Rétrospectives des grandes heures de la télévision congolaise et musique douce.' }
      ]
    : isNews
    ? [
        { title: 'La Matinale Info Direct', durationMin: 180, category: 'Information', synopsis: 'Le tour complet des actualités du matin, météo, revue de presse et invités en direct.' },
        { title: "L'Édition de 09h : En Direct", durationMin: 120, category: 'Économie & Monde', synopsis: 'Analyse des marchés et dossiers internationaux avec nos correspondants.' },
        { title: 'Le Grand Journal de Midi', durationMin: 90, category: 'Journal', synopsis: "Toute l'actualité nationale et internationale en direct avec reportages exclusifs." },
        { title: 'Grand Reportage & Débat', durationMin: 150, category: 'Magazine', synopsis: 'Immersion au cœur des enjeux géopolitiques et sociétaux contemporains.' },
        { title: "Focus 18h : L'Heure des Experts", durationMin: 120, category: 'Débat', synopsis: 'Débats contradictoires et décryptage des événements majeurs de la journée.' },
        { title: 'Le Journal de 20 Heures', durationMin: 60, category: 'Journal', synopsis: "La grande session d'information du soir présentée en direct." },
        { title: 'Le Grand Débat du Soir', durationMin: 120, category: 'Talk-Show', synopsis: 'Invités politiques, intellectuels et acteurs du monde culturel.' },
        { title: "Nuit de l'Info & Rediffusion", durationMin: 240, category: 'Continu', synopsis: "Rétrospective des temps forts de la journée et flashs d'information nocturnes." },
        { title: "L'Aurore : Premières Nouvelles", durationMin: 120, category: 'Matinale', synopsis: 'Réveil en information pour les lève-tôt.' }
      ]
    : isSport
    ? [
        { title: 'Sport Matin : Rétrospective', durationMin: 180, category: 'Mag Sport', synopsis: 'Résultats de la nuit, classements mondiaux et résumé des grandes compétitions.' },
        { title: 'Direct : Entraînements & Essais', durationMin: 120, category: 'Direct', synopsis: "Suivi exclusif des séances d'entraînement et qualifications." },
        { title: 'Le Club Omnisports', durationMin: 90, category: 'Magazine', synopsis: 'Focus sur les disciplines extrêmes, sports mécaniques et athlétisme.' },
        { title: 'Grand Format : Champions du Monde', durationMin: 150, category: 'Documentaire', synopsis: "Portraits intimes des plus grands athlètes de l'histoire contemporaine." },
        { title: 'Avant-Match & Palettes Tactiques', durationMin: 120, category: 'Analyses', synopsis: "Décryptage tactique et interviews d'avant-rencontre par nos consultants." },
        { title: 'Le Grand Live Omnisports', durationMin: 120, category: 'Direct', synopsis: 'Diffusion en haute définition des rencontres du jour.' },
        { title: "L'After Sport : Débrief & Conférences", durationMin: 120, category: 'Débrief', synopsis: 'Réactions à chaud, conférences de presse et analyses des scores.' },
        { title: 'Nuit Sportive : Grands Moments', durationMin: 300, category: 'Archives', synopsis: 'Les matchs mythiques et records légendaires en rediffusion intégrale.' }
      ]
    : isMusic
    ? [
        { title: 'Morning Wake-Up Hits', durationMin: 180, category: 'Clips', synopsis: 'Réveil en musique avec les meilleurs clips pop, rap et électro du moment.' },
        { title: 'Top 50 & Classements Mondiaux', durationMin: 120, category: 'Classement', synopsis: 'Les morceaux les plus streamés et écoutés sur la planète cette semaine.' },
        { title: 'Midi Mix : Pop, Soul & R&B', durationMin: 90, category: 'Variétés', synopsis: 'Sélection musicale rythmée pour accompagner la pause déjeuner.' },
        { title: 'Session Live & Concerts Exclusifs', durationMin: 150, category: 'Live', synopsis: 'Captations de festivals internationaux, live acoustiques et scènes mythiques.' },
        { title: 'Urban Zone & Hip-Hop Culture', durationMin: 120, category: 'Urbain', synopsis: 'Le meilleur du rap français, trap, rap US et culture streetwear.' },
        { title: 'La Grande Soirée DJ Sets & Electro', durationMin: 140, category: 'Électro', synopsis: 'Mixes des plus grands DJ mondiaux en direct des clubs et festivals.' },
        { title: 'Clubbing & Dancefloor Night', durationMin: 120, category: 'Club', synopsis: "Ambiance festive non-stop jusqu'au bout de la nuit." },
        { title: 'Chill Out & Downtempo Afterhours', durationMin: 280, category: 'Chill', synopsis: 'Sélection relaxante, lo-fi beats et sons ambient pour la nuit.' }
      ]
    : isCinema
    ? [
        { title: "Courts-Métrages d'Auteur", durationMin: 120, category: 'Cinéma', synopsis: 'Sélection des pépites primées dans les festivals internationaux.' },
        { title: 'Ciné-Club Classique', durationMin: 150, category: 'Rétro', synopsis: 'Les chefs-d’œuvre intemporels du 7ème art restaurés en haute définition.' },
        { title: "Dans les Coulisses d'Hollywood", durationMin: 90, category: 'Making-of', synopsis: 'Secrets de tournage, effets spéciaux et interviews des réalisateurs cultes.' },
        { title: 'Film Jeunesse & Animation', durationMin: 120, category: 'Animation', synopsis: 'Univers fantastiques et aventures animées pour toute la famille.' },
        { title: "Thriller d'Après-Midi", durationMin: 120, category: 'Suspense', synopsis: 'Intrigues policières et enquêtes haletantes.' },
        { title: 'Le Grand Film du Soir (Prime)', durationMin: 140, category: 'Long-métrage', synopsis: 'Blockbuster ou film primé inédit diffusé en version masterisée.' },
        { title: 'Cinéma de Minuit : Frissons', durationMin: 120, category: 'Horreur / SF', synopsis: 'Séance nocturne dédiée aux amateurs de sensations fortes et de science-fiction.' },
        { title: 'Nuit Indie & Films Expérimentaux', durationMin: 340, category: 'Indépendant', synopsis: 'Créations audacieuses et avant-garde cinématographique.' }
      ]
    : [
        { title: 'Éveil Découverte & Nature', durationMin: 180, category: 'Documentaire', synopsis: 'Exploration des plus beaux sanctuaires naturels de la planète.' },
        { title: 'Tendances & Innovations', durationMin: 120, category: 'Technologie', synopsis: 'Les nouvelles technologies qui transforment notre quotidien.' },
        { title: 'Midi Magazine : Cuisine & Terroir', durationMin: 90, category: 'Art de vivre', synopsis: 'Voyage gastronomique à la rencontre des producteurs locaux.' },
        { title: 'Odyssée des Civilisations', durationMin: 150, category: 'Histoire', synopsis: 'Reconstitution des grands empires et fouilles archéologiques majeures.' },
        { title: 'Planète Sciences', durationMin: 120, category: 'Science', synopsis: "Les mystères de l'univers et explorations spatiales récentes." },
        { title: 'La Grande Soirée Documentaire', durationMin: 120, category: 'Prime', synopsis: 'Investigation approfondie sur les grands défis du XXIe siècle.' },
        { title: 'Culture & Musiques du Monde', durationMin: 120, category: 'Concert', synopsis: 'Captations de concerts symphoniques et festivals du monde.' },
        { title: 'Nuit Zen : Sons de la Nature', durationMin: 300, category: 'Ambiance', synopsis: 'Paysages contemplatifs 4K et ambiance sonore relaxante.' }
      ];

  const programs: EPGProgram[] = [];
  const startOfDay = new Date(baseDate);
  startOfDay.setHours(6, 0, 0, 0);

  let currentCursor = new Date(startOfDay);

  programsTemplate.forEach((tmpl, idx) => {
    const end = new Date(currentCursor.getTime() + tmpl.durationMin * 60 * 1000);
    programs.push({
      id: `${channel.id}-prog-${idx}`,
      channelId: channel.id,
      title: tmpl.title,
      category: tmpl.category,
      start: new Date(currentCursor),
      end,
      synopsis: tmpl.synopsis
    });
    currentCursor = end;
  });

  return programs;
}

export function EPGGuide({ channels, onSelectChannel }: EPGGuideProps) {
  const [now, setNow] = useState(new Date());
  const [search, setSearch] = useState('');
  const [selectedProgram, setSelectedProgram] = useState<EPGProgram | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>('Tous');
  const [layoutMode, setLayoutMode] = useState<'list' | 'timeline'>(() =>
    typeof window !== 'undefined' && window.innerWidth < 768 ? 'list' : 'timeline'
  );
  const [xmltvGuide, setXmltvGuide] = useState<XmltvGuideStore | null>(() => loadXmltvGuide());
  const [showXmltvModal, setShowXmltvModal] = useState(false);
  const [showRemindersListModal, setShowRemindersListModal] = useState(false);
  const [xmltvUrl, setXmltvUrl] = useState('');
  const [xmltvLoading, setXmltvLoading] = useState(false);
  const [xmltvError, setXmltvError] = useState<string | null>(null);
  const xmltvFileRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  const { reminders, addReminder, removeReminder, isReminderSet } = useEPGReminderStore();
  const pendingRemindersCount = useMemo(() => {
    const curTime = now.getTime();
    return reminders.filter((r) => !r.triggered && r.endTime > curTime).length;
  }, [reminders, now]);

  const PAGE_SIZE = 25;
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(interval);
  }, []);

  const filteredChannels = useMemo(() => {
    return channels.filter((c) => {
      const matchSearch =
        !search.trim() ||
        c.title.toLowerCase().includes(search.toLowerCase()) ||
        (c.group && c.group.toLowerCase().includes(search.toLowerCase()));
      const matchCat =
        selectedCategory === 'Tous' ||
        (c.group && c.group.toLowerCase().includes(selectedCategory.toLowerCase())) ||
        (c.category && c.category.toLowerCase().includes(selectedCategory.toLowerCase()));
      return matchSearch && matchCat;
    });
  }, [channels, search, selectedCategory]);

  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [search, selectedCategory]);

  const displayedChannels = useMemo(() => {
    return filteredChannels.slice(0, visibleCount);
  }, [filteredChannels, visibleCount]);

  const todayDay = now.toDateString();
  const channelPrograms = useMemo(() => {
    const dict: Record<string, EPGProgram[]> = {};
    const gridStart = new Date(now);
    gridStart.setHours(6, 0, 0, 0);
    const gridEnd = new Date(gridStart.getTime() + 23 * 3600 * 1000);

    displayedChannels.forEach((chan) => {
      const matchedXmlId = matchChannelToXmltvId(chan, xmltvGuide);
      if (matchedXmlId && xmltvGuide?.programsByXmlChannel[matchedXmlId]) {
        const rawList = xmltvGuide.programsByXmlChannel[matchedXmlId]
          .filter((p) => p.endMs > gridStart.getTime() && p.startMs < gridEnd.getTime())
          .map((p) => ({
            id: p.id,
            channelId: chan.id,
            title: p.title,
            category: p.category,
            start: new Date(Math.max(p.startMs, gridStart.getTime())),
            end: new Date(Math.min(p.endMs, gridEnd.getTime())),
            synopsis: p.synopsis
          }));
        if (rawList.length > 0) {
          dict[chan.id] = rawList;
          return;
        }
      }
      dict[chan.id] = generateProgramsForChannel(chan, now);
    });
    return dict;
  }, [displayedChannels, todayDay, xmltvGuide]);

  const handleImportXmltvFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setXmltvError(null);
    setXmltvLoading(true);
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const text = String(ev.target?.result || '');
        const parsed = parseXmltvText(text, file.name);
        saveXmltvGuide(parsed);
        setXmltvGuide(parsed);
        setShowXmltvModal(false);
      } catch (err: any) {
        setXmltvError(err?.message || 'Erreur lors de l’analyse du fichier XMLTV.');
      } finally {
        setXmltvLoading(false);
      }
    };
    reader.onerror = () => {
      setXmltvError('Lecture du fichier impossible.');
      setXmltvLoading(false);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleImportXmltvUrl = async (targetUrl?: string) => {
    const urlToUse = (targetUrl ?? xmltvUrl).trim();
    if (!urlToUse) {
      setXmltvError('Veuillez saisir une URL XMLTV valide (.xml ou .xml.gz).');
      return;
    }
    setXmltvError(null);
    setXmltvLoading(true);
    try {
      const resp = await fetch(`/api/xmltv?url=${encodeURIComponent(urlToUse)}`);
      if (!resp.ok) {
        const msg = await resp.text();
        throw new Error(msg || `Erreur serveur (${resp.status})`);
      }
      const xmlText = await resp.text();
      const parsed = parseXmltvText(xmlText, urlToUse);
      saveXmltvGuide(parsed);
      setXmltvGuide(parsed);
      setShowXmltvModal(false);
    } catch (err: any) {
      setXmltvError(err?.message || 'Impossible de charger ce guide XMLTV.');
    } finally {
      setXmltvLoading(false);
    }
  };

  const hours = useMemo(() => {
    const list: string[] = [];
    for (let h = 6; h <= 28; h++) {
      const displayHour = h % 24;
      list.push(`${displayHour < 10 ? '0' : ''}${displayHour}:00`);
    }
    return list;
  }, []);

  const PIXELS_PER_MINUTE = 4;
  const gridStartHour = 6;

  const currentIndicatorOffset = useMemo(() => {
    const currentMinutesFromStart =
      (now.getHours() < gridStartHour ? now.getHours() + 24 : now.getHours()) * 60 +
      now.getMinutes() -
      gridStartHour * 60;
    return Math.max(0, currentMinutesFromStart * PIXELS_PER_MINUTE);
  }, [now]);

  useEffect(() => {
    if (layoutMode === 'timeline' && scrollContainerRef.current) {
      const targetScroll = Math.max(0, currentIndicatorOffset - 220);
      scrollContainerRef.current.scrollTo({ left: targetScroll, behavior: 'smooth' });
    }
  }, [currentIndicatorOffset, layoutMode]);

  const formatHourMin = (date: Date) => {
    const h = date.getHours();
    const m = date.getMinutes();
    return `${h < 10 ? '0' : ''}${h}:${m < 10 ? '0' : ''}${m}`;
  };

  return (
    <div className="space-y-4 select-none">
      {/* Top Header & Responsive Controls */}
      <div className="flex flex-col gap-4 p-4 sm:p-5 rounded-2xl bg-[#0c0c10] border border-white/[0.08]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
              <h2 className="font-display font-bold text-lg md:text-xl text-white tracking-tight">
                Guide TV en direct (EPG)
              </h2>
              <span className="text-xs font-mono font-semibold text-[#E50914] tabular-nums">
                Direct · {formatHourMin(now)}
              </span>
            </div>
            <p className="text-xs text-zinc-400">
              Horaires, résumés et progression en direct des émissions.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[#07070b] border border-white/[0.08]">
              <button
                type="button"
                onClick={() => setLayoutMode('list')}
                className={`h-9 sm:h-8 px-2.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
                  layoutMode === 'list' ? 'bg-white text-black font-semibold' : 'text-zinc-400 hover:text-white'
                }`}
                title="Vue Programme en cours (optimisée mobile & tablette)"
              >
                <List className="w-3.5 h-3.5" />
                <span>Liste</span>
              </button>
              <button
                type="button"
                onClick={() => setLayoutMode('timeline')}
                className={`h-9 sm:h-8 px-2.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors ${
                  layoutMode === 'timeline' ? 'bg-white text-black font-semibold' : 'text-zinc-400 hover:text-white'
                }`}
                title="Vue Grille horaire complète"
              >
                <Columns className="w-3.5 h-3.5" />
                <span>Grille</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => {
                setXmltvError(null);
                setShowXmltvModal(true);
              }}
              className={`h-10 sm:h-9 px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                xmltvGuide
                  ? 'bg-emerald-500/15 border-emerald-500/35 text-emerald-300 hover:bg-emerald-500/25'
                  : 'bg-white/[0.05] border-white/[0.1] text-zinc-200 hover:text-white hover:bg-white/[0.1]'
              }`}
              title="Importer un guide TV XMLTV réel (.xml ou .xml.gz)"
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              <span>{xmltvGuide ? `XMLTV (${xmltvGuide.channels.length})` : 'XMLTV'}</span>
            </button>

            {/* Program Reminders Modal Trigger */}
            <button
              type="button"
              onClick={() => setShowRemindersListModal(true)}
              className={`h-10 sm:h-9 px-3 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                pendingRemindersCount > 0
                  ? 'bg-red-950/60 border-red-500/40 text-red-200 hover:bg-red-900/60 shadow-sm shadow-red-950'
                  : 'bg-white/[0.05] border-white/[0.1] text-zinc-300 hover:text-white hover:bg-white/[0.1]'
              }`}
              title="Voir et gérer mes rappels d'émissions (alertes 5 min avant le direct)"
            >
              <BellRing className={`w-3.5 h-3.5 shrink-0 ${pendingRemindersCount > 0 ? 'text-[#E50914] animate-pulse' : ''}`} />
              <span>Rappels {pendingRemindersCount > 0 && `(${pendingRemindersCount})`}</span>
            </button>
          </div>
        </div>

        {/* Responsive Search & Category Row */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filtrer chaîne ou émission..."
              className="w-full h-10 pl-10 pr-9 rounded-xl bg-[#07070b] border border-white/[0.08] text-xs sm:text-sm text-white placeholder-zinc-500 focus:border-[#E50914] outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-zinc-400 hover:text-white"
                aria-label="Effacer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="h-10 px-3.5 rounded-xl bg-[#07070b] border border-white/[0.08] text-xs sm:text-sm text-white focus:border-[#E50914] outline-none cursor-pointer sm:w-52"
          >
            <option value="Tous">Toutes catégories</option>
            <option value="Actualités">Actualités</option>
            <option value="Sport">Sport</option>
            <option value="Cinéma">Cinéma</option>
            <option value="Documentaire">Documentaire</option>
          </select>
        </div>
      </div>

      {/* Mode 1: Responsive Agenda / Now & Next Cards (ideal for Mobile & Tablets) */}
      {layoutMode === 'list' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {displayedChannels.map((channel, idx) => {
            const progs = channelPrograms[channel.id] || [];
            const currentIdx = progs.findIndex((p) => now >= p.start && now < p.end);
            const currentProg = currentIdx >= 0 ? progs[currentIdx] : progs[0];
            const nextProg = currentIdx >= 0 && currentIdx + 1 < progs.length ? progs[currentIdx + 1] : null;
            const progressPercent =
              currentProg && now >= currentProg.start && now < currentProg.end
                ? Math.min(
                    100,
                    Math.max(
                      0,
                      ((now.getTime() - currentProg.start.getTime()) /
                        (currentProg.end.getTime() - currentProg.start.getTime())) *
                        100
                    )
                  )
                : 0;

            return (
              <div
                key={channel.id}
                className="rounded-2xl bg-[#0c0c10] border border-white/[0.08] p-4 space-y-3 hover:border-white/[0.16] transition-colors"
              >
                <div className="flex items-center justify-between gap-3">
                  <div
                    onClick={() => onSelectChannel(channel)}
                    className="flex items-center gap-3 min-w-0 flex-1 cursor-pointer"
                  >
                    <span className="font-mono text-xs text-zinc-500 tabular-nums shrink-0">
                      {String(idx + 1).padStart(2, '0')}
                    </span>
                    <ChannelIcon channel={channel} size="sm" />
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm text-white truncate">{channel.title}</h3>
                      <p className="text-xs text-zinc-400 truncate">{channel.group || 'Direct TV'}</p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => onSelectChannel(channel)}
                    className="h-9 px-3.5 rounded-xl bg-[#E50914] hover:bg-[#F40612] text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-white" />
                    <span>Regarder</span>
                  </button>
                </div>

                {currentProg && (
                  <button
                    type="button"
                    onClick={() => setSelectedProgram(currentProg)}
                    className="w-full text-left p-3 rounded-xl bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.06] space-y-2 transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#E50914]">En cours</span>
                      <span className="font-mono text-zinc-400 tabular-nums">
                        {formatHourMin(currentProg.start)} – {formatHourMin(currentProg.end)}
                      </span>
                    </div>
                    <div className="text-sm font-semibold text-white line-clamp-1">
                      {currentProg.title}
                    </div>
                    <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#E50914] rounded-full"
                        style={{ width: `${progressPercent}%` }}
                      />
                    </div>
                    {nextProg && (
                      <div className="pt-1 flex items-center justify-between gap-2 text-xs text-zinc-400 border-t border-white/[0.05]">
                        <span className="truncate">À suivre : {nextProg.title}</span>
                        <span className="font-mono shrink-0 tabular-nums">{formatHourMin(nextProg.start)}</span>
                      </div>
                    )}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        /* Mode 2: Full Horizontal Timeline EPG Grid */
        <div className="rounded-2xl bg-[#0c0c10] border border-white/[0.08] overflow-hidden shadow-2xl relative">
          <div className="flex">
            {/* Left Column: Fixed Channel Logos & Headers (compact on smaller viewports) */}
            <div className="w-28 sm:w-44 md:w-56 flex-shrink-0 border-r border-white/[0.08] bg-[#08080c] z-20">
              <div className="h-12 px-2.5 sm:px-3 flex items-center gap-1.5 sm:gap-2 border-b border-white/[0.08] text-[11px] sm:text-xs font-mono font-semibold text-zinc-400 bg-[#07070b]">
                <Tv className="w-3.5 h-3.5 text-[#E50914] shrink-0" />
                <span className="truncate">
                  <span className="hidden sm:inline">CHAÎNES </span>({displayedChannels.length})
                </span>
              </div>

              <div className="divide-y divide-white/[0.05]">
                {displayedChannels.map((channel, idx) => (
                  <div
                    key={channel.id}
                    onClick={() => onSelectChannel(channel)}
                    className="h-20 px-2 sm:px-3 flex items-center gap-2 sm:gap-3 hover:bg-white/[0.04] transition-colors cursor-pointer group"
                  >
                    <span className="font-mono text-[10px] text-zinc-500 w-4 text-center hidden sm:inline tabular-nums">
                      {idx + 1}
                    </span>
                    <ChannelIcon channel={channel} size="xs" />
                    <div className="min-w-0 flex-1">
                      <span className="font-semibold text-xs text-white block truncate group-hover:text-[#E50914] transition-colors">
                        {channel.title}
                      </span>
                      <span className="text-[11px] text-zinc-500 hidden sm:block truncate">
                        {channel.group || 'Direct TV'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Area: Horizontally Scrollable Timeline Schedule */}
            <div ref={scrollContainerRef} className="flex-1 overflow-x-auto relative scrollbar-thin">
              <div className="h-12 border-b border-white/[0.08] bg-[#09090e] sticky top-0 flex items-center relative z-10 min-w-max">
                {hours.map((hr, idx) => (
                  <div
                    key={idx}
                    style={{ width: `${60 * PIXELS_PER_MINUTE}px` }}
                    className="px-2 text-xs font-mono font-semibold text-zinc-400 border-l border-white/[0.06] flex items-center justify-between tabular-nums"
                  >
                    <span>{hr}</span>
                    <span className="text-[10px] text-zinc-600 font-normal">:30</span>
                  </div>
                ))}
              </div>

              {/* Real-Time Red Vertical Marker */}
              <div
                style={{ left: `${currentIndicatorOffset}px` }}
                className="absolute top-0 bottom-0 w-0.5 bg-[#E50914] z-30 pointer-events-none"
              >
                <div className="sticky top-1.5 -ml-8 px-2 py-0.5 rounded bg-[#E50914] text-white text-[10px] font-mono font-bold flex items-center gap-1 tabular-nums">
                  <Clock className="w-2.5 h-2.5" />
                  <span>{formatHourMin(now)}</span>
                </div>
              </div>

              <div className="divide-y divide-white/[0.05] min-w-max">
                {displayedChannels.map((channel) => {
                  const progs = channelPrograms[channel.id] || [];
                  return (
                    <div key={channel.id} className="h-20 flex items-center relative py-1.5">
                      {progs.map((prog) => {
                        const progStartMinutes =
                          (prog.start.getHours() < gridStartHour ? prog.start.getHours() + 24 : prog.start.getHours()) *
                            60 +
                          prog.start.getMinutes() -
                          gridStartHour * 60;
                        const durationMinutes = (prog.end.getTime() - prog.start.getTime()) / (60 * 1000);

                        const leftPx = Math.max(0, progStartMinutes * PIXELS_PER_MINUTE);
                        const widthPx = Math.max(88, durationMinutes * PIXELS_PER_MINUTE - 4);

                        const isLiveNow = now >= prog.start && now < prog.end;
                        const progressPercent = isLiveNow
                          ? Math.min(
                              100,
                              Math.max(
                                0,
                                ((now.getTime() - prog.start.getTime()) / (prog.end.getTime() - prog.start.getTime())) *
                                  100
                              )
                            )
                          : 0;

                        return (
                          <div
                            key={prog.id}
                            style={{
                              left: `${leftPx}px`,
                              width: `${widthPx}px`,
                              position: 'absolute'
                            }}
                            onClick={() => setSelectedProgram(prog)}
                            className={`h-16 rounded-xl p-2.5 flex flex-col justify-between transition-colors cursor-pointer border select-none ${
                              isLiveNow
                                ? 'bg-[#190b0e] border-[#E50914]/50 text-white hover:border-[#E50914]'
                                : 'bg-white/[0.03] hover:bg-white/[0.07] border-white/[0.06] text-zinc-200 hover:text-white'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-1.5 min-w-0">
                              <span className="font-semibold text-xs truncate leading-snug">{prog.title}</span>
                              {isLiveNow && (
                                <span className="flex-shrink-0 text-[10px] font-mono font-bold text-[#E50914]">
                                  DIRECT
                                </span>
                              )}
                            </div>

                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[10px] text-zinc-400 font-mono tabular-nums">
                                <span>
                                  {formatHourMin(prog.start)} – {formatHourMin(prog.end)}
                                </span>
                                <span className="text-[10px] truncate max-w-[80px] text-zinc-500">
                                  {prog.category}
                                </span>
                              </div>

                              {isLiveNow && (
                                <div className="h-1 w-full bg-white/10 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-[#E50914] rounded-full transition-all duration-1000"
                                    style={{ width: `${progressPercent}%` }}
                                  />
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Load More EPG Channels Button */}
      {visibleCount < filteredChannels.length && (
        <div className="pt-2 text-center flex items-center justify-center">
          <button
            type="button"
            onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
            className="h-10 px-6 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-xs font-semibold text-white transition-colors tabular-nums"
          >
            Afficher plus de chaînes ({filteredChannels.length - visibleCount} restantes)
          </button>
        </div>
      )}

      {/* Program Details Modal */}
      {selectedProgram && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-lg rounded-3xl glass-strong border border-white/10 p-6 shadow-2xl relative space-y-4">
            <button
              onClick={() => setSelectedProgram(null)}
              className="absolute top-4 right-4 p-2 rounded-xl text-white/50 hover:text-white hover:bg-white/10 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[#E50914]/20 border border-[#E50914]/40 text-[#E50914] text-xs font-mono font-bold">
                {selectedProgram.category}
              </span>
              <span className="text-xs text-white/50 font-mono">
                {formatHourMin(selectedProgram.start)} - {formatHourMin(selectedProgram.end)}
              </span>
            </div>

            <h3 className="text-xl font-black text-white">{selectedProgram.title}</h3>

            <p className="text-sm text-[#A1A1A6] leading-relaxed">
              {selectedProgram.synopsis}
            </p>

            {/* If live now, show progress status */}
            {now >= selectedProgram.start && now < selectedProgram.end && (
              <div className="p-3 rounded-xl bg-red-950/40 border border-[#E50914]/30 space-y-2">
                <div className="flex items-center justify-between text-xs font-medium text-red-200">
                  <span className="flex items-center gap-1.5 font-bold">
                    <span className="w-2 h-2 rounded-full bg-[#E50914] animate-ping" />
                    En cours de diffusion
                  </span>
                  <span>
                    Fin dans {Math.max(1, Math.round((selectedProgram.end.getTime() - now.getTime()) / (60 * 1000)))} min
                  </span>
                </div>
                <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-[#E50914] rounded-full"
                    style={{
                      width: `${Math.min(100, Math.max(0, ((now.getTime() - selectedProgram.start.getTime()) / (selectedProgram.end.getTime() - selectedProgram.start.getTime())) * 100))}%`
                    }}
                  />
                </div>
              </div>
            )}

            <div className="pt-2 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center justify-between gap-2.5">
              {(() => {
                const targetChan = channels.find((c) => c.id === selectedProgram.channelId);
                const isSet = isReminderSet(selectedProgram.channelId, selectedProgram.title, selectedProgram.start.getTime());
                const isPast = selectedProgram.end.getTime() <= now.getTime();

                if (isPast) return <div className="hidden sm:block" />;

                return (
                  <button
                    type="button"
                    onClick={() => {
                      if (isSet) {
                        const existing = reminders.find(
                          (r) =>
                            r.channelId === selectedProgram.channelId &&
                            r.programTitle === selectedProgram.title &&
                            Math.abs(r.startTime - selectedProgram.start.getTime()) < 5 * 60 * 1000
                        );
                        if (existing) removeReminder(existing.id);
                      } else {
                        addReminder({
                          channelId: selectedProgram.channelId,
                          channelName: targetChan?.title || 'Chaîne TV',
                          channelLogo: targetChan?.logo,
                          programTitle: selectedProgram.title,
                          category: selectedProgram.category,
                          startTime: selectedProgram.start.getTime(),
                          endTime: selectedProgram.end.getTime(),
                          leadMinutes: 5
                        });
                      }
                    }}
                    className={`h-11 sm:h-10 px-4 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition ${
                      isSet
                        ? 'bg-emerald-950/80 border border-emerald-500/40 text-emerald-300'
                        : 'bg-white/[0.08] hover:bg-white/[0.14] border border-white/10 text-white'
                    }`}
                  >
                    {isSet ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-400" />
                        <span>Rappel actif (5 min avant)</span>
                      </>
                    ) : (
                      <>
                        <Bell className="w-4 h-4 text-[#E50914]" />
                        <span>M'alerter 5 min avant</span>
                      </>
                    )}
                  </button>
                );
              })()}

              <div className="flex items-center gap-2 sm:ml-auto">
                <button
                  onClick={() => setSelectedProgram(null)}
                  className="flex-1 sm:flex-initial h-11 sm:h-10 px-4 rounded-xl glass hover:bg-white/10 text-white/70 hover:text-white text-xs font-medium transition"
                >
                  Fermer
                </button>
                {(() => {
                  const targetChan = channels.find((c) => c.id === selectedProgram.channelId);
                  return (
                    <button
                      onClick={() => {
                        if (targetChan) {
                          onSelectChannel(targetChan);
                          setSelectedProgram(null);
                        }
                      }}
                      className="flex-1 sm:flex-initial h-11 sm:h-10 px-5 rounded-xl bg-[#E50914] hover:bg-[#F40612] text-white text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-red-950/50 transition"
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Regarder</span>
                    </button>
                  );
                })()}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Program Reminders List Modal */}
      <EPGRemindersListModal
        isOpen={showRemindersListModal}
        onClose={() => setShowRemindersListModal(false)}
        onSelectChannel={(chId) => {
          const ch = channels.find((c) => c.id === chId);
          if (ch) onSelectChannel(ch);
        }}
      />
      {/* XMLTV Import Modal */}
      {showXmltvModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="w-full max-w-lg rounded-3xl bg-[#101018] border border-white/15 p-6 shadow-2xl relative space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2.5">
                <Calendar className="w-5 h-5 text-[#E50914]" />
                <div>
                  <h3 className="text-base font-bold text-white">Importer un Guide XMLTV (EPG Réel)</h3>
                  <p className="text-xs text-zinc-400">
                    Associe automatiquement les vrais horaires TV à vos chaînes.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowXmltvModal(false)}
                className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {xmltvGuide && (
              <div className="p-3.5 rounded-xl bg-emerald-950/35 border border-emerald-500/35 flex items-center justify-between gap-3">
                <div className="text-xs space-y-0.5 min-w-0">
                  <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Guide XMLTV actif</span>
                  </div>
                  <p className="text-zinc-300 truncate">
                    {xmltvGuide.channels.length} chaînes · {xmltvGuide.totalPrograms} programmes chargés
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    clearXmltvGuide();
                    setXmltvGuide(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-red-500/20 hover:bg-red-500/35 text-red-300 text-xs font-semibold flex items-center gap-1.5 shrink-0"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Effacer</span>
                </button>
              </div>
            )}

            <div className="space-y-3">
              <label className="block text-xs font-semibold text-zinc-300">
                Importer depuis une URL (.xml ou .xml.gz)
              </label>
              <div className="flex gap-2">
                <input
                  type="url"
                  value={xmltvUrl}
                  onChange={(e) => setXmltvUrl(e.target.value)}
                  placeholder="https://xmltvfr.fr/xmltv/xmltv_fr.xml.gz"
                  className="flex-1 h-10 px-3 rounded-xl bg-black/60 border border-white/15 text-xs text-white font-mono focus:border-[#E50914] outline-none"
                />
                <button
                  type="button"
                  onClick={() => handleImportXmltvUrl()}
                  disabled={xmltvLoading}
                  className="h-10 px-4 rounded-xl bg-[#E50914] hover:bg-[#F40612] text-white text-xs font-semibold flex items-center gap-1.5 disabled:opacity-50 shrink-0"
                >
                  {xmltvLoading ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Globe className="w-3.5 h-3.5" />}
                  <span>Charger</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  const sampleUrl = 'https://xmltvfr.fr/xmltv/xmltv_fr.xml.gz';
                  setXmltvUrl(sampleUrl);
                  void handleImportXmltvUrl(sampleUrl);
                }}
                disabled={xmltvLoading}
                className="text-[11px] text-cyan-400 hover:text-cyan-300 underline cursor-pointer"
              >
                Utiliser le guide XMLTV France (xmltvfr.fr)
              </button>
            </div>

            <div className="pt-2 border-t border-white/10 space-y-2">
              <span className="block text-xs font-semibold text-zinc-300">
                Ou importer un fichier XMLTV local (.xml, .xmltv)
              </span>
              <input
                ref={xmltvFileRef}
                type="file"
                accept=".xml,.xmltv,text/xml,application/xml"
                onChange={handleImportXmltvFile}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => xmltvFileRef.current?.click()}
                disabled={xmltvLoading}
                className="w-full h-10 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-white flex items-center justify-center gap-2 transition"
              >
                <Upload className="w-4 h-4 text-zinc-300" />
                <span>Choisir un fichier XMLTV sur cet appareil</span>
              </button>
            </div>

            {xmltvError && (
              <div className="p-3 rounded-xl bg-red-950/50 border border-red-500/40 text-xs text-red-200">
                {xmltvError}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
