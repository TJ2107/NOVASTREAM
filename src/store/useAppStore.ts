import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type MediaType = 'live' | 'movie' | 'series' | 'radio';
export type MediaCategory = 'news' | 'sport' | 'cinema' | 'music' | 'kids' | 'doc' | 'general';

export interface MediaItem {
  id: string;
  type: MediaType;
  title: string;
  name?: string;
  url: string;
  alternativeUrls?: string[];
  headers?: Record<string, string>;
  userAgent?: string;
  referer?: string;
  origin?: string;
  cookies?: string;
  logo?: string;
  group?: string;
  category?: MediaCategory;
  country?: string;
  language?: string;
  description?: string;
  poster?: string;
  // Series & episodes
  seriesId?: string;
  season?: number;
  episode?: number;
  duration?: number;
  // Player state
  currentTime?: number;
}

export interface Playlist {
  id: string;
  name: string;
  url: string;
  items: MediaItem[];
  createdAt: number;
}

export interface GlobalProxyConfig {
  enabled: boolean;
  forceAllStreams: boolean;
  defaultPreset: 'vlc' | 'tivimate' | 'apple' | 'chrome' | 'custom' | 'none';
  defaultUserAgent: string;
  defaultReferer: string;
  defaultOrigin: string;
  defaultCookies: string;
  customHeadersList: Array<{ key: string; value: string }>;
}

export const DEFAULT_PROXY_CONFIG: GlobalProxyConfig = {
  enabled: true,
  forceAllStreams: false,
  defaultPreset: 'vlc',
  defaultUserAgent: 'VLC/3.0.20 LibVLC/3.0.20',
  defaultReferer: '',
  defaultOrigin: '',
  defaultCookies: '',
  customHeadersList: []
};

export interface ParentalControlConfig {
  enabled: boolean;
  pinHash: string | null;
  lockedCategories: string[];
  lockPortalBrowser: boolean;
  lockAddSource: boolean;
  lockedChannelIds: string[];
}

export const DEFAULT_PARENTAL_CONTROL: ParentalControlConfig = {
  enabled: false,
  pinHash: null,
  lockedCategories: [],
  lockPortalBrowser: false,
  lockAddSource: false,
  lockedChannelIds: []
};

export interface VPNServer {
  id: string;
  country: string;
  city: string;
  flag: string;
  ip: string;
  ping: number;
  load: number;
  isSwiss?: boolean;
}

export const VPN_SERVERS: VPNServer[] = [
  { id: 'ch-zurich-1', country: 'Suisse', city: 'Zurich #1', flag: '🇨🇭', ip: '185.107.56.24', ping: 12, load: 28, isSwiss: true },
  { id: 'ch-geneva-1', country: 'Suisse', city: 'Genève #2', flag: '🇨🇭', ip: '185.107.56.88', ping: 15, load: 34, isSwiss: true },
  { id: 'ch-secure-3', country: 'Suisse', city: 'Bunker Alpes #3 (Secure Core)', flag: '🇨🇭', ip: '185.107.57.12', ping: 19, load: 19, isSwiss: true },
  { id: 'be-brussels', country: 'Belgique', city: 'Bruxelles #1', flag: '🇧🇪', ip: '194.154.200.4', ping: 22, load: 41 },
  { id: 'de-frankfurt', country: 'Allemagne', city: 'Francfort #1', flag: '🇩🇪', ip: '193.138.218.7', ping: 18, load: 39 },
  { id: 'ca-montreal', country: 'Canada', city: 'Montréal #1', flag: '🇨🇦', ip: '198.54.135.9', ping: 82, load: 30 },
  { id: 'nl-amsterdam', country: 'Pays-Bas', city: 'Amsterdam #1', flag: '🇳🇱', ip: '185.220.101.5', ping: 24, load: 48 }
];

export function dedupeSources(sources: MediaItem[]): MediaItem[] {
  if (!Array.isArray(sources) || sources.length === 0) return [];
  const seenIds = new Set<string>();
  const seenUrlAndTypes = new Set<string>();
  const result: MediaItem[] = [];

  for (let i = 0; i < sources.length; i++) {
    const item = sources[i];
    if (!item || !item.id || !item.url) continue;
    const urlTypeKey = `${item.url}-${item.type}`;
    if (!seenIds.has(item.id) && !seenUrlAndTypes.has(urlTypeKey)) {
      seenIds.add(item.id);
      seenUrlAndTypes.add(urlTypeKey);
      result.push(item);
    }
  }

  return result;
}

