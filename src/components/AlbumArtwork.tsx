import React, { useEffect, useState } from 'react';
import { Disc3 } from 'lucide-react';

interface AlbumArtworkProps {
  src?: string;
  title: string;
  artist: string;
  sizeClass?: string;
  roundedClass?: string;
}

export const AlbumArtwork: React.FC<AlbumArtworkProps> = ({
  src,
  title,
  artist,
  sizeClass = 'w-12 h-12',
  roundedClass = 'rounded-lg',
}) => {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [src]);

  const showImage = Boolean(src) && !hasError;

  return (
    <div
      className={`relative shrink-0 overflow-hidden bg-gradient-to-br from-slate-800 via-slate-700 to-slate-900 flex items-center justify-center select-none ${sizeClass} ${roundedClass}`}
    >
      {showImage ? (
        <img
          src={src}
          alt={`${artist} - ${title} 앨범 커버`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setHasError(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center text-white/80 p-1">
          <Disc3 className="w-5 h-5 opacity-75" aria-hidden="true" />
        </div>
      )}
    </div>
  );
};
