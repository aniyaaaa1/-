export type WeatherMood =
  | 'sunny'
  | 'cloudy'
  | 'rainy'
  | 'snowy'
  | 'heatwave'
  | 'cold'
  | 'night';

export interface DailyForecast {
  date: string; // YYYY-MM-DD
  weatherCode: number;
  tempMax: number;
  tempMin: number;
  precipitationProbabilityMax: number;
}

export interface WeatherSnapshot {
  locationName: string;
  country?: string;
  latitude: number;
  longitude: number;
  temperature: number;
  apparentTemperature: number;
  weatherCode: number;
  conditionLabel: string;
  mood: WeatherMood;
  isDay: boolean;
  precipitationProbability: number;
  humidity: number;
  windSpeed: number;
  tempMax: number;
  tempMin: number;
  dailyForecast: DailyForecast[];
  fetchedAt: string; // ISO timestamp
  sourceType: 'geolocation' | 'default-seoul' | 'searched';
}

export interface CityResult {
  id: number;
  name: string;
  admin1?: string;
  country?: string;
  latitude: number;
  longitude: number;
}

export interface TrackItem {
  id: string;
  title: string;
  artist: string;
  album: string;
  releaseYear: number;
  itunesQuery: string;
  moods: WeatherMood[];
  reasons: Partial<Record<WeatherMood, string>> & { default: string };
  artworkUrl?: string;
  previewUrl?: string;
  melonUrl: string;
  genre: string;
  isPriorityArtist: boolean;
}

export interface ArchivedDayEntry {
  dateKey: string; // YYYY-MM-DD
  displayTitle: string; // e.g. "2026-12-17"
  weatherSummary?: string;
  mood?: WeatherMood;
  temperature?: number;
  locationName?: string;
  playlist: TrackItem[];
  playlistSavedAt?: string;
  diaryText?: string;
  diaryUpdatedAt?: string;
}

export interface CustomArtistEntry {
  id: string;
  name: string;
  enabled: boolean;
  tracks: TrackItem[];
  addedAt: string;
}

export interface WeatherThemeConfig {
  id: WeatherMood;
  labelKo: string;
  labelEn: string;
  moodHeadline: string;
  moodDescription: string;
  musicDirection: string;
  bgImage: string;
  isDark: boolean;
  scrimClass: string;
  panelBgClass: string;
  panelBorderClass: string;
  subtleSurfaceClass: string;
  accentBgClass: string;
  accentTextClass: string;
  accentBorderClass: string;
  diaryLineColor: string;
  particleType: 'none' | 'rain' | 'snow' | 'clouds' | 'sun';
}