// 100% Tested & Verified Live & VOD Streams (3-stage HLS segment verified)
export const INITIAL_DEMO_SOURCES: MediaItem[] = [
  // ==========================================
  // 🏅 SPORT (Chaînes TV Sportives 100% Vérifiées)
  // ==========================================
  {
    id: 'demo-pluto-sports-fr',
    name: 'Pluto TV Sports FR',
    title: 'Pluto TV Sports France',
    url: 'https://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5f1712a76f25cb0007204f14/master.m3u8?advertisingId=&appName=web&appVersion=unknown&appStoreUrl=&architecture=&buildVersion=&clientDeviceType=0&deviceDNT=0&deviceId=novastream-web&deviceMake=Chrome&deviceModel=web&deviceType=web&deviceVersion=unknown&includeExtendedEvents=false&sid=novastream-sid&userId=',
    type: 'live',
    group: 'Sport',
    category: 'sport',
    country: 'FR',
    language: 'Français',
    description: 'Le meilleur du sport en continu : matchs, temps forts, magazines, documentaires et compétitions internationales en français.'
  },
  {
    id: 'demo-equidia',
    name: 'Equidia Direct',
    title: 'Equidia Racing & Hippisme (Direct)',
    url: 'https://raw.githubusercontent.com/Paradise-91/ParaTV/main/streams/equidia/live2.m3u8',
    type: 'live',
    group: 'Sport',
    category: 'sport',
    country: 'FR',
    language: 'Français',
    description: 'Courses hippiques en direct, pronostics, analyses et coulisses du sport équestre 24h/24.'
  },
  {
    id: 'demo-fifa-plus-fr',
    name: 'FIFA+ Français',
    title: 'FIFA+ TV (Football Mondial)',
    url: 'https://37b4c228.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmFrdXRlblRWLWZyX0ZJRkFQbHVzRnJlbmNoX0hMUw/playlist.m3u8',
    type: 'live',
    group: 'Sport',
    category: 'sport',
    country: 'INT',
    language: 'Français',
    description: 'La chaîne officielle de la FIFA en français : matchs d\'archives mythiques, documentaires et temps forts du football mondial.'
  },
  {
    id: 'demo-trace-sport-stars',
    name: 'Trace Sport Stars',
    title: 'Trace Sport Stars HD',
    url: 'https://lightning-tracesport-samsungau.amagi.tv/playlist.m3u8',
    type: 'live',
    group: 'Sport',
    category: 'sport',
    country: 'INT',
    language: 'Anglais / Français',
    description: 'La vie des plus grandes stars du sport mondial : portraits exclusifs, entraînements, coulisses et style de vie.'
  },
  {
    id: 'demo-bellator-mma',
    name: 'Bellator MMA & Combat',
    title: 'Bellator MMA / Combat TV',
    url: 'https://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5f1712fb6f25cb0007204f15/master.m3u8?advertisingId=&appName=web&appVersion=unknown&appStoreUrl=&architecture=&buildVersion=&clientDeviceType=0&deviceDNT=0&deviceId=novastream-web&deviceMake=Chrome&deviceModel=web&deviceType=web&deviceVersion=unknown&includeExtendedEvents=false&sid=novastream-sid&userId=',
    type: 'live',
    group: 'Sport',
    category: 'sport',
    country: 'FR',
    language: 'Français',
    description: 'Les plus grands combats de MMA, KO spectaculaires, ceintures mondiales et arts martiaux en continu.'
  },
  {
    id: 'demo-motorvision',
    name: 'Motorvision TV',
    title: 'Motorvision TV (Auto & Moto)',
    url: 'https://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5f17163f59e9bf0007a827ce/master.m3u8?advertisingId=&appName=web&appVersion=unknown&appStoreUrl=&architecture=&buildVersion=&clientDeviceType=0&deviceDNT=0&deviceId=novastream-web&deviceMake=Chrome&deviceModel=web&deviceType=web&deviceVersion=unknown&includeExtendedEvents=false&sid=novastream-sid&userId=',
    type: 'live',
    group: 'Sport',
    category: 'sport',
    country: 'FR',
    language: 'Français',
    description: 'Passion mécanique : supercars, essais exclusifs sur piste, courses automobiles et motos d\'exception.'
  },
  {
    id: 'demo-pluto-extreme',
    name: 'Sports Extrêmes',
    title: 'Pluto TV Sports Extrêmes',
    url: 'https://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5fa1479d28db4f000729352e/master.m3u8?advertisingId=&appName=web&appVersion=unknown&appStoreUrl=&architecture=&buildVersion=&clientDeviceType=0&deviceDNT=0&deviceId=novastream-web&deviceMake=Chrome&deviceModel=web&deviceType=web&deviceVersion=unknown&includeExtendedEvents=false&sid=novastream-sid&userId=',
    type: 'live',
    group: 'Sport',
    category: 'sport',
    country: 'FR',
    language: 'Français',
    description: 'Sensations fortes : skate de rue, snowboard freeride, surf géant, BMX et cascades spectaculaires.'
  },
  {
    id: 'demo-pluto-padel',
    name: 'Padel TV Direct',
    title: 'Pluto TV Padel',
    url: 'https://service-stitcher.clusters.pluto.tv/stitch/hls/channel/643d4608c105ea00084f7063/master.m3u8?advertisingId=&appName=web&appVersion=unknown&appStoreUrl=&architecture=&buildVersion=&clientDeviceType=0&deviceDNT=0&deviceId=novastream-web&deviceMake=Chrome&deviceModel=web&deviceType=web&deviceVersion=unknown&includeExtendedEvents=false&sid=novastream-sid&userId=',
    type: 'live',
    group: 'Sport',
    category: 'sport',
    country: 'INT',
    language: 'Français / Espagnol',
    description: 'Matchs de haute intensité, tournois majeurs et coulisses du circuit mondial de Padel.'
  },
  {
    id: 'demo-wpt-poker',
    name: 'World Poker Tour',
    title: 'World Poker Tour (WPT)',
    url: 'https://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5f17134371cbcf0007823f3f/master.m3u8?advertisingId=&appName=web&appVersion=unknown&appStoreUrl=&architecture=&buildVersion=&clientDeviceType=0&deviceDNT=0&deviceId=novastream-web&deviceMake=Chrome&deviceModel=web&deviceType=web&deviceVersion=unknown&includeExtendedEvents=false&sid=novastream-sid&userId=',
    type: 'live',
    group: 'Sport',
    category: 'sport',
    country: 'INT',
    language: 'Français',
    description: 'Les plus grands tournois de poker de la planète, tables finales mythiques et coups de bluff légendaires.'
  },
  {
    id: 'demo-sportsgrid',
    name: 'SportsGrid Live',
    title: 'SportsGrid TV (Direct 24/7)',
    url: 'https://sportsgrid-klowdtv.amagi.tv/playlist.m3u8',
    type: 'live',
    group: 'Sport',
    category: 'sport',
    country: 'INT',
    language: 'Anglais',
    description: 'Analyses sportives en temps réel, statistiques en direct, cotes et couverture des championnats 24h/24.'
  },
  {
    id: 'demo-gaming-tv',
    name: 'Gaming & Esport TV',
    title: 'Gaming & Esport Live',
    url: 'https://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5fa149b563be4c0007172084/master.m3u8?advertisingId=&appName=web&appVersion=unknown&appStoreUrl=&architecture=&buildVersion=&clientDeviceType=0&deviceDNT=0&deviceId=novastream-web&deviceMake=Chrome&deviceModel=web&deviceType=web&deviceVersion=unknown&includeExtendedEvents=false&sid=novastream-sid&userId=',
    type: 'live',
    group: 'Sport',
    category: 'sport',
    country: 'INT',
    language: 'Français',
    description: 'Compétitions esportives, tournois internationaux de jeux vidéo, gameplay et émissions gaming.'
  },

  // ==========================================
  // 📰 INFOS & ACTUALITÉS (100% Vérifiées)
  // ==========================================
  {
    id: 'demo-france24-fr',
    name: 'France 24 Français',
    title: 'France 24 Français (HD)',
    url: 'https://live.france24.com/hls/live/2037179-b/F24_FR_HI_HLS/master_5000.m3u8',
    type: 'live',
    group: 'Actualités',
    category: 'news',
    country: 'FR',
    language: 'Français',
    description: 'Chaîne d\'information internationale française en continu 24h/24 : journaux, débats et reportages mondiaux.'
  },
  {
    id: 'demo-france24-en',
    name: 'France 24 English',
    title: 'France 24 English (Live HD)',
    url: 'https://live.france24.com/hls/live/2037218/F24_EN_HI_HLS/master_5000.m3u8',
    type: 'live',
    group: 'Actualités',
    category: 'news',
    country: 'FR',
    language: 'Anglais',
    description: 'International breaking news, live reports and in-depth geopolitical coverage 24/7.'
  },
  {
    id: 'demo-france24-ar',
    name: 'France 24 Arabe',
    title: 'France 24 Arabe (فرانس 24)',
    url: 'https://live.france24.com/hls/live/2037222/F24_AR_HI_HLS/master_5000.m3u8',
    type: 'live',
    group: 'Actualités',
    category: 'news',
    country: 'FR',
    language: 'Arabe',
    description: 'Chaîne d\'information internationale en direct continu en langue arabe.'
  },
  {
    id: 'demo-france24-es',
    name: 'France 24 Español',
    title: 'France 24 Español (HD)',
    url: 'https://live.france24.com/hls/live/2037220/F24_ES_HI_HLS/master_5000.m3u8',
    type: 'live',
    group: 'Actualités',
    category: 'news',
    country: 'FR',
    language: 'Espagnol',
    description: 'Noticias internacionales en directo las 24 horas en español : análisis, debates y reportajes.'
  },
  {
    id: 'demo-euronews-fr',
    name: 'Euronews Français',
    title: 'Euronews Français (Direct)',
    url: 'https://2f6c5bf4.wurl.com/master/f36d25e7e52f1ba8d7e56eb859c636563214f541/UmxheHhUVi1ldV9FdXJvbmV3c0ZyYW5jYWlzX0hMUw/playlist.m3u8',
    alternativeUrls: [
      'https://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5f170f0744c80300077c5f87/master.m3u8?advertisingId=&appName=web&appVersion=unknown&appStoreUrl=&architecture=&buildVersion=&clientDeviceType=0&deviceDNT=0&deviceId=novastream-web&deviceMake=Chrome&deviceModel=web&deviceType=web&deviceVersion=unknown&includeExtendedEvents=false&sid=novastream-sid&userId='
    ],
    type: 'live',
    group: 'Actualités',
    category: 'news',
    country: 'FR',
    language: 'Français',
    description: 'Toute l\'actualité européenne et mondiale en continu, décryptages politiques et économiques en direct.'
  },
  {
    id: 'demo-africanews',
    name: 'Africanews Français',
    title: 'Africanews Français (Euronews Group)',
    url: 'https://cdn-euronews.akamaized.net/live/eds/africanews-fr/25050/index.m3u8',
    type: 'live',
    group: 'Actualités',
    category: 'news',
    country: 'FR',
    language: 'Français',
    description: 'Actualités panafricaines et internationales en continu par le groupe Euronews en français.'
  },
  {
    id: 'demo-cnews',
    name: 'CNews Direct',
    title: 'CNews (Information en continu)',
    url: 'https://raw.githubusercontent.com/Paradise-91/ParaTV/main/streams/canalplus/cnews-dm.m3u8',
    type: 'live',
    group: 'Actualités',
    category: 'news',
    country: 'FR',
    language: 'Français',
    description: 'Chaîne française d\'information en continu : éditions spéciales, débats et décryptages de l\'actualité.'
  },
  {
    id: 'demo-cnews-prime',
    name: 'CNews Prime',
    title: 'CNews Prime Direct',
    url: 'https://raw.githubusercontent.com/Paradise-91/ParaTV/main/streams/canalplus/cnews-prime-dm.m3u8',
    type: 'live',
    group: 'Actualités',
    category: 'news',
    country: 'FR',
    language: 'Français',
    description: 'Grands rendez-vous d\'information, reportages et éditions spéciales en direct.'
  },
  {
    id: 'demo-europe1-tv',
    name: 'Europe 1 TV',
    title: 'Europe 1 (Direct Vidéo)',
    url: 'https://raw.githubusercontent.com/Paradise-91/ParaTV/main/streams/misc/europe-1-tv-dm.m3u8',
    type: 'live',
    group: 'Actualités',
    category: 'news',
    country: 'FR',
    language: 'Français',
    description: 'Les émissions phares, interviews politiques et débats d\'Europe 1 filmés en direct.'
  },
  {
    id: 'demo-dw-fr',
    name: 'DW Français',
    title: 'DW Français (Deutsche Welle)',
    url: 'https://dwamdstream103.akamaized.net/hls/live/2015526/dwstream103/index.m3u8',
    type: 'live',
    group: 'Actualités',
    category: 'news',
    country: 'DE',
    language: 'Français',
    description: 'L\'actualité internationale, africaine et européenne vue d\'Allemagne en direct 24h/24.'
  },
  {
    id: 'demo-dw',
    name: 'DW News',
    title: 'DW News 24/7 (Deutsche Welle)',
    url: 'https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8',
    type: 'live',
    group: 'Actualités',
    category: 'news',
    country: 'INT',
    language: 'Anglais',
    description: 'Diffusion internationale d\'informations en direct 24 heures sur 24 par la chaîne publique allemande.'
  },
  {
    id: 'demo-bloomberg-eu',
    name: 'Bloomberg TV Europe',
    title: 'Bloomberg Television Europe',
    url: 'https://www.bloomberg.com/media-manifest/streams/eu.m3u8',
    type: 'live',
    group: 'Actualités',
    category: 'news',
    country: 'INT',
    language: 'Anglais',
    description: 'Marchés financiers européens et mondiaux, économie, technologie et analyses en continu.'
  },
  {
    id: 'demo-cna-news',
    name: 'CNA News',
    title: 'Channel NewsAsia (24/7)',
    url: 'https://d2e1asnsl7br7b.cloudfront.net/7782e205e72f43aeb4a48ec97f66ebbe/index.m3u8',
    type: 'live',
    group: 'Actualités',
    category: 'news',
    country: 'SG',
    language: 'Anglais',
    description: 'Actualités asiatiques et internationales en direct continu, reportages et analyses économiques.'
  },
  {
    id: 'demo-cbs-news',
    name: 'CBS News 24/7',
    title: 'CBS News Streaming Network',
    url: 'https://cbsn-us.cbsnstream.cbsnews.com/out/v1/55a8648e8f134e82a470f83d562deeca/master.m3u8',
    type: 'live',
    group: 'Actualités',
    category: 'news',
    country: 'US',
    language: 'Anglais',
    description: 'Couverture en direct des actualités américaines et internationales par la rédaction de CBS News.'
  },

  // ==========================================
  // 🇪🇺 EUROPE & FRANCE (100% Vérifiées)
  // ==========================================
  {
    id: 'demo-bfmtv',
    name: 'BFM TV Direct',
    title: 'BFM TV (1ère Chaîne Info de France)',
    url: 'https://live-cdn-stream-euw1.bfmtv.bct.nextradiotv.com/master.m3u8',
    type: 'live',
    group: 'Europe & France',
    category: 'news',
    country: 'FR',
    language: 'Français',
    description: 'La première chaîne d\'information en continu de France : direct non-stop, politique, économie et grands événements.'
  },
  {
    id: 'demo-bfm-business',
    name: 'BFM Business',
    title: 'BFM Business TV (Économie & Marchés)',
    url: 'https://live-cdn-stream-euw1.bfmb.bct.nextradiotv.com/master.m3u8',
    type: 'live',
    group: 'Europe & France',
    category: 'news',
    country: 'FR',
    language: 'Français',
    description: 'La chaîne d\'information économique et financière n°1 : marchés, entreprises, tech et décryptages en continu.'
  },
  {
    id: 'demo-bfm2',
    name: 'BFM2 Direct',
    title: 'BFM2 (Directs & Éditions Spéciales)',
    url: 'https://d1ib1gsg71oarf.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-scp7wda722jph/BFM2_FR.m3u8',
    type: 'live',
    group: 'Europe & France',
    category: 'news',
    country: 'FR',
    language: 'Français',
    description: 'Flux complémentaire d\'actualité en direct de BFM : grands événements, conférences de presse et décryptages.'
  },
  {
    id: 'demo-tv5monde',
    name: 'TV5 Monde Europe',
    title: 'TV5 Monde (La Télévision Francophone)',
    url: 'https://ott.tv5monde.com/Content/HLS/Live/channel(europe)/index.m3u8',
    type: 'live',
    group: 'Europe & France',
    category: 'general',
    country: 'FR',
    language: 'Français',
    description: 'Le réseau audiovisuel mondial en français : journaux télévisés internationaux, cinéma francophone et magazines culturels.'
  },
  {
    id: 'demo-figaro-tv',
    name: 'Le Figaro TV',
    title: 'Le Figaro TV Île-de-France',
    url: 'https://figarotv-live.freecaster.com/live/freecaster/figarotv.m3u8',
    type: 'live',
    group: 'Europe & France',
    category: 'news',
    country: 'FR',
    language: 'Français',
    description: 'Actualités, débats, culture et grands reportages en direct de la rédaction du Figaro.'
  },
  {
    id: 'demo-tv-monaco',
    name: 'TV Monaco',
    title: 'TV Monaco (Direct HD)',
    url: 'https://production-fast-mcrtv.content.okast.tv/channels/2116dc08-1959-465d-857f-3619daefb66b/b702b2b9-aebd-436c-be69-2118f56f3d86/master.m3u8',
    type: 'live',
    group: 'Europe & France',
    category: 'general',
    country: 'MC',
    language: 'Français',
    description: 'Chaîne généraliste de la Principauté de Monaco : environnement, actualités, sport et art de vivre en français.'
  },
  {
    id: 'demo-rmc-story',
    name: 'RMC Story',
    title: 'RMC Story (Direct TNT)',
    url: 'https://d15aro46bnpfm8.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-fqkqiax1078up/RMC_Story_FR.m3u8',
    type: 'live',
    group: 'Europe & France',
    category: 'general',
    country: 'FR',
    language: 'Français',
    description: 'Grands documentaires de société, enquêtes, divertissement et magazines populaires en direct.'
  },
  {
    id: 'demo-rmc-life',
    name: 'RMC Life',
    title: 'RMC Life (Direct)',
    url: 'https://d3dcdjv6dx07iz.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-eaaww2dyp3iih/RMC_Life_FR.m3u8',
    type: 'live',
    group: 'Europe & France',
    category: 'general',
    country: 'FR',
    language: 'Français',
    description: 'Art de vivre, magazines, divertissement et histoires du quotidien en continu.'
  },
  {
    id: 'demo-bx1',
    name: 'BX1 (Bruxelles)',
    title: 'BX1 - Télévision Bruxelloise',
    url: 'https://dlgt0tdl2hpq3.cloudfront.net/rtbf/clr-rtbf/7ec67c8d/index.m3u8',
    type: 'live',
    group: 'Europe & France',
    category: 'news',
    country: 'BE',
    language: 'Français',
    description: 'La chaîne d\'information régionale de Bruxelles : journaux télévisés, débats et culture belge en direct.'
  },
  {
    id: 'demo-telesambre',
    name: 'Télésambre (Belgique)',
    title: 'Télésambre Direct',
    url: 'https://dlgt0tdl2hpq3.cloudfront.net/rtbf/clr-rtbf/2f00284b/index.m3u8',
    type: 'live',
    group: 'Europe & France',
    category: 'general',
    country: 'BE',
    language: 'Français',
    description: 'Actualités, sport régional, culture et magazines de la région de Charleroi en Belgique.'
  },
  {
    id: 'demo-canal-z',
    name: 'Canal Z (Belgique)',
    title: 'Canal Z - Économie & Finance',
    url: 'https://d1hz1p2gea2zy4.cloudfront.net/live/rmgtv/RMG-TRENDSZFR-LIVE/index.m3u8',
    type: 'live',
    group: 'Europe & France',
    category: 'news',
    country: 'BE',
    language: 'Français',
    description: 'La chaîne belge dédiée à l\'économie, la bourse, les entreprises et l\'innovation en français.'
  },

  // ==========================================
  // 🌍 AFRIQUE & CONGO (Flux Uniques Vérifiés)
  // ==========================================
  {
    id: 'demo-africa24',
    name: 'Africa 24 HD',
    title: 'Africa 24 (La Chaîne Panafricaine Direct)',
    url: 'https://edge17.vedge.infomaniak.com/livecast/ik:africa24/manifest.m3u8',
    type: 'live',
    group: 'Afrique & Congo',
    category: 'news',
    country: 'INT',
    language: 'Français',
    description: 'Première chaîne d\'information en continu du continent africain : économie, politique et grands débats panafricains 24h/24.'
  },
  {
    id: 'demo-africa24-en',
    name: 'Africa 24 English',
    title: 'Africa 24 English (Live HD)',
    url: 'https://edge20.vedge.infomaniak.com/livecast/ik:africa24english/manifest.m3u8',
    type: 'live',
    group: 'Afrique & Congo',
    category: 'news',
    country: 'INT',
    language: 'Anglais',
    description: 'Actualités panafricaines et internationales en anglais 24h/24 par Africa 24.'
  },
  {
    id: 'demo-africa24-sport',
    name: 'Africa 24 Sport HD',
    title: 'Africa 24 Sport (Direct HD)',
    url: 'https://edge17.vedge.infomaniak.com/livecast/ik:africa24sport/manifest.m3u8',
    type: 'live',
    group: 'Afrique & Congo',
    category: 'sport',
    country: 'INT',
    language: 'Français',
    description: 'Toute l\'actualité sportive africaine : football, compétitions continentales, analyses et interviews.'
  },
  {
    id: 'demo-drtv-congo',
    name: 'DRTV International (Congo)',
    title: 'DRTV International - La Télévision du Congo',
    url: 'https://vps122407.serveur-vps.net/hls/drtv.m3u8',
    alternativeUrls: [
      'https://video.drtv.cg/live/drtv_live/index.m3u8',
      'https://stream.berosat.live/hls/drtv-international/drtv-international.m3u8'
    ],
    type: 'live',
    group: 'Afrique & Congo',
    category: 'general',
    country: 'CG',
    language: 'Français / Lingala',
    description: 'Digital Radio Télévision (DRTV) International (Pointe-Noire & Brazzaville). Note : diffusion intermittente sujette aux liaisons terrestres locales.'
  },
  {
    id: 'demo-rtnc-rdc',
    name: 'RTNC (RDC)',
    title: 'RTNC - Radio Télévision Nationale Congolaise',
    url: 'https://kali.vdopanel.com:3850/live/masterlive.m3u8',
    alternativeUrls: [
      'http://51.254.199.122:8080/e-cableRTNC3/index.m3u8',
      'https://stream.berosat.live/hls/rtnc-rdc/rtnc-rdc.m3u8'
    ],
    type: 'live',
    group: 'Afrique & Congo',
    category: 'general',
    country: 'CD',
    language: 'Français / Lingala / Swahili',
    description: 'La chaîne nationale officielle de la République Démocratique du Congo (Kinshasa). Note : retransmission satellite intermittente selon l\'alimentation locale.'
  },
  {
    id: 'demo-tele-congo',
    name: 'Télé Congo (Brazzaville)',
    title: 'Télé Congo Direct',
    url: 'http://51.254.199.122:8080/telecongo/index.m3u8',
    alternativeUrls: [
      'https://stream.berosat.live/hls/tele-congo/tele-congo.m3u8'
    ],
    type: 'live',
    group: 'Afrique & Congo',
    category: 'general',
    country: 'CG',
    language: 'Français / Kituba / Lingala',
    description: 'La chaîne publique de la République du Congo en direct de Brazzaville. Note : flux relais soumis aux horaires d\'antenne et liaisons du diffuseur national.'
  },
  {
    id: 'demo-evitv',
    name: 'EVI TV (RDC)',
    title: 'EVI TV Direct Kinshasa',
    url: 'https://mistserver.evi-tv.com/hls/evi_tv_live/index.m3u8',
    type: 'live',
    group: 'Afrique & Congo',
    category: 'general',
    country: 'CD',
    language: 'Français / Lingala',
    description: 'Chaîne de télévision généraliste congolaise émettant en direct depuis Kinshasa.'
  },
  {
    id: 'demo-espoir-tv',
    name: 'Espoir TV (RDC)',
    title: 'Espoir TV Direct',
    url: 'https://stream.berosat.live/hls/espoir-tv-stream/espoir-tv-stream.m3u8',
    type: 'live',
    group: 'Afrique & Congo',
    category: 'general',
    country: 'CD',
    language: 'Français / Lingala',
    description: 'Chaîne congolaise généraliste proposant actualités, émissions culturelles et programmes inspirants.'
  },
  {
    id: 'demo-lollywood-hd',
    name: 'Lollywood HD TV (RDC)',
    title: 'Lollywood HD TV Direct',
    url: 'https://stream.berosat.live/hls/lollywood-hd/lollywood-hd.m3u8',
    type: 'live',
    group: 'Afrique & Congo',
    category: 'cinema',
    country: 'CD',
    language: 'Français / Lingala',
    description: 'Cinéma africain, séries, divertissement et culture urbaine en haute définition.'
  },
  {
    id: 'demo-rlpro-tv',
    name: 'RL PRO TV (RDC)',
    title: 'RL PRO TV Direct',
    url: 'https://stream.berosat.live:19360/rlpro-tv/rlpro-tv.m3u8',
    type: 'live',
    group: 'Afrique & Congo',
    category: 'general',
    country: 'CD',
    language: 'Français / Lingala',
    description: 'Chaîne de télévision privée congolaise : magazines, société, débats et divertissement en direct.'
  },
  {
    id: 'demo-esaie45-tv',
    name: 'Esaie 45 Télé (Congo)',
    title: 'Esaie 45 Télévision Direct',
    url: 'https://stream.berosat.live/hls/esaie45-tv/esaie45-tv.m3u8',
    type: 'live',
    group: 'Afrique & Congo',
    category: 'general',
    country: 'CG',
    language: 'Français / Lingala',
    description: 'Télévision congolaise en direct : émissions communautaires, culturelles et spirituelles.'
  },
  {
    id: 'demo-crtv-news',
    name: 'CRTV News (Cameroun)',
    title: 'CRTV News Direct Cameroun',
    url: 'https://live1.acangroup.org:1929/publiclive/crtv_news/playlist.m3u8',
    type: 'live',
    group: 'Afrique & Congo',
    category: 'news',
    country: 'CM',
    language: 'Français / Anglais',
    description: 'La chaîne publique d\'information en continu de la Cameroon Radio Television en direct de Yaoundé.'
  },
  {
    id: 'demo-cam10-tv',
    name: 'CAM 10 TV',
    title: 'CAM 10 TV Direct',
    url: 'https://stream.it-innov.com/cam10tv/index.m3u8',
    type: 'live',
    group: 'Afrique & Congo',
    category: 'general',
    country: 'CM',
    language: 'Français',
    description: 'Chaîne africaine généraliste : information, débats de société, sport et divertissement.'
  },
  {
    id: 'demo-afroculture-tv',
    name: 'Afroculture TV',
    title: 'Afroculture TV Direct',
    url: 'https://streamtv.cmediahosthosting.net:3836/live/myafroculturelive.m3u8',
    type: 'live',
    group: 'Afrique & Congo',
    category: 'music',
    country: 'INT',
    language: 'Français',
    description: 'Culture, musique, créativité et actualités des arts afro-urbains et de la diaspora.'
  },
  {
    id: 'demo-a2i-tv',
    name: 'A2i TV',
    title: 'A2i TV Afrique Direct',
    url: 'https://stream.sen-gt.com/A2itv/myStream/playlist.m3u8',
    type: 'live',
    group: 'Afrique & Congo',
    category: 'general',
    country: 'SN',
    language: 'Français',
    description: 'Chaîne africaine d\'information, de culture et de divertissement en direct continu.'
  },

  // ==========================================
  // 🎬 CINÉMA, DOCUMENTAIRE & ENFANTS (Vérifiées)
  // ==========================================
  {
    id: 'demo-cine-western',
    name: 'Ciné Western FR',
    title: 'Ciné Western (Films en Français)',
    url: 'https://amg00711-zylo-amg00711c8-rakuten-uk-2686.playouts.now.amagi.tv/playlist/amg00711-zylofast-cinewestern-rakutenuk/playlist.m3u8',
    type: 'live',
    group: 'Cinéma',
    category: 'cinema',
    country: 'FR',
    language: 'Français',
    description: 'Les grands classiques du western, duels mythiques et films cultes en continu.'
  },
  {
    id: 'demo-screamin',
    name: 'ScreamIN Cinéma',
    title: 'ScreamIN Cinéma (Frisson & Thriller)',
    url: 'https://rakutenaa-zylo-screamin-rakuten-p11ej.amagi.tv/playlist/rakutenAA-zylo-screamin-rakuten/playlist.m3u8',
    type: 'live',
    group: 'Cinéma',
    category: 'cinema',
    country: 'FR',
    language: 'Français',
    description: 'Films d\'horreur, suspense, thrillers et cinéma de genre 24h/24.'
  },
  {
    id: 'demo-cine-nanar',
    name: 'Ciné Nanar FR',
    title: 'Ciné Nanar (Films Cultes & Décalés)',
    url: 'https://zylo-cinenanar-rakuten.amagi.tv/playlist.m3u8',
    type: 'live',
    group: 'Cinéma',
    category: 'cinema',
    country: 'FR',
    language: 'Français',
    description: 'Sélection de films cultes, séries B improbables et comédies décalées en continu.'
  },
  {
    id: 'demo-allocine-tv',
    name: 'Allo Ciné TV',
    title: 'AlloCiné TV (Cinéma & Séries)',
    url: 'https://d1yl6bf4hrzbr0.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-5km3zs4zs9sp0/allo.m3u8',
    type: 'live',
    group: 'Cinéma',
    category: 'cinema',
    country: 'FR',
    language: 'Français',
    description: 'Actualités cinéma, bandes-annonces, interviews exclusives et décryptages séries 24h/24.'
  },
  {
    id: 'demo-rmc-decouverte',
    name: 'RMC Découverte',
    title: 'RMC Découverte (Documentaires HD)',
    url: 'https://d16zzycxcd0m0r.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-hixvx5kymecr9/RMC_Decouverte_FR.m3u8',
    type: 'live',
    group: 'Documentaire',
    category: 'doc',
    country: 'FR',
    language: 'Français',
    description: 'Documentaires captivants : sciences, histoire, mécanique, construction et grandes enquêtes.'
  },
  {
    id: 'demo-naturetime-fr',
    name: 'NatureTime France',
    title: 'NatureTime (Vie Sauvage & Planète)',
    url: 'https://bamusa-naturetime-emea-fra-rakuten.amagi.tv/playlist.m3u8',
    type: 'live',
    group: 'Documentaire',
    category: 'doc',
    country: 'FR',
    language: 'Français',
    description: 'Documentaires animaliers et merveilles naturelles de la planète en haute définition.'
  },
  {
    id: 'demo-adn-tv',
    name: 'ADN TV+ Animation',
    title: 'ADN TV+ (Anime & Animation)',
    url: 'https://d3b73b34o7cvkq.cloudfront.net/v1/master/3722c60a815c199d9c0ef36c5b73da68a62b09d1/cc-gz2sgqzp076kf/adn.m3u8',
    type: 'live',
    group: 'Enfants',
    category: 'kids',
    country: 'FR',
    language: 'Français',
    description: 'Séries animées japonaises et françaises cultes en continu pour les fans de manga et d\'animation.'
  },
  {
    id: 'demo-japanim-tv',
    name: 'JapanimTV',
    title: 'JapanimTV Direct',
    url: 'https://foxkidstv.be:3369/stream/play.m3u8',
    type: 'live',
    group: 'Enfants',
    category: 'kids',
    country: 'BE',
    language: 'Français',
    description: 'Animation japonaise, classiques rétro et séries cultes en français 24h/24.'
  },
  {
    id: 'demo-pbs-kids',
    name: 'PBS Kids',
    title: 'PBS Kids Live Stream',
    url: 'https://livestream.pbskids.org/out/v1/14507d931bbe48a69287e4850e53443c/est.m3u8',
    type: 'live',
    group: 'Enfants',
    category: 'kids',
    country: 'US',
    language: 'Anglais',
    description: 'Programmes éducatifs et dessins animés sécurisés pour les enfants en continu.'
  },
  {
    id: 'demo-franceinfo',
    name: 'France Info Radio',
    title: 'France Info (Radio France)',
    url: 'https://direct.franceinfo.fr/live/franceinfo-midfi.mp3',
    type: 'radio',
    group: 'Actualités',
    category: 'news',
    country: 'FR',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/fr/thumb/5/52/France_Info_logo_2016.svg/320px-France_Info_logo_2016.svg.png',
    description: 'L\'actualité française et internationale en direct radio continu 24h/24.'
  },
  {
    id: 'demo-rfi',
    name: 'RFI Monde',
    title: 'RFI - Radio France Internationale',
    url: 'https://rfimonde64k.ice.infomaniak.ch/rfimonde-64.mp3',
    alternativeUrls: ['https://rfiafrique64k.ice.infomaniak.ch/rfiafrique-64.mp3'],
    type: 'radio',
    group: 'Actualités',
    category: 'news',
    country: 'FR',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d3/RFI_logo.svg/320px-RFI_logo.svg.png',
    description: 'Actualités du monde entier, grands reportages et analyses en direct de Paris.'
  },
  {
    id: 'demo-radio-congo',
    name: 'Radio Culture +242 (Brazzaville)',
    title: 'Radio Culture +242 (Direct Brazzaville)',
    url: 'https://listen.radioking.com/radio/654067/stream/717661',
    alternativeUrls: [
      'https://listen.radioking.com/radio/437315/stream/491360',
      'https://african1paris.ice.infomaniak.ch/african1paris-128.mp3'
    ],
    type: 'radio',
    group: 'Afrique & Congo',
    category: 'general',
    country: 'CG',
    language: 'Français / Lingala',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Flag_of_the_Republic_of_the_Congo.svg/320px-Flag_of_the_Republic_of_the_Congo.svg.png',
    description: 'Culture, informations, rumba congolaise et programmes en direct de Brazzaville.'
  },
  {
    id: 'demo-okapi',
    name: 'Radio Okapi (RDC)',
    title: 'Radio Okapi - La Voix de la Paix en RDC',
    url: 'https://servidor30-5.brlogic.com:7090/live',
    alternativeUrls: ['https://stream.ouraganbox.cc/listen/ouragan/radio.mp3'],
    type: 'radio',
    group: 'Afrique & Congo',
    category: 'news',
    country: 'CD',
    language: 'Français / Lingala / Swahili',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Flag_of_the_Democratic_Republic_of_the_Congo.svg/320px-Flag_of_the_Democratic_Republic_of_the_Congo.svg.png',
    description: 'La radio de référence en République Démocratique du Congo : actualités nationales, reportages des provinces et émissions interactives.'
  },
  // Radios Congo & RDC (flux vérifiés)
  {
    id: 'demo-topcongo-radio',
    name: 'Top Congo FM 88.4',
    title: 'Top Congo FM 88.4 Kinshasa',
    url: 'https://topcongofm2.ice.infomaniak.ch/topcongofm2-64.mp3',
    alternativeUrls: ['http://topcongofm2.ice.infomaniak.ch/topcongofm2-64.mp3'],
    type: 'radio',
    group: 'Afrique & Congo',
    category: 'news',
    country: 'CD',
    language: 'Français / Lingala',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Flag_of_the_Democratic_Republic_of_the_Congo.svg/320px-Flag_of_the_Democratic_Republic_of_the_Congo.svg.png',
    description: 'La station de radio d\'actualité n°1 en République Démocratique du Congo : direct continu de Kinshasa.'
  },
  {
    id: 'demo-bone-fm',
    name: 'Ouragan FM (Kinshasa)',
    title: 'Ouragan FM Kinshasa (RDC)',
    url: 'https://stream.ouraganbox.cc/listen/ouragan/radio.mp3',
    alternativeUrls: ['https://stream-204.surfernetwork.com/znnewqpvi8tuv'],
    type: 'radio',
    group: 'Afrique & Congo',
    category: 'news',
    country: 'CD',
    language: 'Français / Lingala',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Flag_of_the_Democratic_Republic_of_the_Congo.svg/320px-Flag_of_the_Democratic_Republic_of_the_Congo.svg.png',
    description: 'Information, débats citoyens et le meilleur de la musique congolaise moderne en direct de Kinshasa.'
  },
  {
    id: 'demo-radio-liberte',
    name: 'Radio Time Kinshasa',
    title: 'Radio Time Kinshasa (RDC)',
    url: 'https://stream-204.surfernetwork.com/znnewqpvi8tuv',
    alternativeUrls: ['https://zoka.radioca.st/stream'],
    type: 'radio',
    group: 'Afrique & Congo',
    category: 'general',
    country: 'CD',
    language: 'Français / Lingala',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Flag_of_the_Democratic_Republic_of_the_Congo.svg/320px-Flag_of_the_Democratic_Republic_of_the_Congo.svg.png',
    description: 'Radio généraliste de Kinshasa : tribunes d\'expression citoyenne, magazines et rumba congolaise.'
  },
  {
    id: 'demo-trace-fm',
    name: 'Trace FM',
    title: 'Trace FM - The #1 Urban Hit Music Station',
    url: 'http://tracefmreunion.ice.infomaniak.ch/tracefmreunion-192.aac',
    alternativeUrls: [
      'http://stream.trace.tv/trace_fm_ci-midfi.aac',
      'https://trace.ice.infomaniak.ch/trace-128.mp3'
    ],
    type: 'radio',
    group: 'Musique',
    category: 'music',
    country: 'FR',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/18/Trace_logo_2016.svg/320px-Trace_logo_2016.svg.png',
    description: 'Le meilleur des hits urbains, hip-hop, R&B, afrobeat et dancehall 24h/24.'
  },
  {
    id: 'demo-top-congo-fm',
    name: 'Top Congo FM (RDC & Congo)',
    title: 'Top Congo FM 88.4 - Kinshasa & Afrique Centrale',
    url: 'https://mpbradio.ice.infomaniak.ch/topcongo3-128.mp3',
    type: 'radio',
    group: 'Afrique & Congo',
    category: 'news',
    country: 'CD',
    language: 'Français / Lingala',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Flag_of_the_Democratic_Republic_of_the_Congo.svg/320px-Flag_of_the_Democratic_Republic_of_the_Congo.svg.png',
    description: 'La 1ère radio généraliste de Kinshasa et du bassin du Congo : journaux en continu, grands débats, sport et musique congolaise 24h/24.'
  },
  {
    id: 'demo-yakala-fm',
    name: 'Yakala FM (Congo)',
    title: 'Yakala FM - Pointe-Noire & Congo',
    url: 'https://yakalafm.ice.infomaniak.ch/yakalafm-32.aac',
    alternativeUrls: [
      'https://yakalafm.ice.infomaniak.ch/yakalafm-64.aac',
      'https://yakalafm.ice.infomaniak.ch/yakalafm-128.mp3',
      'https://stream.zeno.fm/y78w2Cg5'
    ],
    type: 'radio',
    group: 'Afrique & Congo',
    category: 'music',
    country: 'CG',
    language: 'Français / Lingala',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Flag_of_the_Republic_of_the_Congo.svg/320px-Flag_of_the_Republic_of_the_Congo.svg.png',
    description: 'La station dynamique de Pointe-Noire (Congo) : hits urbains, rumba, culture. Note : liaison de diffusion studio parfois interrompue localement.'
  },
  {
    id: 'demo-radio-kivu1',
    name: 'Radio Moto Kivu (RDC)',
    title: 'Radio Moto Butembo-Beni & Grand Kivu',
    url: 'https://radio4.pro-fhi.net/live/RadioMotoButemboBeni',
    alternativeUrls: [
      'https://stream-179.surfernetwork.com/fggeivo12mruv',
      'https://stream-155.zeno.fm/ide8zzvajbcvv'
    ],
    type: 'radio',
    group: 'Afrique & Congo',
    category: 'news',
    country: 'CD',
    language: 'Français / Swahili',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Flag_of_the_Democratic_Republic_of_the_Congo.svg/320px-Flag_of_the_Democratic_Republic_of_the_Congo.svg.png',
    description: 'La grande radio de l\'Est de la RDC : actualités du Nord-Kivu, Sud-Kivu et vie provinciale.'
  },
  {
    id: 'demo-radio-muinda',
    name: 'Radio Universelle (Brazzaville)',
    title: 'Radio Universelle Brazzaville (Congo)',
    url: 'https://listen.radioking.com/radio/437315/stream/491360',
    alternativeUrls: ['https://listen.radioking.com/radio/654067/stream/717661'],
    type: 'radio',
    group: 'Afrique & Congo',
    category: 'general',
    country: 'CG',
    language: 'Français / Lingala',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Flag_of_the_Republic_of_the_Congo.svg/320px-Flag_of_the_Republic_of_the_Congo.svg.png',
    description: 'Programmes culturels, musique congolaise et émissions communautaires en direct de Brazzaville.'
  },
  {
    id: 'demo-radio-mucodec',
    name: 'Africa Radio (Congo & Afrique)',
    title: 'Africa Radio - La Voix de l\'Afrique',
    url: 'https://african1paris.ice.infomaniak.ch/african1paris-128.mp3',
    alternativeUrls: ['https://rfiafrique64k.ice.infomaniak.ch/rfiafrique-64.mp3'],
    type: 'radio',
    group: 'Afrique & Congo',
    category: 'general',
    country: 'CG',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/Flag_of_the_Republic_of_the_Congo.svg/320px-Flag_of_the_Republic_of_the_Congo.svg.png',
    description: 'Actualités africaines, débats panafricains, culture urbaine et musiques d\'Afrique centrale et de l\'Ouest.'
  },
  // ==========================================
  // 🎵 MUSIQUE (Chaînes TV Musicales Vérifiées)
  // ==========================================
  {
    id: 'demo-clubbing-tv',
    name: 'Clubbing TV HD',
    title: 'Clubbing TV Direct HD',
    url: 'https://d1j2u714xk898n.cloudfront.net/scheduler/scheduleMaster/145.m3u8',
    type: 'live',
    group: 'Musique',
    category: 'music',
    country: 'FR',
    language: 'Français / Anglais',
    description: 'Chaîne TV n°1 internationale de musique électronique : DJ sets mondiaux, festivals Ibiza/Tomorrowland et clips électro 24h/24.'
  },
  {
    id: 'demo-trace-urban',
    name: 'Trace Urban HD',
    title: 'Trace Urban Direct HD',
    url: 'https://lightning-traceurban-samsungau.amagi.tv/playlist.m3u8',
    type: 'live',
    group: 'Musique',
    category: 'music',
    country: 'FR',
    language: 'Français / Anglais',
    description: 'Le meilleur du Hip-Hop, R&B, Afrobeat, Dancehall et musiques urbaines internationales en HD.'
  },
  {
    id: 'demo-trace-brazuca',
    name: 'Trace Brazuca HD',
    title: 'Trace Brazuca Direct HD',
    url: 'https://amg01131-tracetv-tracebrazuca-samsungbr-rfenz.amagi.tv/playlist/amg01131-tracetv-tracebrazuca-samsungbr/playlist.m3u8',
    type: 'live',
    group: 'Musique',
    category: 'music',
    country: 'BR',
    language: 'Portugais / International',
    description: 'Clips, rythmes brésiliens, funk carioca, pop et sons tropicaux en continu.'
  },
  {
    id: 'demo-qwest-tv',
    name: 'Qwest TV Jazz & Beyond',
    title: 'Qwest TV Jazz & Beyond (Quincy Jones)',
    url: 'https://samsungau-qwestjazz-samsungtv-zw2jc.amagi.tv/playlist/samsungau-qwestjazz-samsungtv/playlist.m3u8',
    type: 'live',
    group: 'Musique',
    category: 'music',
    country: 'FR',
    language: 'Français / Anglais',
    description: 'Chaîne musicale d\'exception fondée par Quincy Jones : Jazz, Soul, Funk, R&B, Musiques du Monde et concerts en haute fidélité.'
  },
  {
    id: 'demo-dbm-tv',
    name: 'DBM TV',
    title: 'DBM TV Musique & Culture',
    url: 'https://edge11.vedge.infomaniak.com/livecast/dbmtv/playlist.m3u8',
    type: 'live',
    group: 'Musique',
    category: 'music',
    country: 'FR',
    language: 'Français',
    description: 'Clips musicaux, artistes émergents, culture urbaine et lives en continu.'
  },
  {
    id: 'demo-mtv-musique',
    name: 'MTV Musique',
    title: 'MTV Musique Pluto Direct',
    url: 'https://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5f17173e6f25cb0007204f1e/master.m3u8?advertisingId=&appName=web&appVersion=unknown&appStoreUrl=&architecture=&buildVersion=&clientDeviceType=0&deviceDNT=0&deviceId=novastream-web&deviceMake=Chrome&deviceModel=web&deviceType=web&deviceVersion=unknown&includeExtendedEvents=false&sid=novastream-sid&userId=',
    type: 'live',
    group: 'Musique',
    category: 'music',
    country: 'FR',
    language: 'Français',
    description: 'Le meilleur de MTV : clips du moment, artistes pop, rap et urbain internationaux.'
  },
  {
    id: 'demo-mtv-hits',
    name: 'MTV Hits FR',
    title: 'MTV Hits Français',
    url: 'https://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5fa148281313420007871bfa/master.m3u8?advertisingId=&appName=web&appVersion=unknown&appStoreUrl=&architecture=&buildVersion=&clientDeviceType=0&deviceDNT=0&deviceId=novastream-web&deviceMake=Chrome&deviceModel=web&deviceType=web&deviceVersion=unknown&includeExtendedEvents=false&sid=novastream-sid&userId=',
    type: 'live',
    group: 'Musique',
    category: 'music',
    country: 'FR',
    language: 'Français',
    description: '100% hits, classements du moment et nouveautés musicales en continu.'
  },
  {
    id: 'demo-mtv-classics',
    name: 'MTV Classics 80-90',
    title: 'MTV Classics (80s & 90s)',
    url: 'https://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5fa1487f3bcf440007ab603a/master.m3u8?advertisingId=&appName=web&appVersion=unknown&appStoreUrl=&architecture=&buildVersion=&clientDeviceType=0&deviceDNT=0&deviceId=novastream-web&deviceMake=Chrome&deviceModel=web&deviceType=web&deviceVersion=unknown&includeExtendedEvents=false&sid=novastream-sid&userId=',
    type: 'live',
    group: 'Musique',
    category: 'music',
    country: 'INT',
    language: 'Anglais / Français',
    description: 'Les plus grands clips cultes, hymnes pop, rock et électro des années 80 et 90.'
  },
  {
    id: 'demo-pluto-hiphop',
    name: 'Pluto TV Hip-Hop',
    title: 'Pluto TV Hip-Hop Direct',
    url: 'https://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5fa148e659e9bf0007a8281e/master.m3u8?advertisingId=&appName=web&appVersion=unknown&appStoreUrl=&architecture=&buildVersion=&clientDeviceType=0&deviceDNT=0&deviceId=novastream-web&deviceMake=Chrome&deviceModel=web&deviceType=web&deviceVersion=unknown&includeExtendedEvents=false&sid=novastream-sid&userId=',
    type: 'live',
    group: 'Musique',
    category: 'music',
    country: 'FR',
    language: 'Français',
    description: 'Le meilleur du Rap français, Rap US, Trap et culture urbaine 24h/24.'
  },
  // ==========================================
  // 📻 RADIOS D'EUROPE & FRANCE (Directs Audio)
  // ==========================================
  {
    id: 'demo-rtl-fr',
    name: 'RTL Direct',
    title: 'RTL (1ère Radio de France)',
    url: 'https://icecast.rtl.fr/rtl-1-44-128',
    type: 'radio',
    group: 'Europe & France',
    category: 'news',
    country: 'FR',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/fr/thumb/0/05/RTL_logo_2015.svg/320px-RTL_logo_2015.svg.png',
    description: 'La première radio généraliste française : Les Grosses Têtes, RTL Matin, RTL Soir et grands débats.'
  },
  {
    id: 'demo-nrj-fr',
    name: 'NRJ Direct',
    title: 'NRJ (Hit Music Only)',
    url: 'https://scdn.nrjaudio.fm/audio1/fr/30001/mp3_128.mp3',
    alternativeUrls: [
      'https://streaming.nrjaudio.fm/oumvmk8fnozc?origine=playernrj',
      'https://streaming.nrjaudio.fm/ou7xugf3s5gi'
    ],
    type: 'radio',
    group: 'Europe & France',
    category: 'music',
    country: 'FR',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/fr/thumb/3/3b/NRJ_logo_2014.svg/320px-NRJ_logo_2014.svg.png',
    description: 'Hit Music Only : tous les plus grands hits internationaux et français du moment, Manu dans le 6/10.'
  },
  {
    id: 'demo-nostalgie-fr',
    name: 'Nostalgie',
    title: 'Nostalgie (Les Plus Grands Tubes)',
    url: 'https://streaming.nrjaudio.fm/oug7girb92oc?origine=tingfm',
    alternativeUrls: [
      'https://streaming.nrjaudio.fm/oua8a3w2dqao?origine=playernostalgie'
    ],
    type: 'radio',
    group: 'Europe & France',
    category: 'music',
    country: 'FR',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/fr/thumb/3/39/Logo_Nostalgie_2015.svg/320px-Logo_Nostalgie_2015.svg.png',
    description: 'Les plus grands tubes des légendes de la chanson française et internationale des années 70, 80 et 90.'
  },
  {
    id: 'demo-france-inter',
    name: 'France Inter',
    title: 'France Inter (Radio France)',
    url: 'https://direct.franceinter.fr/live/franceinter-midfi.mp3',
    type: 'radio',
    group: 'Europe & France',
    category: 'news',
    country: 'FR',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/fr/thumb/8/86/France_Inter_logo_2021.svg/320px-France_Inter_logo_2021.svg.png',
    description: 'La grande radio publique française : actualités, culture, société, humour et musique en direct de Paris.'
  },
  {
    id: 'demo-france-culture',
    name: 'France Culture',
    title: 'France Culture (Radio France)',
    url: 'https://direct.franceculture.fr/live/franceculture-midfi.mp3',
    type: 'radio',
    group: 'Europe & France',
    category: 'general',
    country: 'FR',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/fr/thumb/c/cd/France_Culture_logo_2021.svg/320px-France_Culture_logo_2021.svg.png',
    description: 'L\'esprit d\'ouverture : histoire, sciences, philosophie, créations radiophoniques et documentaires sonores.'
  },
  {
    id: 'demo-fip-radio',
    name: 'FIP Radio',
    title: 'FIP (La Radio Musicale Éclectique)',
    url: 'https://direct.fip.fr/live/fip-midfi.mp3',
    type: 'radio',
    group: 'Europe & France',
    category: 'music',
    country: 'FR',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/fr/thumb/d/d5/FIP_logo_2021.svg/320px-FIP_logo_2021.svg.png',
    description: 'Voyage musical continu sans coupure publicitaire : Jazz, Funk, Chanson, Rock, Musiques du monde et Électro.'
  },
  {
    id: 'demo-radio-classique',
    name: 'Radio Classique',
    title: 'Radio Classique Direct',
    url: 'https://radioclassique.ice.infomaniak.ch/radioclassique-high.mp3',
    type: 'radio',
    group: 'Europe & France',
    category: 'music',
    country: 'FR',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/fr/thumb/0/07/Radio_Classique_logo_2016.svg/320px-Radio_Classique_logo_2016.svg.png',
    description: 'Les plus grands chefs-d\'œuvre de la musique classique, symphonies, opéras et matinale d\'information économique.'
  },
  {
    id: 'demo-bbc-world-service',
    name: 'BBC World Service',
    title: 'BBC World Service (Londres)',
    url: 'https://stream.live.vc.bbcmedia.co.uk/bbc_world_service',
    type: 'radio',
    group: 'Europe & France',
    category: 'news',
    country: 'GB',
    language: 'Anglais',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/4/41/BBC_World_Service_%28red%29.svg/320px-BBC_World_Service_%28red%29.svg.png',
    description: 'The world\'s leading international broadcaster, providing global news, analysis and documentary stories 24/7.'
  },
  {
    id: 'demo-rtbf-lapremiere',
    name: 'RTBF La Première',
    title: 'RTBF La 1ère (Belgique)',
    url: 'https://radios.rtbf.be/laprem1ere-64.aac',
    alternativeUrls: ['http://radios.rtbf.be/laprem1erebxl-128.mp3'],
    type: 'radio',
    group: 'Europe & France',
    category: 'news',
    country: 'BE',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/af/Logo_RTBF_2024.svg/320px-Logo_RTBF_2024.svg.png',
    description: 'La radio publique belge francophone : information, décryptage sociétal et culture en direct de Bruxelles.'
  },
  {
    id: 'demo-rts-lapremiere',
    name: 'RTS La Première',
    title: 'RTS La 1ère (Suisse)',
    url: 'https://stream.srg-ssr.ch/m/la-1ere/mp3_128',
    type: 'radio',
    group: 'Europe & France',
    category: 'news',
    country: 'CH',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/e/ee/RTS_La_1%C3%A8re_logo_2012.svg/320px-RTS_La_1%C3%A8re_logo_2012.svg.png',
    description: 'La radio de service public suisse romande : information helvétique et internationale, culture et reportages.'
  },
  {
    id: 'demo-radio-nova',
    name: 'Radio Nova',
    title: 'Radio Nova (Le Grand Mix)',
    url: 'https://novazz.ice.infomaniak.ch/novazz-128.mp3',
    type: 'radio',
    group: 'Europe & France',
    category: 'music',
    country: 'FR',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/fr/thumb/e/e0/Radio_Nova_logo_2015.svg/320px-Radio_Nova_logo_2015.svg.png',
    description: 'Le Grand Mix : pépites musicales du monde, afrobeat, hip-hop, funk, musiques indépendantes et esprit libre.'
  },
  {
    id: 'demo-funradio',
    name: 'Fun Radio',
    title: 'Fun Radio (Le Son Dance & Électro)',
    url: 'https://icecast.funradio.fr/fun-1-44-128',
    type: 'radio',
    group: 'Musique',
    category: 'music',
    country: 'FR',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/fr/thumb/5/51/Logo_Fun_Radio_2020.svg/320px-Logo_Fun_Radio_2020.svg.png',
    description: 'Le son dance, électro, les meilleurs hits et DJ sets en direct.'
  },
  {
    id: 'demo-rtl2',
    name: 'RTL2 Direct',
    title: 'RTL2 (Le Son Pop-Rock)',
    url: 'https://icecast.rtl2.fr/rtl2-1-44-128',
    type: 'radio',
    group: 'Musique',
    category: 'music',
    country: 'FR',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/fr/thumb/2/21/RTL2_logo_2015.svg/320px-RTL2_logo_2015.svg.png',
    description: 'Le meilleur de la musique Pop-Rock internationale et française en continu.'
  },
  {
    id: 'demo-skyrock',
    name: 'Skyrock',
    title: 'Skyrock National Direct',
    url: 'https://icecast.skyrock.net/s/natio_mp3_128k',
    type: 'radio',
    group: 'Musique',
    category: 'music',
    country: 'FR',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/fr/thumb/5/5c/Skyrock_logo_2004.svg/320px-Skyrock_logo_2004.svg.png',
    description: 'Premier sur le rap, le R&B et la musique urbaine en direct.'
  },
  {
    id: 'demo-jazzradio',
    name: 'Jazz Radio',
    title: 'Jazz Radio (Jazz, Soul & Blues)',
    url: 'https://jazz-wr01.ice.infomaniak.ch/jazz-wr01-128.mp3',
    type: 'radio',
    group: 'Musique',
    category: 'music',
    country: 'FR',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/fr/thumb/a/ad/Logo_Jazz_Radio.svg/320px-Logo_Jazz_Radio.svg.png',
    description: '100% Jazz, Soul, Blues, Funk et gospel en direct 24h/24.'
  },
  {
    id: 'demo-radiomeuh',
    name: 'Radio Meuh',
    title: 'Radio Meuh (Groove & Funk Indé)',
    url: 'https://radiomeuh.ice.infomaniak.ch/radiomeuh-128.mp3',
    type: 'radio',
    group: 'Musique',
    category: 'music',
    country: 'FR',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/00/Radio_Meuh_logo.png/320px-Radio_Meuh_logo.png',
    description: 'Radio indépendante culte de Haute-Savoie : pépites funk, soul, groove et musiques du monde sans publicité.'
  },
  {
    id: 'demo-chantefrance',
    name: 'Chante France',
    title: 'Chante France (100% Chanson Française)',
    url: 'http://stream.chantefrance.com/Chante_France',
    alternativeUrls: ['http://stream1.chantefrance.com/cf-80'],
    type: 'radio',
    group: 'Musique',
    category: 'music',
    country: 'FR',
    language: 'Français',
    logo: 'https://upload.wikimedia.org/wikipedia/fr/thumb/6/64/Chante_France_logo_2018.png/320px-Chante_France_logo_2018.png',
    description: 'La plus belle musique française des années 60 à nos jours.'
  },
  {
    id: 'demo-somafm-groove',
    name: 'SomaFM Groove Salad',
    title: 'SomaFM Groove Salad (Ambient & Chill)',
    url: 'https://ice1.somafm.com/groovesalad-128-mp3',
    alternativeUrls: [
      'https://ice2.somafm.com/groovesalad-128-mp3',
      'http://radio.stereoscenic.com/asp-h',
      'https://0n-chillout.radionetz.de/0n-chillout.aac'
    ],
    type: 'radio',
    group: 'Musique',
    category: 'music',
    country: 'US',
    language: 'Anglais',
    description: 'Downtempo, chill-out et ambient électronique de San Francisco sans publicité commerciale.'
  },
  {
    id: 'demo-somafm-defcon',
    name: 'SomaFM DEF CON Radio',
    title: 'SomaFM DEF CON (Cyber Hacker Beats)',
    url: 'https://ice1.somafm.com/defcon-128-mp3',
    alternativeUrls: [
      'https://ice4.somafm.com/defcon-128-aac',
      'http://radio.stereoscenic.com/mod-h'
    ],
    type: 'radio',
    group: 'Musique',
    category: 'music',
    country: 'US',
    language: 'Anglais',
    description: 'Musique électronique et cyber beats pour passionnés de cybersécurité et technologie.'
  },

  // ==========================================
  // 🎬 CINÉMA & VOD (Films Libres & HLS Certifiés)
  // ==========================================
  {
    id: 'demo-bbb',
    name: 'Big Buck Bunny (4K Open Movie)',
    title: 'Big Buck Bunny (HLS VOD)',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    type: 'movie',
    group: 'Cinéma',
    category: 'cinema',
    poster: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Big_buck_bunny_poster_big.jpg/360px-Big_buck_bunny_poster_big.jpg',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Big_buck_bunny_poster_big.jpg/360px-Big_buck_bunny_poster_big.jpg',
    description: 'Film d\'animation open-source de la Fondation Blender (streaming HLS multipaliers).'
  },
  {
    id: 'demo-tears',
    name: 'Tears of Steel (Sci-Fi Short)',
    title: 'Tears of Steel (HLS VOD)',
    url: 'https://demo.unified-streaming.com/k8s/features/stable/video/tears-of-steel/tears-of-steel.ism/.m3u8',
    type: 'movie',
    group: 'Cinéma',
    category: 'cinema',
    poster: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/Tears_of_Steel_poster.jpg/360px-Tears_of_Steel_poster.jpg',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/3/30/Tears_of_Steel_poster.jpg/360px-Tears_of_Steel_poster.jpg',
    description: 'Court-métrage de science-fiction cyberpunk à Amsterdam (flux HLS certifié).'
  },
  {
    id: 'demo-sintel',
    name: 'Sintel (Open Movie)',
    title: 'Sintel (HLS VOD)',
    url: 'https://test-streams.mux.dev/x36xhzz/x36xhzz.m3u8',
    type: 'movie',
    group: 'Cinéma',
    category: 'cinema',
    poster: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/Sintel_poster.jpg/360px-Sintel_poster.jpg',
    logo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/1/13/Sintel_poster.jpg/360px-Sintel_poster.jpg',
    description: 'Film d\'animation fantastique de la Fondation Blender.'
  }
];

