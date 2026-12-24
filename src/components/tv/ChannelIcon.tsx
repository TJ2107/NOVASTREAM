import React, { useState, useEffect } from 'react';
import {
  Tv,
  Newspaper,
  Trophy,
  Film,
  Music,
  Trees,
  Sparkles,
  Globe,
  Flame
} from 'lucide-react';
import type { MediaItem } from '../../store/useAppStore';

export type ChannelGlyph =
  | 'tv'
  | 'news'
  | 'sport'
  | 'cinema'
  | 'music'
  | 'doc'
  | 'kids'
  | 'globe'
  | 'flame';

interface ChannelBrandSpec {
  code: string;
  sub?: string;
  bgFrom: string;
  bgTo: string;
  accent: string;
  glyph: ChannelGlyph;
}

const CHANNEL_BRANDS: Record<string, ChannelBrandSpec> = {
  // Sport
  'demo-pluto-sports-fr': {
    code: 'PLUTO',
    sub: 'SPORT',
    bgFrom: '#0f172a',
    bgTo: '#1e1b4b',
    accent: '#38bdf8',
    glyph: 'sport'
  },
  'demo-equidia': {
    code: 'EQD',
    sub: 'TURF',
    bgFrom: '#064e3b',
    bgTo: '#022c22',
    accent: '#a3e635',
    glyph: 'sport'
  },
  'demo-fifa-plus-fr': {
    code: 'FIFA+',
    sub: 'FOOT',
    bgFrom: '#172554',
    bgTo: '#090d1f',
    accent: '#fbbf24',
    glyph: 'sport'
  },
  'demo-trace-sport-stars': {
    code: 'TRACE',
    sub: 'STARS',
    bgFrom: '#27272a',
    bgTo: '#18181b',
    accent: '#fb923c',
    glyph: 'sport'
  },
  'demo-bellator-mma': {
    code: 'MMA',
    sub: 'COMBAT',
    bgFrom: '#450a0a',
    bgTo: '#180505',
    accent: '#ef4444',
    glyph: 'flame'
  },
  'demo-motorvision': {
    code: 'MOTO',
    sub: 'AUTO',
    bgFrom: '#1f2937',
    bgTo: '#0f172a',
    accent: '#f97316',
    glyph: 'flame'
  },
  'demo-pluto-extreme': {
    code: 'XTRM',
    sub: 'LIVE',
    bgFrom: '#312e81',
    bgTo: '#0f172a',
    accent: '#22d3ee',
    glyph: 'flame'
  },
  'demo-pluto-padel': {
    code: 'PADEL',
    sub: 'TV',
    bgFrom: '#134e4a',
    bgTo: '#042f2e',
    accent: '#bef264',
    glyph: 'sport'
  },
  'demo-wpt-poker': {
    code: 'WPT',
    sub: 'POKER',
    bgFrom: '#1e293b',
    bgTo: '#09090b',
    accent: '#facc15',
    glyph: 'sport'
  },
  'demo-sportsgrid': {
    code: 'SGRID',
    sub: '24/7',
    bgFrom: '#172554',
    bgTo: '#0f172a',
    accent: '#fb923c',
    glyph: 'sport'
  },
  'demo-gaming-tv': {
    code: 'ESPORT',
    sub: 'GAME',
    bgFrom: '#4c1d95',
    bgTo: '#1e1b4b',
    accent: '#f472b6',
    glyph: 'flame'
  },

  // Actualités
  'demo-france24-fr': {
    code: 'F24',
    sub: 'FR',
    bgFrom: '#0c4a6e',
    bgTo: '#082f49',
    accent: '#38bdf8',
    glyph: 'news'
  },
  'demo-france24-en': {
    code: 'F24',
    sub: 'EN',
    bgFrom: '#075985',
    bgTo: '#0c4a6e',
    accent: '#7dd3fc',
    glyph: 'news'
  },
  'demo-france24-ar': {
    code: 'F24',
    sub: 'AR',
    bgFrom: '#0c4a6e',
    bgTo: '#064e3b',
    accent: '#34d399',
    glyph: 'news'
  },
  'demo-france24-es': {
    code: 'F24',
    sub: 'ES',
    bgFrom: '#0c4a6e',
    bgTo: '#451a03',
    accent: '#fbbf24',
    glyph: 'news'
  },
  'demo-euronews-fr': {
    code: 'EURO',
    sub: 'NEWS',
    bgFrom: '#1e293b',
    bgTo: '#0f172a',
    accent: '#38bdf8',
    glyph: 'globe'
  },
  'demo-africanews': {
    code: 'AFRICA',
    sub: 'NEWS',
    bgFrom: '#27272a',
    bgTo: '#09090b',
    accent: '#ef4444',
    glyph: 'globe'
  },
  'demo-cnews': {
    code: 'CNEWS',
    sub: 'INFO',
    bgFrom: '#18181b',
    bgTo: '#09090b',
    accent: '#e11d48',
    glyph: 'news'
  },
  'demo-cnews-prime': {
    code: 'CNEWS',
    sub: 'PRIME',
    bgFrom: '#27272a',
    bgTo: '#09090b',
    accent: '#f59e0b',
    glyph: 'news'
  },
  'demo-europe1-tv': {
    code: 'E1',
    sub: 'TV',
    bgFrom: '#0f172a',
    bgTo: '#172554',
    accent: '#38bdf8',
    glyph: 'news'
  },
  'demo-dw-fr': {
    code: 'DW',
    sub: 'FR',
    bgFrom: '#1e293b',
    bgTo: '#0f172a',
    accent: '#0ea5e9',
    glyph: 'globe'
  },
  'demo-dw': {
    code: 'DW',
    sub: 'NEWS',
    bgFrom: '#1e293b',
    bgTo: '#09090b',
    accent: '#22d3ee',
    glyph: 'globe'
  },
  'demo-bloomberg-eu': {
    code: 'BBG',
    sub: 'EU',
    bgFrom: '#18181b',
    bgTo: '#09090b',
    accent: '#f59e0b',
    glyph: 'news'
  },
  'demo-cna-news': {
    code: 'CNA',
    sub: '24/7',
    bgFrom: '#450a0a',
    bgTo: '#18181b',
    accent: '#fb7185',
    glyph: 'news'
  },
  'demo-cbs-news': {
    code: 'CBS',
    sub: 'NEWS',
    bgFrom: '#172554',
    bgTo: '#090d1f',
    accent: '#60a5fa',
    glyph: 'news'
  },

  // Europe & France
  'demo-bfmtv': {
    code: 'BFM',
    sub: 'TV',
    bgFrom: '#1e3a8a',
    bgTo: '#0f172a',
    accent: '#38bdf8',
    glyph: 'news'
  },
  'demo-bfm-business': {
    code: 'BFM',
    sub: 'BIZ',
    bgFrom: '#1e293b',
    bgTo: '#090d1f',
    accent: '#fbbf24',
    glyph: 'news'
  },
  'demo-bfm2': {
    code: 'BFM2',
    sub: 'LIVE',
    bgFrom: '#1d4ed8',
    bgTo: '#172554',
    accent: '#7dd3fc',
    glyph: 'news'
  },
  'demo-tv5monde': {
    code: 'TV5',
    sub: 'MONDE',
    bgFrom: '#1e1b4b',
    bgTo: '#0f172a',
    accent: '#38bdf8',
    glyph: 'globe'
  },
  'demo-figaro-tv': {
    code: 'FIGARO',
    sub: 'IDF',
    bgFrom: '#0f172a',
    bgTo: '#1e293b',
    accent: '#60a5fa',
    glyph: 'news'
  },
  'demo-tv-monaco': {
    code: 'TVMC',
    sub: 'HD',
    bgFrom: '#7f1d1d',
    bgTo: '#18181b',
    accent: '#fbbf24',
    glyph: 'tv'
  },
  'demo-rmc-story': {
    code: 'RMC',
    sub: 'STORY',
    bgFrom: '#1e293b',
    bgTo: '#0f172a',
    accent: '#ef4444',
    glyph: 'tv'
  },
  'demo-rmc-life': {
    code: 'RMC',
    sub: 'LIFE',
    bgFrom: '#4c1d95',
    bgTo: '#1e1b4b',
    accent: '#fb7185',
    glyph: 'tv'
  },
  'demo-bx1': {
    code: 'BX1',
    sub: 'BE',
    bgFrom: '#27272a',
    bgTo: '#09090b',
    accent: '#fbbf24',
    glyph: 'news'
  },
  'demo-telesambre': {
    code: 'SAMBRE',
    sub: 'BE',
    bgFrom: '#115e59',
    bgTo: '#042f2e',
    accent: '#f59e0b',
    glyph: 'tv'
  },
  'demo-canal-z': {
    code: 'Z',
    sub: 'ECO',
    bgFrom: '#0f172a',
    bgTo: '#1e293b',
    accent: '#34d399',
    glyph: 'news'
  },

  // Afrique & Congo
  'demo-africa24': {
    code: 'A24',
    sub: 'FR',
    bgFrom: '#7f1d1d',
    bgTo: '#1c1917',
    accent: '#fbbf24',
    glyph: 'globe'
  },
  'demo-africa24-en': {
    code: 'A24',
    sub: 'EN',
    bgFrom: '#7f1d1d',
    bgTo: '#0f172a',
    accent: '#38bdf8',
    glyph: 'globe'
  },
  'demo-africa24-sport': {
    code: 'A24',
    sub: 'SPORT',
    bgFrom: '#065f46',
    bgTo: '#022c22',
    accent: '#fbbf24',
    glyph: 'sport'
  },
  'demo-evitv': {
    code: 'EVI',
    sub: 'RDC',
    bgFrom: '#1e3a8a',
    bgTo: '#0f172a',
    accent: '#facc15',
    glyph: 'tv'
  },
  'demo-espoir-tv': {
    code: 'ESPOIR',
    sub: 'RDC',
    bgFrom: '#312e81',
    bgTo: '#172554',
    accent: '#fbbf24',
    glyph: 'tv'
  },
  'demo-lollywood-hd': {
    code: 'LOLLY',
    sub: 'CINÉ',
    bgFrom: '#701a75',
    bgTo: '#2e1065',
    accent: '#facc15',
    glyph: 'cinema'
  },
  'demo-rlpro-tv': {
    code: 'RLPRO',
    sub: 'RDC',
    bgFrom: '#1e293b',
    bgTo: '#09090b',
    accent: '#22d3ee',
    glyph: 'tv'
  },
  'demo-esaie45-tv': {
    code: 'E45',
    sub: 'CG',
    bgFrom: '#064e3b',
    bgTo: '#052e16',
    accent: '#fbbf24',
    glyph: 'tv'
  },
  'demo-crtv-news': {
    code: 'CRTV',
    sub: 'CM',
    bgFrom: '#065f46',
    bgTo: '#022c22',
    accent: '#facc15',
    glyph: 'news'
  },
  'demo-cam10-tv': {
    code: 'CAM10',
    sub: 'CM',
    bgFrom: '#14532d',
    bgTo: '#052e16',
    accent: '#fb923c',
    glyph: 'tv'
  },
  'demo-afroculture-tv': {
    code: 'AFRO',
    sub: 'CULT',
    bgFrom: '#78350f',
    bgTo: '#271203',
    accent: '#fb923c',
    glyph: 'music'
  },
  'demo-a2i-tv': {
    code: 'A2i',
    sub: 'SN',
    bgFrom: '#064e3b',
    bgTo: '#14532d',
    accent: '#fbbf24',
    glyph: 'tv'
  },

  // Cinéma, Doc & Enfants
  'demo-cine-western': {
    code: 'WEST',
    sub: 'CINÉ',
    bgFrom: '#78350f',
    bgTo: '#291505',
    accent: '#fbbf24',
    glyph: 'cinema'
  },
  'demo-screamin': {
    code: 'SCREAM',
    sub: 'THRILL',
    bgFrom: '#450a0a',
    bgTo: '#09090b',
    accent: '#ef4444',
    glyph: 'cinema'
  },
  'demo-cine-nanar': {
    code: 'NANAR',
    sub: 'CULTE',
    bgFrom: '#4c1d95',
    bgTo: '#1e1b4b',
    accent: '#fde047',
    glyph: 'cinema'
  },
  'demo-allocine-tv': {
    code: 'ALLOC',
    sub: 'CINÉ',
    bgFrom: '#422006',
    bgTo: '#18181b',
    accent: '#facc15',
    glyph: 'cinema'
  },
  'demo-rmc-decouverte': {
    code: 'RMC',
    sub: 'DOC',
    bgFrom: '#0f172a',
    bgTo: '#1e293b',
    accent: '#38bdf8',
    glyph: 'doc'
  },
  'demo-naturetime-fr': {
    code: 'NATURE',
    sub: '4K',
    bgFrom: '#14532d',
    bgTo: '#052e16',
    accent: '#4ade80',
    glyph: 'doc'
  },
  'demo-adn-tv': {
    code: 'ADN',
    sub: 'ANIME',
    bgFrom: '#172554',
    bgTo: '#090d1f',
    accent: '#38bdf8',
    glyph: 'kids'
  },
  'demo-japanim-tv': {
    code: 'JP',
    sub: 'ANIME',
    bgFrom: '#881337',
    bgTo: '#18181b',
    accent: '#fb7185',
    glyph: 'kids'
  },
  'demo-pbs-kids': {
    code: 'PBS',
    sub: 'KIDS',
    bgFrom: '#0f766e',
    bgTo: '#042f2e',
    accent: '#a3e635',
    glyph: 'kids'
  },

  // Musique TV
  'demo-clubbing-tv': {
    code: 'CLUB',
    sub: 'DANCE',
    bgFrom: '#581c87',
    bgTo: '#1e1b4b',
    accent: '#e879f9',
    glyph: 'music'
  },
  'demo-trace-urban': {
    code: 'TRACE',
    sub: 'URBAN',
    bgFrom: '#18181b',
    bgTo: '#09090b',
    accent: '#ef4444',
    glyph: 'music'
  },
  'demo-trace-brazuca': {
    code: 'TRACE',
    sub: 'BRAZ',
    bgFrom: '#064e3b',
    bgTo: '#022c22',
    accent: '#facc15',
    glyph: 'music'
  },
  'demo-qwest-tv': {
    code: 'QWEST',
    sub: 'JAZZ',
    bgFrom: '#451a03',
    bgTo: '#18181b',
    accent: '#f59e0b',
    glyph: 'music'
  },
  'demo-dbm-tv': {
    code: 'DBM',
    sub: 'MUSIC',
    bgFrom: '#4c1d95',
    bgTo: '#18181b',
    accent: '#ec4899',
    glyph: 'music'
  },
  'demo-mtv-musique': {
    code: 'MTV',
    sub: 'MUSIC',
    bgFrom: '#27272a',
    bgTo: '#09090b',
    accent: '#facc15',
    glyph: 'music'
  },
  'demo-mtv-hits': {
    code: 'MTV',
    sub: 'HITS',
    bgFrom: '#831843',
    bgTo: '#18181b',
    accent: '#f43f5e',
    glyph: 'music'
  },
  'demo-mtv-classics': {
    code: 'MTV',
    sub: '80-90',
    bgFrom: '#312e81',
    bgTo: '#0f172a',
    accent: '#38bdf8',
    glyph: 'music'
  },
  'demo-pluto-hiphop': {
    code: 'HIPHOP',
    sub: 'RAP',
    bgFrom: '#450a0a',
    bgTo: '#18181b',
    accent: '#fb923c',
    glyph: 'music'
  }
};

