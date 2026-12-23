import React, { useState, useEffect, memo } from 'react';
import { Play, Star, Radio, Tv } from 'lucide-react';
import { type MediaItem, useAppStore } from '../../store/useAppStore';

interface ContentCardProps {
  item: MediaItem;
  progress?: number;
  onClick: () => void;
}

export const ContentCard = memo(function ContentCard({ item, progress, onClick }: ContentCardProps) {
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
      className={`group cursor-pointer flex flex-col rounded-xl bg-[#0e0e13] border border-white/[0.07] hover:border-white/[0.18] hover:bg-[#14141b] transition-colors duration-150 overflow-hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E50914] ${
        tvMode ? 'tv-focusable' : ''
      }`}
    >
      {/* 16:9 Media Frame */}
      <div className="relative aspect-video bg-[#121218] flex items-center justify-center overflow-hidden border-b border-white/[0.05]">
        {imageSrc && !hasError ? (
          <img
            src={imageSrc}
            alt={item.title}
            referrerPolicy="no-referrer"
            className="w-full h-full object-contain p-3 transition-transform duration-200 group-hover:scale-105"
            loading="lazy"
            decoding="async"
            onError={() => setHasError(true)}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-[#171720] to-[#0d0d12] flex items-center justify-center">
            {item.type === 'radio' ? (
              <Radio className="w-8 h-8 text-zinc-500 group-hover:text-zinc-300 transition-colors" />
            ) : item.type === 'live' ? (
              <Tv className="w-8 h-8 text-zinc-500 group-hover:text-zinc-300 transition-colors" />
            ) : (
              <Play className="w-8 h-8 text-zinc-500 group-hover:text-zinc-300 transition-colors ml-0.5" />
            )}
          </div>
        )}

        {/* Scrim + Play Affordance on Hover */}
        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-center justify-center pointer-events-none">
          <div className="w-11 h-11 rounded-full bg-[#E50914] flex items-center justify-center text-white shadow-lg">
            <Play className="w-5 h-5 ml-0.5 fill-white" />
          </div>
        </div>

        {/* Minimal Stream Type Label */}
        {item.type === 'live' && (
          <span className="absolute top-2 left-2 px-2 py-0.5 bg-[#E50914] text-[10px] font-semibold tracking-wide text-white rounded">
            Direct
          </span>
        )}

        {item.type === 'radio' && (
          <span className="absolute top-2 left-2 px-2 py-0.5 bg-zinc-900/90 border border-white/15 text-[10px] font-semibold tracking-wide text-zinc-100 rounded">
            Radio
          </span>
        )}

        {/* Favorite Button */}
        <button
          type="button"
          onClick={handleFavoriteClick}
          className={`absolute top-2 right-2 p-1.5 rounded-lg transition-all min-w-[30px] min-h-[30px] flex items-center justify-center ${
            isFav
              ? 'bg-black/75 text-amber-400 opacity-100'
              : 'bg-black/60 text-zinc-300 hover:text-amber-400 opacity-0 group-hover:opacity-100 focus-visible:opacity-100'
          }`}
          title={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          aria-label={isFav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
        >
          <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400' : ''}`} />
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
      <div className="p-3 min-w-0">
        <h4 className="text-[13.5px] font-semibold truncate text-zinc-100 group-hover:text-white transition-colors leading-snug">
          {item.title}
        </h4>
        <div className="flex items-center gap-1.5 mt-1 text-xs text-zinc-500 min-w-0">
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