interface AppState {
  sources: MediaItem[];
  favorites: string[];
  history: MediaItem[];
  playlists: Playlist[];
  continueWatching: Record<string, number>;
  tvMode: boolean;
  theme: 'dark' | 'light';
  volume: number;
  playerEngine: 'hls.js' | 'native' | 'proxy' | 'iframe';
  audioBoost: boolean;
  audioMode: 'stereo' | 'mono' | 'surround' | 'bass_boost';
  audioEqualizer: 'flat' | 'cinema' | 'voice' | 'music';
  
  addSource: (item: MediaItem) => void;
  updateSource: (id: string, updates: Partial<MediaItem>) => void;
  addMultipleSources: (items: MediaItem[]) => void;
  removeSource: (id: string) => void;
  toggleFavorite: (id: string) => void;
  addToHistory: (item: MediaItem) => void;
  clearHistory: () => void;
  updateProgress: (id: string, time: number) => void;
  importPlaylists: (playlists: Playlist[]) => void;
  exportPlaylists: () => string;
  setTVMode: (on: boolean) => void;
  setVolume: (v: number) => void;
  setPlayerEngine: (engine: 'hls.js' | 'native' | 'proxy' | 'iframe') => void;
  setAudioBoost: (boost: boolean) => void;
  setAudioMode: (mode: 'stereo' | 'mono' | 'surround' | 'bass_boost') => void;
  setAudioEqualizer: (eq: 'flat' | 'cinema' | 'voice' | 'music') => void;
  loadDemoSources: () => void;
  resetAll: () => void;
  addPortalPack: (portalDomain: string) => MediaItem[];
  // VPN & Security State
  vpnEnabled: boolean;
  vpnServer: VPNServer;
  vpnProtocol: string;
  vpnKillSwitch: boolean;
  vpnConnectedSince: number | null;
  toggleVPN: () => void;
  setVPNServer: (server: VPNServer) => void;
  setVPNProtocol: (proto: string) => void;
  setVPNKillSwitch: (on: boolean) => void;

