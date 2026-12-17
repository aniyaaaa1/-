import React, { useEffect, useRef, useState } from 'react';
import { ExternalLink, MapPin, Pause, Play, Plus, Search, X } from 'lucide-react';
import { TrackItem, WeatherMood, WeatherSnapshot, WeatherThemeConfig } from '../types';
import { searchMusicTracks } from '../services/musicService';
import { AlbumArtwork } from './AlbumArtwork';
import { WeatherIcon } from './WeatherIcon';

interface TopHeaderProps {
  theme: WeatherThemeConfig;
  weather: WeatherSnapshot | null;
  activeMood: WeatherMood;
  now: Date;
  playingTrackId: string | null;
  onSelectTrack: (track: TrackItem) => void;
  onAddToPlaylist: (track: TrackItem) => void;
  onTogglePlayPreview: (track: TrackItem) => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  theme,
  weather,
  activeMood,
  now,
  playingTrackId,
  onSelectTrack,
  onAddToPlaylist,
  onTogglePlayPreview,
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<TrackItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [apiNote, setApiNote] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  const mutedText = theme.isDark ? 'text-slate-300' : 'text-slate-600';

  const dateLabel = now.toLocaleDateString('ko-KR', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  });
  const timeLabel = now.toLocaleTimeString('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
  });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) {
      setResults([]);
      setApiNote(null);
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      const res = await searchMusicTracks(trimmed, activeMood);
      setResults(res.results);
      setApiNote(res.note ?? null);
      setSearching(false);
      setSearchOpen(true);
    }, 260);

    return () => clearTimeout(timer);
  }, [query, activeMood]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setSearching(true);
    const res = await searchMusicTracks(query.trim(), activeMood);
    setResults(res.results);
    setApiNote(res.note ?? null);
    setSearching(false);
    setSearchOpen(true);
  };

  return (
    <header
      className={`sticky top-0 z-30 border-b backdrop-blur-xl transition-colors duration-500 ${
        theme.isDark
          ? 'bg-slate-950/75 border-slate-800/80 text-slate-100'
          : 'bg-white/78 border-white/80 text-slate-900'
      }`}
    >
      <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-3 flex flex-col md:flex-row items-center justify-between gap-3 md:gap-8">
        {/* Left Zone: Today's Date at Top-Left + Weather & Music Wordmark */}
        <div className="w-full md:w-auto flex items-center justify-between md:justify-start gap-4 shrink-0">
          <div className="flex flex-col">
            <time
              dateTime={now.toISOString()}
              className={`text-[11px] font-medium tabular-nums tracking-tight ${mutedText}`}
            >
              {dateLabel} · {timeLabel}
            </time>
            <a
              href="#top"
              className="font-serif-editorial text-lg font-semibold tracking-tight whitespace-nowrap shrink-0"
            >
              Weather &amp; Music
            </a>
          </div>

          {/* Mobile compact weather summary */}
          <div className="flex md:hidden items-center gap-1.5 text-xs font-medium shrink-0">
            <WeatherIcon
              code={weather?.weatherCode}
              mood={activeMood}
              isDay={weather?.isDay}
              className={`w-4 h-4 ${theme.accentTextClass}`}
            />
            <span className="tabular-nums">
              {weather ? `${weather.locationName} ${weather.temperature}°` : theme.labelKo}
            </span>
          </div>
        </div>

        {/* Center Zone: Independent Music Search Bar */}
        <div ref={containerRef} className="relative w-full md:max-w-md lg:max-w-lg">
          <form onSubmit={handleSubmit} role="search" aria-label="음악 검색">
            <div className="relative flex items-center">
              <Search
                className={`w-4 h-4 absolute left-3.5 pointer-events-none ${mutedText}`}
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onFocus={() => {
                  if (query.trim()) setSearchOpen(true);
                }}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="노래 제목 또는 가수 검색 (한글 · 영문)"
                aria-label="노래 제목 또는 가수 검색"
                className={`w-full pl-10 pr-9 py-2 rounded-xl text-sm border transition-colors focus:outline-none ${
                  theme.isDark
                    ? 'bg-slate-900/90 border-slate-700 text-slate-100 placeholder:text-slate-400 focus:border-sky-400'
                    : 'bg-white/95 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-sky-500'
                }`}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setResults([]);
                    setSearchOpen(false);
                  }}
                  aria-label="검색어 지우기"
                  className="absolute right-2.5 p-1 opacity-60 hover:opacity-100 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </form>

          {/* Music Search Results Dropdown */}
          {searchOpen && query.trim().length > 0 && (
            <div
              className={`absolute left-0 right-0 mt-2 rounded-2xl border shadow-2xl overflow-hidden z-50 ${
                theme.isDark
                  ? 'bg-slate-900 border-slate-700 text-slate-100'
                  : 'bg-white border-slate-200 text-slate-900'
              }`}
            >
              <div
                className={`px-4 py-2.5 border-b flex items-center justify-between text-xs ${
                  theme.isDark ? 'border-slate-800' : 'border-slate-100'
                }`}
              >
                <span className="font-medium">
                  {searching
                    ? '음악을 검색하는 중...'
                    : `검색 결과 ${results.length}건`}
                </span>
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className={`text-xs hover:underline cursor-pointer ${mutedText}`}
                >
                  닫기
                </button>
              </div>

              {apiNote && (
                <p className={`px-4 py-2 text-[11px] ${mutedText}`}>{apiNote}</p>
              )}

              <div className="max-h-80 overflow-y-auto divide-y divide-current/10">
                {!searching && results.length === 0 ? (
                  <div className="p-6 text-center text-xs">
                    일치하는 음악을 찾지 못했습니다. 다른 제목이나 아티스트명으로 검색해 보세요.
                  </div>
                ) : (
                  results.map((track) => {
                    const isPlaying = playingTrackId === track.id;
                    return (
                      <div
                        key={track.id}
                        className={`flex items-center gap-3 px-4 py-2.5 transition-colors ${
                          theme.isDark ? 'hover:bg-slate-800/80' : 'hover:bg-slate-50'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            onSelectTrack(track);
                            setSearchOpen(false);
                          }}
                          className="shrink-0 cursor-pointer"
                        >
                          <AlbumArtwork
                            src={track.artworkUrl}
                            title={track.title}
                            artist={track.artist}
                            sizeClass="w-11 h-11"
                            roundedClass="rounded-lg"
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            onSelectTrack(track);
                            setSearchOpen(false);
                          }}
                          className="flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <p className="text-xs font-semibold truncate">{track.title}</p>
                          <p className={`text-[11px] truncate ${mutedText}`}>
                            {track.artist} · {track.album}
                          </p>
                        </button>

                        <div className="flex items-center gap-1 shrink-0">
                          {track.previewUrl && (
                            <button
                              type="button"
                              onClick={() => onTogglePlayPreview(track)}
                              title="미리듣기"
                              className="p-1.5 rounded-lg hover:bg-current/10 cursor-pointer"
                            >
                              {isPlaying ? (
                                <Pause className="w-3.5 h-3.5" />
                              ) : (
                                <Play className="w-3.5 h-3.5" />
                              )}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onAddToPlaylist(track)}
                            title="플레이리스트에 추가"
                            className="p-1.5 rounded-lg hover:bg-current/10 cursor-pointer"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <a
                            href={track.melonUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            title="멜론에서 확인"
                            className="p-1.5 rounded-lg hover:bg-current/10"
                          >
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {/* Right Zone: Current Location & Weather Icon (desktop) */}
        <div className="hidden md:flex items-center gap-2.5 shrink-0">
          <WeatherIcon
            code={weather?.weatherCode}
            mood={activeMood}
            isDay={weather?.isDay}
            className={`w-5 h-5 ${theme.accentTextClass}`}
          />
          <div className="text-right">
            <div className="flex items-center justify-end gap-1 text-xs font-semibold whitespace-nowrap">
              <MapPin className="w-3.5 h-3.5 opacity-70" aria-hidden="true" />
              <span>{weather ? weather.locationName : '위치 조회 중'}</span>
            </div>
            <p className={`text-[11px] tabular-nums ${mutedText}`}>
              {weather
                ? `${weather.temperature}°C · ${weather.conditionLabel}`
                : `${theme.labelKo} 테마`}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};
