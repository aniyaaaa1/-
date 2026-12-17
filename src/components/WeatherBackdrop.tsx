import React, { useMemo, useState } from 'react';
import { WeatherThemeConfig } from '../types';

interface WeatherBackdropProps {
  theme: WeatherThemeConfig;
}

export const WeatherBackdrop: React.FC<WeatherBackdropProps> = ({ theme }) => {
  const [imgFailed, setImgFailed] = useState<Record<string, boolean>>({});

  const rainDrops = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        left: `${(i * 3.7) % 100}%`,
        delay: `${(i * 0.23) % 2.4}s`,
        duration: `${0.85 + (i % 5) * 0.18}s`,
        height: `${28 + (i % 4) * 14}px`,
      })),
    []
  );

  const snowFlakes = useMemo(
    () =>
      Array.from({ length: 26 }, (_, i) => ({
        id: i,
        left: `${(i * 4.1) % 100}%`,
        delay: `${(i * 0.41) % 5}s`,
        duration: `${6.5 + (i % 5) * 1.6}s`,
        size: `${4 + (i % 4) * 2}px`,
      })),
    []
  );

  const isFailed = imgFailed[theme.id];

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none transition-colors duration-700"
      aria-hidden="true"
    >
      {!isFailed && (
        <img
          key={theme.bgImage}
          src={theme.bgImage}
          alt=""
          referrerPolicy="no-referrer"
          onError={() => setImgFailed((prev) => ({ ...prev, [theme.id]: true }))}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-1000 ${
            theme.id === 'cold' ? 'brightness-90 saturate-50' : 'brightness-100'
          }`}
        />
      )}

      {/* Calibrated atmosphere scrim for contrast & mood color */}
      <div className={`absolute inset-0 transition-all duration-700 ${theme.scrimClass}`} />

      {/* Subtle ambient weather particle layers */}
      {theme.particleType === 'rain' && (
        <div className="absolute inset-0 overflow-hidden">
          {rainDrops.map((drop) => (
            <span
              key={drop.id}
              className="animate-rain-drop absolute top-0 w-[1.5px] bg-gradient-to-b from-transparent via-sky-200/60 to-sky-100/80 rounded-full"
              style={{
                left: drop.left,
                height: drop.height,
                animationDelay: drop.delay,
                animationDuration: drop.duration,
              }}
            />
          ))}
        </div>
      )}

      {theme.particleType === 'snow' && (
        <div className="absolute inset-0 overflow-hidden">
          {snowFlakes.map((flake) => (
            <span
              key={flake.id}
              className="animate-snow-flake absolute top-0 rounded-full bg-white/85 blur-[0.4px]"
              style={{
                left: flake.left,
                width: flake.size,
                height: flake.size,
                animationDelay: flake.delay,
                animationDuration: flake.duration,
              }}
            />
          ))}
        </div>
      )}

      {theme.particleType === 'clouds' && (
        <div className="animate-cloud-glide absolute -inset-12 bg-[radial-gradient(ellipse_at_top,_rgba(255,255,255,0.28),_transparent_65%)]" />
      )}

      {theme.particleType === 'sun' && (
        <div className="absolute -top-24 right-1/4 w-[420px] h-[420px] rounded-full bg-amber-200/25 blur-3xl" />
      )}
    </div>
  );
};
