import React from 'react';
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSnow,
  CloudSun,
  Moon,
  Snowflake,
  Sun,
  ThermometerSun,
} from 'lucide-react';
import { WeatherMood } from '../types';

interface WeatherIconProps {
  code?: number;
  mood?: WeatherMood;
  isDay?: boolean;
  className?: string;
}

export const WeatherIcon: React.FC<WeatherIconProps> = ({
  code,
  mood,
  isDay = true,
  className = 'w-5 h-5',
}) => {
  if (typeof code === 'number') {
    if (code === 0) {
      return isDay ? (
        <Sun className={className} aria-hidden="true" />
      ) : (
        <Moon className={className} aria-hidden="true" />
      );
    }
    if (code === 1 || code === 2) {
      return isDay ? (
        <CloudSun className={className} aria-hidden="true" />
      ) : (
        <Moon className={className} aria-hidden="true" />
      );
    }
    if (code === 3) return <Cloud className={className} aria-hidden="true" />;
    if (code === 45 || code === 48) return <CloudFog className={className} aria-hidden="true" />;
    if (code >= 51 && code <= 57) return <CloudDrizzle className={className} aria-hidden="true" />;
    if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) {
      return <CloudRain className={className} aria-hidden="true" />;
    }
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
      return <CloudSnow className={className} aria-hidden="true" />;
    }
    if (code >= 95) return <CloudLightning className={className} aria-hidden="true" />;
  }

  switch (mood) {
    case 'sunny':
      return <Sun className={className} aria-hidden="true" />;
    case 'cloudy':
      return <Cloud className={className} aria-hidden="true" />;
    case 'rainy':
      return <CloudRain className={className} aria-hidden="true" />;
    case 'snowy':
      return <CloudSnow className={className} aria-hidden="true" />;
    case 'heatwave':
      return <ThermometerSun className={className} aria-hidden="true" />;
    case 'cold':
      return <Snowflake className={className} aria-hidden="true" />;
    case 'night':
      return <Moon className={className} aria-hidden="true" />;
    default:
      return <CloudSun className={className} aria-hidden="true" />;
  }
};