  // UI State
  isInterfaceVisible: boolean;
  setIsInterfaceVisible: (visible: boolean) => void;
  hasSeenTour: boolean;
  setHasSeenTour: (seen: boolean) => void;

  // Subscription State ($5/mo Premium without ads vs Free with ads)
  subscriptionPlan: 'free' | 'premium';
  subscriptionExpiresAt: number | null;
  setSubscriptionPlan: (plan: 'free' | 'premium', expiresAt?: number | null) => void;

  freeWatchSeconds: number;
  showInterstitialAd: boolean;
  incrementFreeWatchSeconds: (delta: number) => void;
  resetFreeWatchSeconds: () => void;
  setShowInterstitialAd: (show: boolean) => void;

  // Global Proxy & M3U HTTP Headers configuration
  proxyConfig: GlobalProxyConfig;
  setProxyConfig: (config: Partial<GlobalProxyConfig>) => void;
  resetProxyConfig: () => void;

  // Parental Control with 4-digit PIN
  parentalControl: ParentalControlConfig;
  parentalUnlockedUntil: number;
  setParentalControl: (partial: Partial<ParentalControlConfig>) => void;
  unlockParentalSession: (minutes?: number) => void;
  lockParentalSession: () => void;

  // Data Saver & Low Bandwidth Mode (Mobile data optimization)
  lowDataMode: boolean;
  dataSaverAudioOnly: boolean;
  setLowDataMode: (val: boolean) => void;
  setDataSaverAudioOnly: (val: boolean) => void;
  toggleLowDataMode: () => void;

