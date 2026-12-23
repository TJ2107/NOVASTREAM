import React, { useState } from 'react';

interface NovaLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  animated?: boolean;
  className?: string;
  onClick?: () => void;
}

export function NovaLogo({
  size = 'md',
  showText = false,
  animated = true,
  className = '',
  onClick
}: NovaLogoProps) {
  const [imgError, setImgError] = useState(false);

  const sizeMap = {
    xs: { box: 'w-7 h-7', text: 'text-sm' },
    sm: { box: 'w-8 h-8', text: 'text-[15px]' },
    md: { box: 'w-9 h-9', text: 'text-lg' },
    lg: { box: 'w-11 h-11', text: 'text-2xl' },
    xl: { box: 'w-20 h-20 sm:w-24 sm:h-24', text: 'text-3xl md:text-4xl' }
  };

  const currentSize = sizeMap[size];

  return (
    <div
      className={`inline-flex items-center gap-2.5 select-none shrink-0 ${onClick ? 'cursor-pointer' : ''} ${className}`}
      onClick={onClick}
    >
      <div
        className={`relative ${currentSize.box} rounded-xl flex items-center justify-center flex-shrink-0 group overflow-hidden`}
      >
        {!imgError ? (
          <img
            src="/NOVOSTREAM.png"
            alt="NOVASTREAM"
            className={`w-full h-full object-contain rounded-xl select-none ${
              animated ? 'transition-transform duration-200 group-hover:scale-105' : ''
            }`}
            onError={() => setImgError(true)}
            loading="eager"
            draggable={false}
          />
        ) : (
          <div className="w-full h-full rounded-xl bg-[#E50914] flex items-center justify-center font-display font-extrabold text-white text-sm">
            N
          </div>
        )}
      </div>

      {showText && (
        <span
          className={`font-display font-extrabold tracking-tight text-white whitespace-nowrap leading-none ${currentSize.text}`}
        >
          NOVA<span className="text-[#E50914]">STREAM</span>
        </span>
      )}
    </div>
  );
}
