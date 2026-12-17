import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArchivedDayEntry,
  CityResult,
  CustomArtistEntry,
  TrackItem,
  WeatherMood,
  WeatherSnapshot,
} from './types';
import { WEATHER_THEMES } from './data/weatherThemes';
import {
  getRecommendedPlaylistForMood,
  VERIFIED_MUSIC_CATALOG,
} from './data/musicCatalog';
import {
  fetchWeatherByCoords,
  SEOUL_COORDS,
} from './services/weatherService';
import {
  enrichTracksWithArtwork,
  fetchVerifiedTracksForArtist,
  hydrateTracksFromCache,
} from './services/musicService';
import { WeatherBackdrop } from './components/WeatherBackdrop';
import { TopHeader } from './components/TopHeader';
import { ArchiveSidebar } from './components/ArchiveSidebar';
import { CustomArtistsPanel } from './components/CustomArtistsPanel';
import { WeatherHero } from './components/WeatherHero';
import { MusicSection } from './components/MusicSection';
import { DiarySidebar } from './components/DiarySidebar';
import { DiaryReaderModal } from './components/DiaryReaderModal';

const STORAGE_KEYS = {
  PLAYLIST: 'wm_current_playlist_v1',
  FAVORITES: 'wm_favorites_v1',
  ARCHIVES: 'wm_daily_archives_v1',
  CUSTOM_ARTISTS: 'wm_custom_artists_v1',
};

function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatArchiveDateTitle(dateKey: string): string {
  const d = new Date(`${dateKey}T00:00:00`);
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
  return `${dateKey} (${dayNames[d.getDay()]})`;
}

function readStorageJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [now, setNow] = useState<Date>(() => new Date());
  const todayKey = useMemo(() => getLocalDateKey(now), [now]);

  // Weather state
  const [coords, setCoords] = useState<{
    lat: number;
    lon: number;
    explicitName?: string;
    country?: string;
    sourceType: WeatherSnapshot['sourceType'];
  } | null>(null);
  const [weather, setWeather] = useState<WeatherSnapshot | null>(null);
  const [weatherLoading, setWeatherLoading] = useState<boolean>(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const [geoNotice, setGeoNotice] = useState<string | null>(null);
  const [manualMood, setManualMood] = useState<WeatherMood | null>(null);

  // Music & Playlist state
  const activeMood: WeatherMood = manualMood ?? weather?.mood ?? 'sunny';
  const theme = WEATHER_THEMES[activeMood];

  const [artworkMap, setArtworkMap] = useState<
    Record<string, { artworkUrl?: string; previewUrl?: string }>
  >({});

  const [playlist, setPlaylist] = useState<TrackItem[]>(() => {
    const saved = readStorageJson<TrackItem[] | null>(STORAGE_KEYS.PLAYLIST, null);
    if (saved && saved.length > 0) return hydrateTracksFromCache(saved);
    return hydrateTracksFromCache(getRecommendedPlaylistForMood('sunny'));
  });
  const [hasCustomPlaylistEdit, setHasCustomPlaylistEdit] = useState<boolean>(() => {
    const saved = readStorageJson<TrackItem[] | null>(STORAGE_KEYS.PLAYLIST, null);
    return Boolean(saved && saved.length > 0);
  });

  const [favorites, setFavorites] = useState<TrackItem[]>(() =>
    hydrateTracksFromCache(readStorageJson<TrackItem[]>(STORAGE_KEYS.FAVORITES, []))
  );

  const [archives, setArchives] = useState<ArchivedDayEntry[]>(() =>
    readStorageJson<ArchivedDayEntry[]>(STORAGE_KEYS.ARCHIVES, [])
  );
  const [customArtists, setCustomArtists] = useState<CustomArtistEntry[]>(() =>
    readStorageJson<CustomArtistEntry[]>(STORAGE_KEYS.CUSTOM_ARTISTS, [])
  );
  const [addingArtist, setAddingArtist] = useState(false);
  const [artistError, setArtistError] = useState<string | null>(null);
  const [activeArchiveTitle, setActiveArchiveTitle] = useState<string | null>(null);

  // Diary state
  const [activeDiaryDateKey, setActiveDiaryDateKey] = useState<string>(() =>
    getLocalDateKey()
  );
  const [diaryText, setDiaryText] = useState<string>(() => {
    const initialArchives = readStorageJson<ArchivedDayEntry[]>(STORAGE_KEYS.ARCHIVES, []);
    const key = getLocalDateKey();
    return initialArchives.find((a) => a.dateKey === key)?.diaryText ?? '';
  });
  const [diaryJustSaved, setDiaryJustSaved] = useState(false);

  // Track selection & 30s audio preview
  const [selectedTrack, setSelectedTrack] = useState<TrackItem | null>(
    () => playlist[0] ?? null
  );
  const [playingTrackId, setPlayingTrackId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Mobile/Tablet section focus helper
  const [mobilePane, setMobilePane] = useState<'main' | 'archive' | 'diary'>('main');
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [viewingDiaryEntry, setViewingDiaryEntry] = useState<ArchivedDayEntry | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  // Keep live date/clock synced
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(timer);
  }, []);

  // Persist playlist, favorites, archives to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.PLAYLIST, JSON.stringify(playlist));
    } catch {
      // Ignore quota errors
    }
  }, [playlist]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(favorites));
    } catch {
      // Ignore quota errors
    }
  }, [favorites]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.ARCHIVES, JSON.stringify(archives));
    } catch {
      // Ignore quota errors
    }
  }, [archives]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEYS.CUSTOM_ARTISTS,
        JSON.stringify(customArtists)
      );
    } catch {
      // Ignore quota errors
    }
  }, [customArtists]);

  // Apply iTunes artwork enrichment to tracks dynamically
  const applyEnrichment = useCallback(
    (tracks: TrackItem[]): TrackItem[] =>
      tracks.map((t) => {
        const enriched = artworkMap[t.id];
        if (!enriched) return t;
        return {
          ...t,
          artworkUrl: t.artworkUrl || enriched.artworkUrl,
          previewUrl: t.previewUrl || enriched.previewUrl,
        };
      }),
    [artworkMap]
  );

  // Fetch verified album covers prioritizing visible tracks first
  useEffect(() => {
    const visiblePriority = getRecommendedPlaylistForMood(activeMood);
    const seen = new Set<string>();
    const ordered: TrackItem[] = [];
    for (const item of [...visiblePriority, ...playlist, ...VERIFIED_MUSIC_CATALOG]) {
      if (!seen.has(item.id)) {
        seen.add(item.id);
        ordered.push(item);
      }
    }
    enrichTracksWithArtwork(ordered, (map) => {
      setArtworkMap((prev) => ({ ...prev, ...map }));
    });
  }, [activeMood]);

  // Recommendations derived from activeMood + active custom artists + enriched artwork
  const recommendations = useMemo(() => {
    const baseList = getRecommendedPlaylistForMood(activeMood);
    const activeCustomTracks: TrackItem[] = customArtists
      .filter((a) => a.enabled)
      .flatMap((a) => a.tracks.slice(0, 3));

    const seen = new Set<string>();
    const combined: TrackItem[] = [];
    for (const track of [...activeCustomTracks, ...baseList]) {
      const key = `${track.artist.toLowerCase()}::${track.title.toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        combined.push(track);
      }
    }
    return applyEnrichment(hydrateTracksFromCache(combined));
  }, [activeMood, customArtists, applyEnrichment]);

  const enrichedPlaylist = useMemo(
    () => applyEnrichment(playlist),
    [playlist, applyEnrichment]
  );

  const enrichedFavorites = useMemo(
    () => applyEnrichment(favorites),
    [favorites, applyEnrichment]
  );

  const enrichedSelectedTrack = useMemo(() => {
    if (!selectedTrack) return null;
    return applyEnrichment([selectedTrack])[0];
  }, [selectedTrack, applyEnrichment]);

  // Request geolocation on initial mount
  const requestGeolocation = useCallback(() => {
    setWeatherLoading(true);
    setWeatherError(null);

    if (!('geolocation' in navigator)) {
      setGeoNotice('브라우저가 위치 정보를 지원하지 않아 기본 지역(서울) 날씨를 표시합니다.');
      setCoords({
        lat: SEOUL_COORDS.latitude,
        lon: SEOUL_COORDS.longitude,
        explicitName: SEOUL_COORDS.locationName,
        country: SEOUL_COORDS.country,
        sourceType: 'default-seoul',
      });
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setGeoNotice(null);
        setCoords({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
          sourceType: 'geolocation',
        });
      },
      () => {
        setGeoNotice(
          '위치 접근이 거부되어 기본 지역(서울) 날씨를 조회했습니다. 원하는 도시를 직접 검색할 수 있습니다.'
        );
        setCoords({
          lat: SEOUL_COORDS.latitude,
          lon: SEOUL_COORDS.longitude,
          explicitName: SEOUL_COORDS.locationName,
          country: SEOUL_COORDS.country,
          sourceType: 'default-seoul',
        });
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300_000 }
    );
  }, []);

  useEffect(() => {
    requestGeolocation();
  }, [requestGeolocation]);

  // Fetch real weather whenever coords change
  const loadWeather = useCallback(async () => {
    if (!coords) return;
    setWeatherLoading(true);
    setWeatherError(null);
    try {
      const snapshot = await fetchWeatherByCoords(coords.lat, coords.lon, {
        explicitName: coords.explicitName,
        country: coords.country,
        sourceType: coords.sourceType,
      });
      setWeather(snapshot);

      // Update default playlist if user hasn't locked an edited or archived playlist
      if (!hasCustomPlaylistEdit && !manualMood && !activeArchiveTitle) {
        const nextRecs = hydrateTracksFromCache(
          getRecommendedPlaylistForMood(snapshot.mood)
        );
        setPlaylist(nextRecs);
        setSelectedTrack(nextRecs[0] ?? null);
      }
    } catch (err) {
      setWeatherError(
        err instanceof Error ? err.message : '날씨 API 연결에 실패했습니다.'
      );
    } finally {
      setWeatherLoading(false);
    }
  }, [coords, hasCustomPlaylistEdit, manualMood, activeArchiveTitle]);

  useEffect(() => {
    loadWeather();
  }, [loadWeather]);

  // Auto-refresh weather every 10 minutes
  useEffect(() => {
    if (!coords) return;
    const interval = setInterval(() => {
      loadWeather();
    }, 10 * 60 * 1000);
    return () => clearInterval(interval);
  }, [coords, loadWeather]);

  // When user clicks a weather mood pill, regenerate recommendation playlist cleanly
  const handleSelectMoodOverride = (mood: WeatherMood | null) => {
    setManualMood(mood);
    setActiveArchiveTitle(null);
    const targetMood = mood ?? weather?.mood ?? 'sunny';
    const nextRecs = applyEnrichment(
      hydrateTracksFromCache(getRecommendedPlaylistForMood(targetMood))
    );
    setPlaylist(nextRecs);
    setHasCustomPlaylistEdit(false);
    setSelectedTrack(nextRecs[0] ?? null);
  };

  const handleSelectCity = (city: CityResult) => {
    setGeoNotice(null);
    setManualMood(null);
    setHasCustomPlaylistEdit(false);
    setActiveArchiveTitle(null);
    setCoords({
      lat: city.latitude,
      lon: city.longitude,
      explicitName: city.name,
      country: city.country,
      sourceType: 'searched',
    });
  };

  // Audio preview handler
  const handleTogglePlayPreview = (track: TrackItem) => {
    const resolved = applyEnrichment([track])[0];
    if (!resolved.previewUrl) return;

    if (!audioRef.current) {
      audioRef.current = new Audio();
      audioRef.current.addEventListener('ended', () => setPlayingTrackId(null));
    }

    if (playingTrackId === resolved.id) {
      audioRef.current.pause();
      setPlayingTrackId(null);
      return;
    }

    audioRef.current.src = resolved.previewUrl;
    audioRef.current.play().catch(() => {
      setPlayingTrackId(null);
    });
    setPlayingTrackId(resolved.id);
    setSelectedTrack(resolved);
  };

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
    };
  }, []);

  // Playlist operations
  const handleAddToPlaylist = (track: TrackItem) => {
    const enriched = applyEnrichment([track])[0];
    setPlaylist((prev) => {
      if (prev.some((p) => p.id === enriched.id)) {
        showToast(`'${enriched.title}' 곡은 이미 플레이리스트에 있습니다.`);
        return prev;
      }
      showToast(`'${enriched.title}' 곡을 플레이리스트에 추가했습니다.`);
      return [...prev, enriched];
    });
    setHasCustomPlaylistEdit(true);
  };

  const handleRemoveFromPlaylist = (trackId: string) => {
    setPlaylist((prev) => prev.filter((t) => t.id !== trackId));
    setHasCustomPlaylistEdit(true);
  };

  const handleMovePlaylistItem = (index: number, direction: 'up' | 'down') => {
    setPlaylist((prev) => {
      const next = [...prev];
      const targetIndex = direction === 'up' ? index - 1 : index + 1;
      if (targetIndex < 0 || targetIndex >= next.length) return prev;
      const [moved] = next.splice(index, 1);
      next.splice(targetIndex, 0, moved);
      return next;
    });
    setHasCustomPlaylistEdit(true);
  };

  const handleShufflePlaylist = () => {
    const pool = [...VERIFIED_MUSIC_CATALOG];
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const picked = applyEnrichment(hydrateTracksFromCache(pool.slice(0, 12)));
    setPlaylist(picked);
    setSelectedTrack(picked[0] ?? null);
    setHasCustomPlaylistEdit(true);
    setActiveArchiveTitle(null);
    showToast('새로운 랜덤 추천 플레이리스트 12곡을 구성했습니다.');
  };

  const handleResetToMoodPlaylist = () => {
    const nextRecs = applyEnrichment(
      hydrateTracksFromCache(getRecommendedPlaylistForMood(activeMood))
    );
    setPlaylist(nextRecs);
    setSelectedTrack(nextRecs[0] ?? null);
    setHasCustomPlaylistEdit(false);
    setActiveArchiveTitle(null);
    showToast(`${theme.labelKo} 날씨 추천곡으로 플레이리스트를 재구성했습니다.`);
  };

  const handleToggleFavorite = (track: TrackItem) => {
    const enriched = applyEnrichment([track])[0];
    setFavorites((prev) => {
      const exists = prev.some((f) => f.id === enriched.id);
      if (exists) {
        return prev.filter((f) => f.id !== enriched.id);
      }
      return [enriched, ...prev];
    });
  };

  // Archive operations (Left Sidebar + Right Diary Sync)
  const handleSaveTodayPlaylist = () => {
    const dateKey = todayKey;
    const displayTitle = formatArchiveDateTitle(dateKey);
    const snapshotTracks = applyEnrichment(playlist);
    const weatherSummary = weather
      ? `${weather.locationName} · ${theme.labelKo} ${weather.temperature}°C`
      : `${theme.labelKo} 테마`;

    setArchives((prev) => {
      const existing = prev.find((a) => a.dateKey === dateKey);
      const updated: ArchivedDayEntry = {
        dateKey,
        displayTitle,
        weatherSummary,
        mood: activeMood,
        temperature: weather?.temperature,
        locationName: weather?.locationName,
        playlist: snapshotTracks,
        playlistSavedAt: new Date().toISOString(),
        diaryText: existing?.diaryText,
        diaryUpdatedAt: existing?.diaryUpdatedAt,
      };
      const others = prev.filter((a) => a.dateKey !== dateKey);
      return [updated, ...others].sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    });

    setActiveArchiveTitle(displayTitle);
    showToast(`${displayTitle} 플레이리스트를 왼쪽 보관함에 저장했습니다.`);
  };

  const handleSaveDiary = () => {
    const targetKey = activeDiaryDateKey || todayKey;
    const displayTitle = formatArchiveDateTitle(targetKey);
    const nowIso = new Date().toISOString();
    const weatherSummary = weather
      ? `${weather.locationName} · ${theme.labelKo} ${weather.temperature}°C`
      : `${theme.labelKo} 테마`;

    setArchives((prev) => {
      const existing = prev.find((a) => a.dateKey === targetKey);
      const updated: ArchivedDayEntry = {
        dateKey: targetKey,
        displayTitle: existing?.displayTitle || displayTitle,
        weatherSummary: existing?.weatherSummary || weatherSummary,
        mood: existing?.mood || activeMood,
        temperature: existing?.temperature ?? weather?.temperature,
        locationName: existing?.locationName ?? weather?.locationName,
        playlist:
          existing && existing.playlist.length > 0
            ? existing.playlist
            : applyEnrichment(playlist),
        playlistSavedAt: existing?.playlistSavedAt || nowIso,
        diaryText,
        diaryUpdatedAt: nowIso,
      };
      const others = prev.filter((a) => a.dateKey !== targetKey);
      return [updated, ...others].sort((a, b) => b.dateKey.localeCompare(a.dateKey));
    });

    setDiaryJustSaved(true);
    setTimeout(() => setDiaryJustSaved(false), 2200);
    showToast(`${displayTitle} 아래 'Diary' 항목에 일기를 저장했습니다.`);
  };

  const handleSelectArchivePlaylist = (entry: ArchivedDayEntry) => {
    const hydrated = applyEnrichment(hydrateTracksFromCache(entry.playlist));
    setPlaylist(hydrated);
    setSelectedTrack(hydrated[0] ?? null);
    setActiveArchiveTitle(entry.displayTitle);
    setHasCustomPlaylistEdit(true);
    if (entry.mood) setManualMood(entry.mood);
    setActiveDiaryDateKey(entry.dateKey);
    setDiaryText(entry.diaryText ?? '');
    setMobilePane('main');
  };

  const handleSelectArchiveDiary = (entry: ArchivedDayEntry) => {
    setActiveDiaryDateKey(entry.dateKey);
    setDiaryText(entry.diaryText ?? '');
    setViewingDiaryEntry({
      ...entry,
      playlist: applyEnrichment(hydrateTracksFromCache(entry.playlist)),
    });
  };

  const handleDeleteArchive = (dateKey: string) => {
    setArchives((prev) => prev.filter((a) => a.dateKey !== dateKey));
    if (activeDiaryDateKey === dateKey) {
      setActiveDiaryDateKey(todayKey);
      setDiaryText('');
    }
    showToast('보관된 항목을 삭제했습니다.');
  };

  // Custom artist management
  const handleAddCustomArtist = async (artistName: string) => {
    const trimmed = artistName.trim();
    if (!trimmed) return;
    setArtistError(null);

    const exists = customArtists.some(
      (a) => a.name.toLowerCase() === trimmed.toLowerCase()
    );
    if (exists) {
      setArtistError(`'${trimmed}' 가수는 이미 목록에 추가되어 있습니다.`);
      return;
    }

    setAddingArtist(true);
    try {
      const tracks = await fetchVerifiedTracksForArtist(trimmed);
      if (tracks.length === 0) {
        setArtistError(
          `'${trimmed}' 가수의 실제 발매곡을 찾지 못했습니다. 정확한 가수 이름을 입력해 주세요.`
        );
        return;
      }

      const entry: CustomArtistEntry = {
        id: `artist-${Date.now()}`,
        name: tracks[0]?.artist || trimmed,
        enabled: true,
        tracks,
        addedAt: new Date().toISOString(),
      };
      setCustomArtists((prev) => [entry, ...prev]);
      showToast(`'${entry.name}' 가수를 내 추천 목록에 추가했습니다.`);
    } catch {
      setArtistError('가수 정보를 조회하는 중 오류가 발생했습니다.');
    } finally {
      setAddingArtist(false);
    }
  };

  const handleToggleArtistEnabled = (artistId: string) => {
    setCustomArtists((prev) =>
      prev.map((a) => (a.id === artistId ? { ...a, enabled: !a.enabled } : a))
    );
  };

  const handleRemoveCustomArtist = (artistId: string) => {
    setCustomArtists((prev) => prev.filter((a) => a.id !== artistId));
    showToast('가수를 목록에서 삭제했습니다.');
  };

  const activeArchiveEntry = archives.find((a) => a.dateKey === activeDiaryDateKey);

  return (
    <div id="top" className="relative min-h-screen flex flex-col">
      {/* Dynamic Weather Photographic Background + Subtle Ambient Animations */}
      <WeatherBackdrop theme={theme} />

      {/* Top Navigation & Music Search */}
      <TopHeader
        theme={theme}
        weather={weather}
        activeMood={activeMood}
        now={now}
        playingTrackId={playingTrackId}
        onSelectTrack={(track) => {
          setSelectedTrack(track);
          setMobilePane('main');
        }}
        onAddToPlaylist={handleAddToPlaylist}
        onTogglePlayPreview={handleTogglePlayPreview}
      />

      {/* Mobile / Tablet Pane Switcher */}
      <div className="xl:hidden relative z-20 max-w-[1440px] w-full mx-auto px-4 pt-4">
        <div
          className={`grid grid-cols-3 gap-1 p-1 rounded-xl ${
            theme.isDark ? 'bg-slate-900/80 border border-slate-700' : 'bg-white/80 border border-white'
          }`}
        >
          <button
            type="button"
            onClick={() => setMobilePane('main')}
            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mobilePane === 'main' ? theme.accentBgClass : ''
            }`}
          >
            날씨 &amp; 음악
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('archive')}
            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mobilePane === 'archive' ? theme.accentBgClass : ''
            }`}
          >
            보관함 · 가수 ({archives.length})
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('diary')}
            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              mobilePane === 'diary' ? theme.accentBgClass : ''
            }`}
          >
            Diary
          </button>
        </div>
      </div>

      {/* Main 3-Column Workspace: Left Archive + Custom Artists | Center Weather & Music | Right Lined Diary */}
      <main className="relative z-10 flex-1 max-w-[1440px] w-full mx-auto px-4 md:px-6 py-5 md:py-6">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
          {/* Left Column: Date-Titled Archive List + New Custom Artists Panel + QR Share beneath it */}
          <div
            className={`xl:col-span-3 xl:sticky xl:top-20 xl:max-h-[calc(100vh-6rem)] xl:overflow-y-auto xl:pr-1 flex flex-col gap-5 ${
              mobilePane === 'archive' ? 'flex' : 'hidden xl:flex'
            }`}
          >
            <ArchiveSidebar
              theme={theme}
              archives={archives}
              activeArchiveDate={activeDiaryDateKey}
              favorites={enrichedFavorites}
              onSelectArchivePlaylist={handleSelectArchivePlaylist}
              onSelectArchiveDiary={handleSelectArchiveDiary}
              onDeleteArchive={handleDeleteArchive}
              onSaveTodayPlaylist={handleSaveTodayPlaylist}
              onAddTrackToPlaylist={handleAddToPlaylist}
              onToggleFavorite={handleToggleFavorite}
              onSelectTrack={(track) => {
                setSelectedTrack(track);
                setMobilePane('main');
              }}
            />

            <CustomArtistsPanel
              theme={theme}
              customArtists={customArtists}
              addingArtist={addingArtist}
              artistError={artistError}
              onAddArtist={handleAddCustomArtist}
              onToggleArtistEnabled={handleToggleArtistEnabled}
              onRemoveArtist={handleRemoveCustomArtist}
              onAddTrackToPlaylist={handleAddToPlaylist}
              onSelectTrack={(track) => {
                setSelectedTrack(track);
                setMobilePane('main');
              }}
            />
          </div>

          {/* Center Column: Real-Time Weather + 7-Day Forecast + Music Recommendations & Playlist */}
          <div
            className={`xl:col-span-6 flex flex-col gap-5 ${
              mobilePane === 'main' ? 'block' : 'hidden xl:flex'
            }`}
          >
            <WeatherHero
              theme={theme}
              weather={weather}
              loading={weatherLoading}
              error={weatherError}
              geoNotice={geoNotice}
              onRetryWeather={loadWeather}
              onRequestGeolocation={requestGeolocation}
              onSelectCity={handleSelectCity}
            />

            <MusicSection
              theme={theme}
              activeMood={activeMood}
              manualMood={manualMood}
              liveMood={weather?.mood ?? null}
              onSelectMoodOverride={handleSelectMoodOverride}
              recommendations={recommendations}
              playlist={enrichedPlaylist}
              favorites={enrichedFavorites}
              selectedTrack={enrichedSelectedTrack}
              playingTrackId={playingTrackId}
              activeArchiveTitle={activeArchiveTitle}
              onSelectTrack={setSelectedTrack}
              onTogglePlayPreview={handleTogglePlayPreview}
              onToggleFavorite={handleToggleFavorite}
              onAddToPlaylist={handleAddToPlaylist}
              onRemoveFromPlaylist={handleRemoveFromPlaylist}
              onMovePlaylistItem={handleMovePlaylistItem}
              onShufflePlaylist={handleShufflePlaylist}
              onResetToMoodPlaylist={handleResetToMoodPlaylist}
              onSaveTodayPlaylist={handleSaveTodayPlaylist}
            />
          </div>

          {/* Right Column: Lined Paper Diary */}
          <div
            className={`xl:col-span-3 xl:sticky xl:top-20 ${
              mobilePane === 'diary' ? 'block' : 'hidden xl:block'
            }`}
          >
            <DiarySidebar
              theme={theme}
              activeDateDisplay={formatArchiveDateTitle(activeDiaryDateKey)}
              weatherLabel={theme.labelKo}
              temperature={weather?.temperature ?? null}
              selectedTrack={enrichedSelectedTrack}
              diaryText={diaryText}
              onChangeDiaryText={setDiaryText}
              onSaveDiary={handleSaveDiary}
              justSaved={diaryJustSaved}
              lastSavedAt={activeArchiveEntry?.diaryUpdatedAt}
            />
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer
        className={`relative z-10 border-t backdrop-blur-md transition-colors ${
          theme.isDark
            ? 'bg-slate-950/75 border-slate-800/80 text-slate-300'
            : 'bg-white/75 border-white/80 text-slate-700'
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 md:px-6 py-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="font-semibold">Weather &amp; Music</span>
            <span>·</span>
            <span>기상 데이터: Open-Meteo API</span>
            <span>·</span>
            <span>앨범 커버 &amp; 미리듣기: Apple iTunes Search API</span>
            <span>·</span>
            <span>곡 상세 연결: Melon 검색</span>
          </div>
          <div className="flex items-center gap-3 tabular-nums">
            <span>
              날씨 갱신:{' '}
              {weather
                ? new Date(weather.fetchedAt).toLocaleTimeString('ko-KR', {
                    hour: '2-digit',
                    minute: '2-digit',
                    second: '2-digit',
                  })
                : '대기 중'}
            </span>
            <span>·</span>
            <span>브라우저 localStorage 저장 지원</span>
          </div>
        </div>
      </footer>

      {/* Diary Reader Modal when clicking 'Diary' in the Left Archive */}
      <DiaryReaderModal
        entry={viewingDiaryEntry}
        theme={theme}
        onClose={() => setViewingDiaryEntry(null)}
        onEditDiary={(entry) => {
          setActiveDiaryDateKey(entry.dateKey);
          setDiaryText(entry.diaryText ?? '');
          setViewingDiaryEntry(null);
          setMobilePane('diary');
        }}
      />

      {/* Non-intrusive Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-xl text-xs font-medium shadow-xl border ${
            theme.isDark
              ? 'bg-slate-900 text-slate-100 border-slate-700'
              : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
}
