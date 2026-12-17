import { TrackItem, WeatherMood } from '../types';
import { buildMelonSearchUrl, VERIFIED_MUSIC_CATALOG } from '../data/musicCatalog';

interface ItunesCachedMetadata {
  artworkUrl?: string;
  previewUrl?: string;
  album?: string;
  releaseYear?: number;
}

const ITUNES_CACHE_KEY = 'wm_itunes_artwork_cache_v2';

function loadItunesCache(): Record<string, ItunesCachedMetadata> {
  try {
    const raw = localStorage.getItem(ITUNES_CACHE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function saveItunesCache(cache: Record<string, ItunesCachedMetadata>) {
  try {
    localStorage.setItem(ITUNES_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota errors
  }
}

function upgradeArtworkResolution(url?: string): string | undefined {
  if (!url) return undefined;
  return url.replace(/100x100bb\.jpg$/i, '600x600bb.jpg');
}

export async function fetchItunesTrackMetadata(
  query: string,
  cacheKeyId?: string
): Promise<ItunesCachedMetadata | null> {
  const cache = loadItunesCache();
  const key = cacheKeyId || query.toLowerCase();
  if (cache[key]?.artworkUrl) {
    return cache[key];
  }

  try {
    const params = new URLSearchParams({
      term: query,
      entity: 'song',
      limit: '5',
    });
    const res = await fetch(`https://itunes.apple.com/search?${params.toString()}`);
    if (!res.ok) return null;
    const data = await res.json();
    let first = data?.results?.[0];

    if (!first) {
      const albumParams = new URLSearchParams({
        term: query,
        entity: 'album',
        limit: '3',
      });
      const albumRes = await fetch(`https://itunes.apple.com/search?${albumParams.toString()}`);
      if (albumRes.ok) {
        const albumData = await albumRes.json();
        first = albumData?.results?.[0];
      }
    }

    if (!first) return null;

    const meta: ItunesCachedMetadata = {
      artworkUrl: upgradeArtworkResolution(first.artworkUrl100),
      previewUrl: first.previewUrl,
      album: first.collectionName,
      releaseYear: first.releaseDate ? new Date(first.releaseDate).getFullYear() : undefined,
    };

    cache[key] = meta;
    saveItunesCache(cache);
    return meta;
  } catch {
    return null;
  }
}

export function hydrateTracksFromCache(tracks: TrackItem[]): TrackItem[] {
  const cache = loadItunesCache();
  return tracks.map((t) => {
    const cached = cache[t.id] || cache[t.itunesQuery.toLowerCase()];
    if (!cached) return t;
    return {
      ...t,
      artworkUrl: t.artworkUrl || cached.artworkUrl,
      previewUrl: t.previewUrl || cached.previewUrl,
    };
  });
}

export async function enrichTracksWithArtwork(
  tracks: TrackItem[],
  onUpdate: (enrichedMap: Record<string, ItunesCachedMetadata>) => void
) {
  const cache = loadItunesCache();
  const resultMap: Record<string, ItunesCachedMetadata> = {};
  const toFetch: TrackItem[] = [];

  for (const track of tracks) {
    const cached = cache[track.id];
    if (cached?.artworkUrl) {
      resultMap[track.id] = cached;
    } else {
      toFetch.push(track);
    }
  }

  if (Object.keys(resultMap).length > 0) {
    onUpdate({ ...resultMap });
  }

  // Batch gently to avoid hammering iTunes API while loading quickly
  for (let i = 0; i < toFetch.length; i += 6) {
    const batch = toFetch.slice(i, i + 6);
    await Promise.all(
      batch.map(async (track) => {
        const meta = await fetchItunesTrackMetadata(track.itunesQuery, track.id);
        if (meta) {
          resultMap[track.id] = meta;
        }
      })
    );
    onUpdate({ ...resultMap });
  }
}

export async function searchMusicTracks(
  query: string,
  currentMood: WeatherMood
): Promise<{ results: TrackItem[]; usedRemoteApi: boolean; note?: string }> {
  const q = query.trim().toLowerCase();
  if (!q) return { results: [], usedRemoteApi: false };

  // 1. Search verified local catalog (Korean + English, title + artist + album)
  const localMatches = hydrateTracksFromCache(
    VERIFIED_MUSIC_CATALOG.filter(
      (t) =>
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.album.toLowerCase().includes(q)
    )
  );

  // 2. Also query Apple iTunes Search API for broader real music search (Korean & English)
  try {
    const params = new URLSearchParams({
      term: query.trim(),
      entity: 'song',
      limit: '12',
    });
    const res = await fetch(`https://itunes.apple.com/search?${params.toString()}`);
    if (!res.ok) throw new Error('iTunes search unavailable');
    const data = await res.json();
    const remoteItems: TrackItem[] = (data.results || [])
      .filter((item: any) => item.trackName && item.artistName)
      .map((item: any) => ({
        id: `itunes-${item.trackId}`,
        title: item.trackName,
        artist: item.artistName,
        album: item.collectionName || 'Single',
        releaseYear: item.releaseDate ? new Date(item.releaseDate).getFullYear() : 2024,
        itunesQuery: `${item.artistName} ${item.trackName}`,
        moods: [currentMood],
        reasons: {
          default: `${item.artistName}의 실제 발매곡으로, 검색 결과에서 바로 플레이리스트에 추가하거나 멜론에서 확인할 수 있습니다.`,
        },
        artworkUrl: upgradeArtworkResolution(item.artworkUrl100),
        previewUrl: item.previewUrl,
        melonUrl: buildMelonSearchUrl(item.artistName, item.trackName),
        genre: item.primaryGenreName || 'Music',
        isPriorityArtist: false,
      }));

    // Merge local curated matches first, then deduplicated iTunes matches
    const seenKeys = new Set(
      localMatches.map((t) => `${t.artist.toLowerCase()}::${t.title.toLowerCase()}`)
    );
    const merged = [...localMatches];
    for (const remote of remoteItems) {
      const k = `${remote.artist.toLowerCase()}::${remote.title.toLowerCase()}`;
      if (!seenKeys.has(k)) {
        seenKeys.add(k);
        merged.push(remote);
      }
    }

    return { results: merged, usedRemoteApi: true };
  } catch {
    return {
      results: localMatches,
      usedRemoteApi: false,
      note: '외부 음악 검색 API 연결이 원활하지 않아 검증된 로컬 음악 카탈로그에서 검색했습니다.',
    };
  }
}

const MOOD_REASON_SUFFIX: Record<WeatherMood, string> = {
  sunny: '맑고 화창한 날씨의 기분 좋은 분위기와 잘 어울려 추천 목록에 함께 담았습니다.',
  cloudy: '구름 낀 차분한 하늘 아래 감성적인 여운을 더해줄 트랙으로 추천합니다.',
  rainy: '비 내리는 날의 서정적인 공기와 자연스럽게 스며드는 곡입니다.',
  snowy: '눈이 내리는 포근한 날 따뜻한 온기를 보태줄 감성 곡입니다.',
  heatwave: '무더운 날씨 속에서 시원한 기분 전환을 도와줄 추천곡입니다.',
  cold: '쌀쌀한 공기 속에서 마음을 따뜻하게 감싸줄 감성 트랙입니다.',
  night: '깊은 밤의 고요한 무드와 잘 어우러져 추천 목록에 담았습니다.',
};

export async function fetchVerifiedTracksForArtist(
  artistName: string
): Promise<TrackItem[]> {
  const trimmed = artistName.trim();
  if (!trimmed) return [];
  const normQuery = trimmed.toLowerCase();

  // Check local verified catalog first
  const localMatches = hydrateTracksFromCache(
    VERIFIED_MUSIC_CATALOG.filter((t) =>
      t.artist.toLowerCase().includes(normQuery)
    )
  );

  try {
    const params = new URLSearchParams({
      term: trimmed,
      entity: 'song',
      attribute: 'artistTerm',
      limit: '10',
    });
    const res = await fetch(`https://itunes.apple.com/search?${params.toString()}`);
    if (!res.ok) throw new Error('iTunes artist search failed');
    const data = await res.json();

    const rawItems: any[] = Array.isArray(data.results) ? data.results : [];
    const seenTitles = new Set<string>(
      localMatches.map((t) => t.title.toLowerCase())
    );
    const merged: TrackItem[] = [...localMatches];

    for (const item of rawItems) {
      if (!item.trackName || !item.artistName) continue;
      const titleKey = String(item.trackName).toLowerCase();
      if (seenTitles.has(titleKey)) continue;
      seenTitles.add(titleKey);

      const moodReasons: Partial<Record<WeatherMood, string>> & { default: string } = {
        sunny: `${item.artistName}의 실제 발매곡으로, ${MOOD_REASON_SUFFIX.sunny}`,
        cloudy: `${item.artistName}의 실제 발매곡으로, ${MOOD_REASON_SUFFIX.cloudy}`,
        rainy: `${item.artistName}의 실제 발매곡으로, ${MOOD_REASON_SUFFIX.rainy}`,
        snowy: `${item.artistName}의 실제 발매곡으로, ${MOOD_REASON_SUFFIX.snowy}`,
        heatwave: `${item.artistName}의 실제 발매곡으로, ${MOOD_REASON_SUFFIX.heatwave}`,
        cold: `${item.artistName}의 실제 발매곡으로, ${MOOD_REASON_SUFFIX.cold}`,
        night: `${item.artistName}의 실제 발매곡으로, ${MOOD_REASON_SUFFIX.night}`,
        default: `직접 추가하신 가수 ${item.artistName}의 실제 발매곡입니다.`,
      };

      merged.push({
        id: `custom-${item.trackId}`,
        title: item.trackName,
        artist: item.artistName,
        album: item.collectionName || 'Single',
        releaseYear: item.releaseDate
          ? new Date(item.releaseDate).getFullYear()
          : 2024,
        itunesQuery: `${item.artistName} ${item.trackName}`,
        moods: ['sunny', 'cloudy', 'rainy', 'snowy', 'heatwave', 'cold', 'night'],
        reasons: moodReasons,
        artworkUrl: upgradeArtworkResolution(item.artworkUrl100),
        previewUrl: item.previewUrl,
        melonUrl: buildMelonSearchUrl(item.artistName, item.trackName),
        genre: item.primaryGenreName || 'Music',
        isPriorityArtist: true,
      });

      if (merged.length >= 6) break;
    }

    return merged;
  } catch {
    return localMatches;
  }
}

