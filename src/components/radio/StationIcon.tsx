import React, { useState, useEffect } from 'react';
import {
  Radio,
  Newspaper,
  Music,
  Disc3,
  Mic2,
  Globe,
  Headphones,
  Waves
} from 'lucide-react';
import type { MediaItem } from '../../store/useAppStore';

export type StationGlyph =
  | 'news'
  | 'music'
  | 'vinyl'
  | 'mic'
  | 'globe'
  | 'headphones'
  | 'waves'
  | 'radio';

interface StationBrandSpec {
  code: string;
  sub?: string;
  bgFrom: string;
  bgTo: string;
  accent: string;
  glyph: StationGlyph;
}

const STATION_BRANDS: Record<string, StationBrandSpec> = {
  'demo-franceinfo': {
    code: 'info',
    sub: 'FR',
    bgFrom: '#1f1f24',
    bgTo: '#111115',
    accent: '#facc15',
    glyph: 'news'
  },
  'demo-rfi': {
    code: 'RFI',
    sub: 'MONDE',
    bgFrom: '#0f172a',
    bgTo: '#172554',
    accent: '#ef4444',
    glyph: 'globe'
  },
  'demo-radio-congo': {
    code: '+242',
    sub: 'BZV',
    bgFrom: '#064e3b',
    bgTo: '#022c22',
    accent: '#fbbf24',
    glyph: 'radio'
  },
  'demo-okapi': {
    code: 'OKAPI',
    sub: 'RDC',
    bgFrom: '#0369a1',
    bgTo: '#0c4a6e',
    accent: '#38bdf8',
    glyph: 'waves'
  },
  'demo-topcongo-radio': {
    code: 'TOP',
    sub: '88.4',
    bgFrom: '#991b1b',
    bgTo: '#450a0a',
    accent: '#fbbf24',
    glyph: 'mic'
  },
  'demo-bone-fm': {
    code: 'OUR',
    sub: 'KIN',
    bgFrom: '#312e81',
    bgTo: '#1e1b4b',
    accent: '#f59e0b',
    glyph: 'radio'
  },
  'demo-radio-liberte': {
    code: 'TIME',
    sub: 'KIN',
    bgFrom: '#9a3412',
    bgTo: '#431407',
    accent: '#fb923c',
    glyph: 'mic'
  },
  'demo-radio-kivu1': {
    code: 'MOTO',
    sub: 'KIVU',
    bgFrom: '#115e59',
    bgTo: '#042f2e',
    accent: '#2dd4bf',
    glyph: 'news'
  },
  'demo-radio-muinda': {
    code: 'UNIV',
    sub: 'BZV',
    bgFrom: '#92400e',
    bgTo: '#451a03',
    accent: '#fcd34d',
    glyph: 'music'
  },
  'demo-radio-mucodec': {
    code: 'AFRA',
    sub: 'AFR',
    bgFrom: '#1e40af',
    bgTo: '#172554',
    accent: '#60a5fa',
    glyph: 'globe'
  },
  'demo-rtl-fr': {
    code: 'RTL',
    sub: 'FR',
    bgFrom: '#b91c1c',
    bgTo: '#7f1d1d',
    accent: '#fca5a5',
    glyph: 'mic'
  },
  'demo-nrj-fr': {
    code: 'NRJ',
    sub: 'HITS',
    bgFrom: '#be123c',
    bgTo: '#4c0519',
    accent: '#fda4af',
    glyph: 'music'
  },
  'demo-nostalgie-fr': {
    code: 'NOST',
    sub: '70-90',
    bgFrom: '#78350f',
    bgTo: '#292524',
    accent: '#fbbf24',
    glyph: 'vinyl'
  },
  'demo-france-inter': {
    code: 'inter',
    sub: 'FR',
    bgFrom: '#dc2626',
    bgTo: '#991b1b',
    accent: '#ffffff',
    glyph: 'mic'
  },
  'demo-france-culture': {
    code: 'FC',
    sub: 'CULT',
    bgFrom: '#5b21b6',
    bgTo: '#2e1065',
    accent: '#c4b5fd',
    glyph: 'headphones'
  },
  'demo-fip-radio': {
    code: 'FIP',
    sub: 'MIX',
    bgFrom: '#9d174d',
    bgTo: '#500724',
    accent: '#f472b6',
    glyph: 'vinyl'
  },
  'demo-radio-classique': {
    code: 'RC',
    sub: 'CLAS',
    bgFrom: '#881337',
    bgTo: '#310a18',
    accent: '#fde68a',
    glyph: 'music'
  },
  'demo-bbc-world-service': {
    code: 'BBC',
    sub: 'WS',
    bgFrom: '#18181b',
    bgTo: '#09090b',
    accent: '#e50914',
    glyph: 'globe'
  },
  'demo-rtbf-lapremiere': {
    code: '1ère',
    sub: 'BE',
    bgFrom: '#1e3a8a',
    bgTo: '#0f172a',
    accent: '#facc15',
    glyph: 'news'
  },
  'demo-rts-lapremiere': {
    code: 'RTS 1',
    sub: 'CH',
    bgFrom: '#dc2626',
    bgTo: '#7f1d1d',
    accent: '#ffffff',
    glyph: 'radio'
  },
  'demo-radio-nova': {
    code: 'NOVA',
    sub: 'GROOVE',
    bgFrom: '#c2410c',
    bgTo: '#431407',
    accent: '#fdba74',
    glyph: 'vinyl'
  },
  'demo-funradio': {
    code: 'FUN',
    sub: 'DANCE',
    bgFrom: '#db2777',
    bgTo: '#831843',
    accent: '#fbcfe8',
    glyph: 'waves'
  },
  'demo-rtl2': {
    code: 'RTL2',
    sub: 'ROCK',
    bgFrom: '#991b1b',
    bgTo: '#18181b',
    accent: '#f87171',
    glyph: 'music'
  },
  'demo-skyrock': {
    code: 'SKY',
    sub: 'RAP',
    bgFrom: '#1d4ed8',
    bgTo: '#0f172a',
    accent: '#ef4444',
    glyph: 'headphones'
  },
  'demo-jazzradio': {
    code: 'JAZZ',
    sub: 'SOUL',
    bgFrom: '#451a03',
    bgTo: '#1c1917',
    accent: '#f59e0b',
    glyph: 'music'
  },
  'demo-radiomeuh': {
    code: 'MEUH',
    sub: 'FUNK',
    bgFrom: '#166534',
    bgTo: '#052e16',
    accent: '#86efac',
    glyph: 'vinyl'
  },
  'demo-chantefrance': {
    code: 'CF',
    sub: 'FR',
    bgFrom: '#1e3a8a',
    bgTo: '#31102f',
    accent: '#f87171',
    glyph: 'mic'
  },
  'demo-somafm-groove': {
    code: 'SOMA',
    sub: 'CHILL',
    bgFrom: '#0f766e',
    bgTo: '#042f2e',
    accent: '#5eead4',
    glyph: 'waves'
  },
  'demo-somafm-defcon': {
    code: 'DEF',
    sub: 'CYBER',
    bgFrom: '#09090b',
    bgTo: '#18181b',
    accent: '#10b981',
    glyph: 'headphones'
  }
};