const FALLBACK_PALETTES = [
  { bgFrom: '#1e293b', bgTo: '#0f172a', accent: '#38bdf8' },
  { bgFrom: '#3b0764', bgTo: '#1e1b4b', accent: '#c084fc' },
  { bgFrom: '#064e3b', bgTo: '#022c22', accent: '#34d399' },
  { bgFrom: '#450a0a', bgTo: '#1c1917', accent: '#f87171' },
  { bgFrom: '#172554', bgTo: '#090d1f', accent: '#60a5fa' },
  { bgFrom: '#422006', bgTo: '#1c1917', accent: '#fbbf24' }
];

function renderGlyph(glyph: ChannelGlyph, className: string, color: string) {
  const props = { className, style: { color } };
  switch (glyph) {
    case 'news':
      return <Newspaper {...props} />;
    case 'sport':
      return <Trophy {...props} />;
    case 'cinema':
      return <Film {...props} />;
    case 'music':
      return <Music {...props} />;
    case 'doc':
      return <Trees {...props} />;
    case 'kids':
      return <Sparkles {...props} />;
    case 'globe':
      return <Globe {...props} />;
    case 'flame':
      return <Flame {...props} />;
    default:
      return <Tv {...props} />;
  }
}

function deriveFallbackSpec(
  channel: Pick<MediaItem, 'id' | 'title' | 'name' | 'category' | 'group' | 'country'>
): ChannelBrandSpec {
  const raw = (channel.name || channel.title || 'TV').trim();
  const words = raw
    .replace(/\([^)]*\)/g, '')
    .split(/[\s\-_:/|]+/)
    .filter((w) => w.length > 0);

  let code = 'TV';
  if (words.length >= 2) {
    code = `${words[0].slice(0, 3)}${words[1].slice(0, 2)}`.toUpperCase();
  } else if (words.length === 1) {
    code = words[0].slice(0, 5).toUpperCase();
  }

  let hash = 0;
  for (let i = 0; i < raw.length; i++) {
    hash = (hash * 31 + raw.charCodeAt(i)) >>> 0;
  }
  const palette = FALLBACK_PALETTES[hash % FALLBACK_PALETTES.length];

  const cat = (channel.category || '').toLowerCase();
  const grp = (channel.group || '').toLowerCase();
  let glyph: ChannelGlyph = 'tv';
  if (cat === 'news' || grp.includes('actu') || grp.includes('info')) glyph = 'news';
  else if (cat === 'sport' || grp.includes('sport')) glyph = 'sport';
  else if (cat === 'cinema' || grp.includes('ciné')) glyph = 'cinema';
  else if (cat === 'music' || grp.includes('musi')) glyph = 'music';
  else if (cat === 'doc' || grp.includes('doc')) glyph = 'doc';
  else if (cat === 'kids' || grp.includes('enfant')) glyph = 'kids';

  return {
    code,
    sub: channel.country ? channel.country.toUpperCase() : 'LIVE',
    bgFrom: palette.bgFrom,
    bgTo: palette.bgTo,
    accent: palette.accent,
    glyph
  };
}