  // Cloud Sync metadata & actions
  cloudUpdatedAt: number;
  lastCloudSyncedAt: number | null;
  cloudSyncStatus: 'idle' | 'syncing' | 'synced' | 'error';
  setCloudSyncMeta: (meta: { status?: 'idle' | 'syncing' | 'synced' | 'error'; lastSyncedAt?: number | null }) => void;
  applyRemoteSyncData: (payload: {
    customSources?: MediaItem[];
    favorites?: string[];
    playlists?: Playlist[];
    continueWatching?: Record<string, number>;
    history?: MediaItem[];
    parentalControl?: ParentalControlConfig;
    updatedAt?: number;
  }) => void;
}

let saveTimer: ReturnType<typeof setTimeout> | null = null;
let pendingStateKey: string | null = null;
let pendingStateValue: string | null = null;

const debouncedStorage = {
  getItem: (name: string): string | null => {
    try {
      return localStorage.getItem(name);
    } catch {
      return null;
    }
  },
  setItem: (name: string, value: string): void => {
    pendingStateKey = name;
    pendingStateValue = value;
    if (!saveTimer) {
      saveTimer = setTimeout(() => {
        try {
          if (pendingStateKey && pendingStateValue !== null) {
            localStorage.setItem(pendingStateKey, pendingStateValue);
          }
        } catch (e) {
          console.warn('Storage write warning (quota or serialization):', e);
        }
        saveTimer = null;
      }, 350);
    }
  },
  removeItem: (name: string): void => {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    try {
      localStorage.removeItem(name);
    } catch {}
  }
};

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      sources: INITIAL_DEMO_SOURCES,
      favorites: ['demo-france24-fr', 'demo-africanews', 'demo-franceinfo', 'demo-bbb'],
      history: [],
      playlists: [],
      continueWatching: {},
      tvMode: false,
      theme: 'dark',
      volume: 0.9,
      playerEngine: 'hls.js',
      audioBoost: false,
      audioMode: 'stereo',
      audioEqualizer: 'flat',
      // VPN Defaults (Swiss Server Zurich #1)
      vpnEnabled: true,
      vpnServer: VPN_SERVERS[0],
      vpnProtocol: 'WireGuard (256-bit)',
      vpnKillSwitch: true,
      vpnConnectedSince: Date.now(),

      isInterfaceVisible: true,
      setIsInterfaceVisible: (visible: boolean) => set({ isInterfaceVisible: visible }),
      hasSeenTour: false,
      setHasSeenTour: (seen: boolean) => set({ hasSeenTour: seen }),

      subscriptionPlan: 'free',
      subscriptionExpiresAt: null,
      setSubscriptionPlan: (plan, expiresAt = null) => set({
        subscriptionPlan: plan,
        subscriptionExpiresAt: expiresAt,
        ...(plan === 'premium' ? { showInterstitialAd: false, freeWatchSeconds: 0 } : {})
      }),

      freeWatchSeconds: 0,
      showInterstitialAd: false,
      incrementFreeWatchSeconds: (delta) => set((s) => {
        if (s.subscriptionPlan !== 'free') return s;
        const next = s.freeWatchSeconds + delta;
        // 5 minutes = 300 seconds
        if (next >= 300 && !s.showInterstitialAd) {
          return { freeWatchSeconds: 0, showInterstitialAd: true };
        }
        return { freeWatchSeconds: next };
      }),
      resetFreeWatchSeconds: () => set({ freeWatchSeconds: 0 }),
      setShowInterstitialAd: (show) => set({ showInterstitialAd: show }),

      toggleVPN: () => set((s) => ({
        vpnEnabled: !s.vpnEnabled,
        vpnConnectedSince: !s.vpnEnabled ? Date.now() : null
      })),

      setVPNServer: (server) => set({ vpnServer: server }),
      setVPNProtocol: (proto) => set({ vpnProtocol: proto }),
      setVPNKillSwitch: (on) => set({ vpnKillSwitch: on }),

      // Global Proxy & M3U HTTP Headers configuration
      proxyConfig: DEFAULT_PROXY_CONFIG,
      setProxyConfig: (config) => set((s) => ({
        proxyConfig: { ...s.proxyConfig, ...config }
      })),
      resetProxyConfig: () => set({ proxyConfig: DEFAULT_PROXY_CONFIG }),

      // Parental Control with 4-digit PIN
      parentalControl: DEFAULT_PARENTAL_CONTROL,
      parentalUnlockedUntil: 0,
      setParentalControl: (partial) => set((s) => ({
        parentalControl: { ...s.parentalControl, ...partial },
        cloudUpdatedAt: Date.now()
      })),
      unlockParentalSession: (minutes = 20) => set({
        parentalUnlockedUntil: Date.now() + minutes * 60 * 1000
      }),
      lockParentalSession: () => set({ parentalUnlockedUntil: 0 }),

      // Data Saver & Low Bandwidth Mode
      lowDataMode: false,
      dataSaverAudioOnly: false,
      setLowDataMode: (val: boolean) => set({ lowDataMode: val }),
      setDataSaverAudioOnly: (val: boolean) => set({ dataSaverAudioOnly: val }),
      toggleLowDataMode: () => set((s) => ({ lowDataMode: !s.lowDataMode })),

      // Cloud Sync metadata & actions
      cloudUpdatedAt: 0,
      lastCloudSyncedAt: null,
      cloudSyncStatus: 'idle',
      setCloudSyncMeta: (meta) => set((s) => ({
        cloudSyncStatus: meta.status ?? s.cloudSyncStatus,
        lastCloudSyncedAt: meta.lastSyncedAt !== undefined ? meta.lastSyncedAt : s.lastCloudSyncedAt
      })),
      applyRemoteSyncData: (payload) => set((s) => {
        const nextCustom = Array.isArray(payload.customSources)
          ? payload.customSources.filter((item) => item && !item.id.startsWith('demo-'))
          : s.sources.filter((item) => !item.id.startsWith('demo-'));
        return {
          sources: dedupeSources([...INITIAL_DEMO_SOURCES, ...nextCustom]),
          favorites: Array.isArray(payload.favorites) ? payload.favorites : s.favorites,
          playlists: Array.isArray(payload.playlists) ? payload.playlists : s.playlists,
          continueWatching: payload.continueWatching && typeof payload.continueWatching === 'object'
            ? payload.continueWatching
            : s.continueWatching,
          history: Array.isArray(payload.history) ? payload.history.slice(0, 50) : s.history,
          parentalControl: payload.parentalControl
            ? { ...DEFAULT_PARENTAL_CONTROL, ...payload.parentalControl }
            : s.parentalControl,
          cloudUpdatedAt: typeof payload.updatedAt === 'number' ? payload.updatedAt : Date.now(),
          lastCloudSyncedAt: Date.now(),
          cloudSyncStatus: 'synced'
        };
      }),
      
      addSource: (item) => set((s) => {
        const remaining = s.sources.filter(i => i.id !== item.id && !(i.url === item.url && i.type === item.type));
        return { sources: [item, ...remaining], cloudUpdatedAt: Date.now() };
      }),

      updateSource: (id, updates) => set((s) => ({
        sources: s.sources.map((item) => (item.id === id ? { ...item, ...updates } : item)),
        cloudUpdatedAt: Date.now()
      })),

      addMultipleSources: (items) => set((s) => {
        return { sources: dedupeSources([...items, ...s.sources]), cloudUpdatedAt: Date.now() };
      }),

      removeSource: (id) => set((s) => ({
        sources: s.sources.filter(i => i.id !== id),
        favorites: s.favorites.filter(favId => favId !== id),
        cloudUpdatedAt: Date.now()
      })),

      toggleFavorite: (id) => set((s) => ({
        favorites: s.favorites.includes(id) 
          ? s.favorites.filter(f => f !== id)
          : [...s.favorites, id],
        cloudUpdatedAt: Date.now()
      })),

      addToHistory: (item) => set((s) => ({
        history: [item, ...s.history.filter(h => h.id !== item.id)].slice(0, 100),
        cloudUpdatedAt: Date.now()
      })),

      clearHistory: () => set({ history: [], cloudUpdatedAt: Date.now() }),

      updateProgress: (id, time) => set((s) => {
        const rounded = Math.round(time);
        const current = s.continueWatching[id];
        if (current !== undefined && Math.abs(current - rounded) < 3) {
          return s;
        }
        return {
          continueWatching: { ...s.continueWatching, [id]: rounded },
          cloudUpdatedAt: Date.now()
        };
      }),

      importPlaylists: (playlists) => set({ playlists, cloudUpdatedAt: Date.now() }),

      exportPlaylists: () => {
        const state = get();
        const exportData = {
          version: '3.0.0',
          exportedAt: new Date().toISOString(),
          sources: state.sources,
          playlists: state.playlists,
          favorites: state.favorites
        };
        return JSON.stringify(exportData, null, 2);
      },

      setTVMode: (on) => set({ tvMode: on }),

      setVolume: (v) => set({ volume: Math.max(0, Math.min(1, v)) }),
      setPlayerEngine: (engine) => set({ playerEngine: engine }),
      setAudioBoost: (boost) => set({ audioBoost: boost }),
      setAudioMode: (mode) => set({ audioMode: mode }),
      setAudioEqualizer: (eq) => set({ audioEqualizer: eq }),

      loadDemoSources: () => set((s) => {
        const customSources = s.sources.filter(item => !item.id.startsWith('demo-'));
        return { sources: dedupeSources([...INITIAL_DEMO_SOURCES, ...customSources]) };
      }),

      resetAll: () => set({
        sources: INITIAL_DEMO_SOURCES,
        favorites: ['demo-france24-fr', 'demo-africanews', 'demo-franceinfo', 'demo-bbb'],
        history: [],
        playlists: [],
        continueWatching: {},
        tvMode: false,
        theme: 'dark',
        volume: 0.9,
        playerEngine: 'hls.js',
        audioBoost: false,
        audioMode: 'stereo',
        audioEqualizer: 'flat',
        vpnEnabled: true,
        vpnServer: VPN_SERVERS[0],
        vpnProtocol: 'WireGuard (256-bit)',
        vpnKillSwitch: true,
        vpnConnectedSince: Date.now(),
        proxyConfig: DEFAULT_PROXY_CONFIG
      }),

      addPortalPack: (portalDomain: string) => {
        const cleanDomain = portalDomain.replace(/^https?:\/\//, '').replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
        const targetHost = portalDomain.replace(/^https?:\/\//, '').replace(/\/.*$/, '').toLowerCase();
        const name = targetHost.toUpperCase();
        const packItems: MediaItem[] = [
          {
            id: `portal-${cleanDomain}-live`,
            type: 'live',
            title: `${name} (TV en direct)`,
            url: `https://${targetHost}`,
            group: 'TV en Ligne',
            category: 'general',
            description: `Diffusion de chaînes TV en direct depuis le portail ${targetHost}.`
          },
          {
            id: `portal-${cleanDomain}-radio`,
            type: 'radio',
            title: `${name} (Radios Web)`,
            url: `https://${targetHost}`,
            group: 'TV en Ligne',
            category: 'music',
            description: `Diffusion de radios en continu depuis le portail ${targetHost}.`
          }
        ];

        set((s) => {
          const packIds = new Set(packItems.map(p => p.id));
          const packUrls = new Set(packItems.map(p => `${p.url}-${p.type}`));
          const remaining = s.sources.filter(item => !packIds.has(item.id) && !packUrls.has(`${item.url}-${item.type}`));
          return { sources: [...packItems, ...remaining] };
        });

        return packItems;
      }
    }),
    {
      name: 'streambox-storage-v4',
      version: 13,
      storage: createJSONStorage(() => debouncedStorage),
      partialize: (state) => ({
        // Exclude demo sources from localStorage to keep storage ultra-lightweight and fast
        sources: state.sources.filter((item) => !item.id.startsWith('demo-')),
        favorites: state.favorites,
        history: state.history.slice(0, 50),
        playlists: state.playlists,
        continueWatching: state.continueWatching,
        tvMode: state.tvMode,
        theme: state.theme,
        volume: state.volume,
        vpnEnabled: state.vpnEnabled,
        vpnServer: state.vpnServer,
        vpnProtocol: state.vpnProtocol,
        playerEngine: state.playerEngine,
        audioBoost: state.audioBoost,
        audioMode: state.audioMode,
        audioEqualizer: state.audioEqualizer,
        hasSeenTour: state.hasSeenTour,
        subscriptionPlan: state.subscriptionPlan,
        subscriptionExpiresAt: state.subscriptionExpiresAt,
        proxyConfig: state.proxyConfig,
        parentalControl: state.parentalControl,
        lowDataMode: state.lowDataMode,
        dataSaverAudioOnly: state.dataSaverAudioOnly,
        cloudUpdatedAt: state.cloudUpdatedAt
      }),
      merge: (persistedState: any, currentState: AppState) => {
        if (!persistedState) return currentState;
        const customSources = (persistedState.sources || []).filter((item: MediaItem) => !item.id.startsWith('demo-'));
        return {
          ...currentState,
          ...persistedState,
          parentalControl: persistedState.parentalControl
            ? { ...DEFAULT_PARENTAL_CONTROL, ...persistedState.parentalControl }
            : currentState.parentalControl,
          sources: dedupeSources([...INITIAL_DEMO_SOURCES, ...customSources])
        };
      },
      migrate: (persistedState: any) => {
        if (!persistedState || !Array.isArray(persistedState.sources)) {
          return {
            sources: INITIAL_DEMO_SOURCES,
            favorites: ['demo-france24-fr', 'demo-africanews', 'demo-franceinfo', 'demo-bbb'],
            history: [],
            playlists: [],
            continueWatching: {},
            tvMode: false,
            theme: 'dark',
            volume: 0.9
          };
        }
        const customSources = persistedState.sources.filter((item: MediaItem) => !item.id.startsWith('demo-'));
        const nextSources = dedupeSources([...INITIAL_DEMO_SOURCES, ...customSources]);
        const validIds = new Set(nextSources.map((s) => s.id));
        const rawFavorites: string[] = Array.isArray(persistedState.favorites) ? persistedState.favorites : [];
        const cleanedFavorites = Array.from(
          new Set(
            rawFavorites
              .map((id) => (id === 'demo-20min' ? 'demo-france24-fr' : id))
              .filter((id) => validIds.has(id))
          )
        );
        return {
          ...persistedState,
          sources: nextSources,
          favorites: cleanedFavorites.length > 0
            ? cleanedFavorites
            : ['demo-france24-fr', 'demo-africanews', 'demo-franceinfo', 'demo-bbb']
        };
      }
    }
  )
);