function renderGlyph(glyph: StationGlyph, className: string, color?: string) {
  const style = color ? { color } : undefined;
  switch (glyph) {
    case 'news':
      return <Newspaper className={className} style={style} />;
    case 'music':
      return <Music className={className} style={style} />;
    case 'vinyl':
      return <Disc3 className={className} style={style} />;
    case 'mic':
      return <Mic2 className={className} style={style} />;
    case 'globe':
      return <Globe className={className} style={style} />;
    case 'headphones':
      return <Headphones className={className} style={style} />;
    case 'waves':
      return <Waves className={className} style={style} />;
    default:
      return <Radio className={className} style={style} />;
  }
}

function deriveFallbackSpec(station: Pick<MediaItem, 'id' | 'title' | 'name' | 'category' | 'group'>): StationBrandSpec {
  const label = (station.name || station.title || 'FM').trim();
  const words = label.replace(/[^a-zA-Z0-9\s]/g, ' ').trim().split(/\s+/).filter(Boolean);
  let code = 'FM';
  if (words.length >= 2) {
    code = (words[0][0] + words[1][0]).toUpperCase();
  } else if (words.length === 1) {
    code = words[0].slice(0, 4).toUpperCase();
  }

  let glyph: StationGlyph = 'radio';
  let bgFrom = '#1f2937';
  let bgTo = '#09090b';
  let accent = '#e50914';

  const cat = (station.category || station.group || '').toLowerCase();
  if (cat.includes('news') || cat.includes('actualit')) {
    glyph = 'news';
    bgFrom = '#1e293b';
    bgTo = '#0f172a';
    accent = '#38bdf8';
  } else if (cat.includes('music') || cat.includes('musique')) {
    glyph = 'music';
    bgFrom = '#3b0764';
    bgTo = '#18181b';
    accent = '#f43f5e';
  } else if (cat.includes('afrique') || cat.includes('congo')) {
    glyph = 'waves';
    bgFrom = '#064e3b';
    bgTo = '#09090b';
    accent = '#fbbf24';
  }

  return {
    code,
    sub: 'LIVE',
    bgFrom,
    bgTo,
    accent,
    glyph
  };
}