interface ChannelIconProps {
  channel: Pick<MediaItem, 'id' | 'title' | 'name' | 'logo' | 'category' | 'group' | 'country'>;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const SIZE_CLASSES: Record<
  NonNullable<ChannelIconProps['size']>,
  { box: string; code: string; sub: string; glyph: string }
> = {
  xs: { box: 'w-6 h-6 rounded-md', code: 'text-[7px]', sub: 'hidden', glyph: 'hidden' },
  sm: { box: 'w-10 h-10 rounded-lg', code: 'text-[9.5px]', sub: 'text-[6.5px]', glyph: 'w-2.5 h-2.5' },
  md: { box: 'w-12 h-12 rounded-xl', code: 'text-[11px]', sub: 'text-[7.5px]', glyph: 'w-3 h-3' },
  lg: { box: 'w-14 h-14 rounded-xl', code: 'text-[13px]', sub: 'text-[8.5px]', glyph: 'w-3.5 h-3.5' },
  xl: { box: 'w-16 h-16 sm:w-20 sm:h-20 rounded-2xl', code: 'text-sm sm:text-base', sub: 'text-[9px]', glyph: 'w-4 h-4' }
};

export function ChannelIcon({ channel, size = 'md', className = '' }: ChannelIconProps) {
  const brand = CHANNEL_BRANDS[channel.id];
  const spec = brand || deriveFallbackSpec(channel);
  const s = SIZE_CLASSES[size];

  const hasCustomLogo = Boolean(!brand && channel.logo && !channel.logo.includes('unsplash.com'));
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [channel.id, channel.logo]);

