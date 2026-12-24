import React, { useState, useEffect, memo } from 'react';
import { Play, Star } from 'lucide-react';
import { type MediaItem, useAppStore } from '../../store/useAppStore';
import { StationIcon } from '../radio/StationIcon';
import { ChannelIcon } from '../tv/ChannelIcon';

interface ContentCardProps {
  item: MediaItem;
  progress?: number;
  compact?: boolean;
  onClick: () => void;
}

export const ContentCard = memo(function ContentCard({
  item,
  progress,
  compact = false,
  onClick
}: ContentCardProps) {
  const isFav = useAppStore((s) => s.favorites.includes(item.id));
  const toggleFavorite = useAppStore((s) => s.toggleFavorite);
  const tvMode = useAppStore((s) => s.tvMode);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [item.id, item.poster, item.logo]);

  const handleFavoriteClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    toggleFavorite(item.id);
  };

  const imageSrc = item.poster || item.logo;
  const metaParts: string[] = [];
  if (item.group) metaParts.push(item.group);
  if (item.country) metaParts.push(item.country.toUpperCase());

  return (
    <div
      onClick={onClick}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onClick();
        }
      }}
      tabIndex={0}
      role="button"
      className={`group cursor-pointer flex flex-col bg-[#0e0e13] border border-white/[0.07] hover:border-white/[0.18] hover:bg-[#14141b] transition-colors duration-150 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] ${
        compact ? 'rounded-lg' : 'rounded-xl'
      } ${tvMode ? 'tv-focusable' : ''}`}
    >
      {/* Media Frame */}
      <div
        className={`relative bg-[#121218] flex items-center justify-center overflow-hidden border-b border-white/[0.05] ${
          compact ? 'h-20 sm:h-24 w-full' : 'aspect-video'
        }`}
      >
        {item.type === 'radio' ? (
          <div className="w-full h-full bg-gradient-to-br from-[#14141d] via-[#0d0d13] to-[#08080c] flex items-center justify-center">
            <StationIcon
              station={item}
              size={compact ? 'md' : 'lg'}
              className="group-hover:scale-105 transition-transform duration-200"
            />
          </div>
        ) : item.type === 'live' ? (
          <div className="w-full h-full bg-gradient-to-br from-[#151520] via-[#0e0e15] to-[#08080c] flex items-center justify-center">
            <ChannelIcon
              channel={{ ...item, logo: item.poster || item.logo }}
              size={compact ? 'md' : 'lg'}
              className="group-hover:scale-105 transition-transform duration-200"
            />
          </div>
        ) : imageSrc && !hasError ? (
          <img
            src={imageSrc}
            alt={item.title}
            referrerPolicy="no-referrer"
            className={`w-full h-full object-contain transition-transform duration-200 group-hover:scale-105 ${
              compact ? 'p-2' : 'p-3'
            }`}
            loading="lazy"
            decoding="async"
            onError={() => setHasError(true)}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#171720] to-[#0d0d12] flex items-center justify-center">
            <Play
              className={`${
                compact ? 'w-6 h-6' : 'w-8 h-8'
              } text-zinc-500 group-hover:text-zinc-300 transition-colors ml-0.5`}
            />
          </div>
        )}

        {/* Scrim + Play Affordance on Hover */}
        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-center justify-center pointer-events-none">
          <div
            className={`rounded-full bg-[#E50914] flex items-center justify-center text-white shadow-lg ${
              compact ? 'w-8 h-8' : 'w-11 h-11'
            }`}
          >
            <Play className={`${compact ? 'w-3.5 h-3.5' : 'w-5 h-5'} ml-0.5 fill-white`} />
          </div>
        </div>

        {/* Minimal Stream Type Label */}
        {item.type === 'live' && (
          <span
            className={`absolute bg-[#E50914] font-semibold tracking-wide text-white rounded ${
              compact ? 'top-1.5 left-1.5 px-1.5 py-0.5 text-[9px]' : 'top-2 left-2 px-2 py-0.5 text-[10px]'
            }`}
          >
            Direct
          </span>
        )}

        {item.type === 'radio' && (
          <span
            className={`absolute bg-zinc-900/90 border border-white/15 font-semibold tracking-wide text-zinc-100 rounded ${
              compact ? 'top-1.5 left-1.5 px-1.5 py-0.5 text-[9px]' : 'top-2 left-2 px-2 py-0.5 text-[10px]'
            }`}
          >
            Radio
          </span>
        )}

        {/* Favorite Button */}
        <button
          type="button"
          onClick={handleFavoriteClick}
          className={`absolute rounded-lg transition-all flex items-center justify-center ${
            compact
              ? 'top-1.5 right-1.5 p-1 min-w-[26px] min-h-[26px]'
              : 'top-2 right-2 p-1.5 min-w-[30px] min-h-[30px]'
          } ${
            isFav
              ? 'bg-black/75 text-amber-400 opacity-100'
              : 'bg-black/60 text-zinc-300 hover:text-amber-400 opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
          }`}
          title={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          aria-label={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
        >
          <Star className={`${compact ? 'w-3 h-3' : 'w-3.5 h-3.5'} ${isFav ? 'fill-amber-400' : ''}`} />
        </button>

        {/* Playback Progress */}
        {typeof progress === 'number' && progress > 0 && (
          <div className="absolute bottom-0 left-0 right-0 h-1 bg-black/70">
            <div
              className="h-full bg-[#E50914]"
              style={{ width: `${Math.min(100, Math.max(5, progress))}%` }}
            />
          </div>
        )}
      </div>

      {/* Title & Unboxed Inline Metadata */}
      <div className={compact ? 'p-2 min-w-0' : 'p-3 min-w-0'}>
        <h4
          className={`font-semibold truncate text-zinc-100 group-hover:text-white transition-colors ${
            compact ? 'text-xs leading-tight' : 'text-[13.5px] leading-snug'
          }`}
        >
          {item.title}
        </h4>
        <div
          className={`flex items-center gap-1 text-zinc-500 min-w-0 ${
            compact ? 'mt-0.5 text-[10.5px]' : 'mt-1 gap-1.5 text-xs'
          }`}
        >
          {metaParts.length > 0 ? (
            metaParts.map((part, idx) => (
              <React.Fragment key={`${part}-${idx}`}>
                {idx > 0 && <span aria-hidden="true">·</span>}
                <span className={idx === 0 ? 'truncate' : 'shrink-0 tabular-nums'}>{part}</span>
              </React.Fragment>
            ))
          ) : (
            <span className="truncate">
              {item.type === 'live'
                ? 'Chaîne TV'
                : item.type === 'movie'
                ? 'Film VOD'
                : item.type === 'series'
                ? 'Série'
                : 'Station audio'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
});