interface StationIconProps {
  station: Pick<MediaItem, 'id' | 'title' | 'name' | 'logo' | 'category' | 'group'>;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isPlaying?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<StationIconProps['size']>, { box: string; code: string; sub: string; glyph: string }> = {
  sm: { box: 'w-10 h-10 rounded-lg', code: 'text-[10px]', sub: 'text-[7px]', glyph: 'w-2.5 h-2.5' },
  md: { box: 'w-12 h-12 rounded-xl', code: 'text-xs', sub: 'text-[8px]', glyph: 'w-3 h-3' },
  lg: { box: 'w-14 h-14 rounded-xl', code: 'text-sm', sub: 'text-[9px]', glyph: 'w-3.5 h-3.5' },
  xl: { box: 'w-16 h-16 sm:w-20 sm:h-20 rounded-2xl', code: 'text-base sm:text-lg', sub: 'text-[9px] sm:text-[10px]', glyph: 'w-4 h-4' }
};

export function StationIcon({ station, size = 'md', isPlaying = false, className = '' }: StationIconProps) {
  const brand = STATION_BRANDS[station.id];
  const spec = brand || deriveFallbackSpec(station);
  const s = SIZE_CLASSES[size];

  // For custom user-added stations (not in STATION_BRANDS) that provide a valid custom logo URL, render the image with safe fallback
  const hasCustomLogo = Boolean(!brand && station.logo && !station.logo.includes('unsplash.com'));
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [station.id, station.logo]);

  return (
    <div
      className={`relative shrink-0 overflow-hidden border border-white/[0.12] flex flex-col items-center justify-center select-none ${s.box} ${className}`}
      style={{
        background: `linear-gradient(145deg, ${spec.bgFrom} 0%, ${spec.bgTo} 100%)`
      }}
    >
      {hasCustomLogo && !imgError ? (
        <img
          src={station.logo}
          alt={station.title}
          referrerPolicy="no-referrer"
          loading="lazy"
          decoding="async"
          onError={() => setImgError(true)}
          className="w-full h-full object-contain p-1.5"
        />
      ) : (
        <>
          {/* Subtle accent corner stripe */}
          <div
            className="absolute top-0 left-0 right-0 h-1"
            style={{ backgroundColor: spec.accent }}
          />

          {/* Top-right miniature broadcast glyph */}
          <div className="absolute top-1.5 right-1.5 opacity-85">
            {renderGlyph(spec.glyph, s.glyph, spec.accent)}
          </div>

          {/* Station Callsign / Monogram */}
          <span
            className={`font-display font-bold tracking-tight text-white leading-none mt-1 ${s.code}`}
          >
            {spec.code}
          </span>

          {spec.sub && (
            <span
              className={`font-mono font-semibold tracking-wider uppercase leading-none mt-0.5 opacity-85 ${s.sub}`}
              style={{ color: spec.accent }}
            >
              {spec.sub}
            </span>
          )}
        </>
      )}

      {/* Live Equalizer Overlay when actively streaming */}
      {isPlaying && (
        <div className="absolute inset-0 bg-black/70 backdrop-blur-[1px] flex items-end justify-center gap-1 p-2">
          {[45, 85, 55, 95].map((heightPct, idx) => (
            <span
              key={idx}
              className="w-1 bg-[#E50914] rounded-full animate-pulse"
              style={{
                height: `${heightPct}%`,
                animationDelay: `${idx * 130}ms`
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