  return (
    <div
      className={`relative shrink-0 overflow-hidden border border-white/[0.14] flex flex-col items-center justify-center select-none shadow-sm ${s.box} ${className}`}
      style={{
        background: `linear-gradient(145deg, ${spec.bgFrom} 0%, ${spec.bgTo} 100%)`
      }}
    >
      {hasCustomLogo && !imgError ? (
        <img
          src={channel.logo}
          alt={channel.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setImgError(true)}
          className="w-full h-full object-contain p-1"
        />
      ) : (
        <>
          <div
            className="absolute top-0 left-0 right-0 h-1"
            style={{ backgroundColor: spec.accent }}
          />

          <div className="absolute top-1.5 right-1.5 opacity-85">
            {renderGlyph(spec.glyph, s.glyph, spec.accent)}
          </div>

          <span
            className={`font-display font-bold tracking-tight text-white leading-none ${
              size === 'xs' ? '' : 'mt-1'
            } ${s.code}`}
          >
            {spec.code}
          </span>

          {spec.sub && (
            <span
              className={`font-mono font-semibold tracking-wider uppercase leading-none mt-0.5 opacity-90 ${s.sub}`}
              style={{ color: spec.accent }}
            >
              {spec.sub}
            </span>
          )}
        </>
      )}
    </div>
  );
}
