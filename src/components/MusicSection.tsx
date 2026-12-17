import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkCheck,
  ExternalLink,
  Heart,
  Music,
  Pause,
  Play,
  Plus,
  Shuffle,
  Trash2,
} from 'lucide-react';
import { TrackItem, WeatherMood, WeatherThemeConfig } from '../types';
import { WEATHER_MOOD_ORDER, WEATHER_THEMES } from '../data/weatherThemes';
import { AlbumArtwork } from './AlbumArtwork';

interface MusicSectionProps {
  theme: WeatherThemeConfig;
  activeMood: WeatherMood;
  manualMood: WeatherMood | null;
  liveMood: WeatherMood | null;
  onSelectMoodOverride: (mood: WeatherMood | null) => void;
  recommendations: TrackItem[];
  playlist: TrackItem[];
  favorites: TrackItem[];
  selectedTrack: TrackItem | null;
  playingTrackId: string | null;
  activeArchiveTitle: string | null;
  onSelectTrack: (track: TrackItem) => void;
  onTogglePlayPreview: (track: TrackItem) => void;
  onToggleFavorite: (track: TrackItem) => void;
  onAddToPlaylist: (track: TrackItem) => void;
  onRemoveFromPlaylist: (trackId: string) => void;
  onMovePlaylistItem: (index: number, direction: 'up' | 'down') => void;
  onShufflePlaylist: () => void;
  onResetToMoodPlaylist: () => void;
  onSaveTodayPlaylist: () => void;
}

export const MusicSection: React.FC<MusicSectionProps> = ({
  theme,
  activeMood,
  manualMood,
  liveMood,
  onSelectMoodOverride,
  recommendations,
  playlist,
  favorites,
  selectedTrack,
  playingTrackId,
  activeArchiveTitle,
  onSelectTrack,
  onTogglePlayPreview,
  onToggleFavorite,
  onAddToPlaylist,
  onRemoveFromPlaylist,
  onMovePlaylistItem,
  onShufflePlaylist,
  onResetToMoodPlaylist,
  onSaveTodayPlaylist,
}) => {
  const mutedText = theme.isDark ? 'text-slate-300' : 'text-slate-600';
  const subtleDivider = theme.isDark ? 'border-slate-700/70' : 'border-slate-200/80';
  const favoriteIds = new Set(favorites.map((f) => f.id));
  const playlistIds = new Set(playlist.map((p) => p.id));

  return (
    <div className="flex flex-col gap-5">
      {/* Section 1: Weather-Based Music Recommendation */}
      <section
        aria-label="오늘의 날씨에 어울리는 음악 추천"
        className={`rounded-2xl p-5 md:p-6 ${theme.panelBgClass} ${theme.panelBorderClass}`}
      >
        <div className="flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <p className={`text-xs font-medium ${theme.accentTextClass}`}>
                {theme.labelKo} ({theme.labelEn}) · {theme.musicDirection}
              </p>
              <h2 className="font-serif-editorial text-2xl font-semibold tracking-tight mt-0.5 text-balance">
                오늘의 날씨에 어울리는 음악
              </h2>
            </div>

            {manualMood && liveMood && (
              <button
                type="button"
                onClick={() => onSelectMoodOverride(null)}
                className={`text-xs font-medium underline whitespace-nowrap shrink-0 cursor-pointer ${theme.accentTextClass}`}
              >
                실시간 날씨({WEATHER_THEMES[liveMood].labelKo})로 돌아가기
              </button>
            )}
          </div>

          <p className={`text-sm leading-relaxed ${mutedText}`}>{theme.moodDescription}</p>

          {/* Interactive Weather Mood Selector (users can choose any weather directly) */}
          <div
            className="flex items-center gap-1.5 flex-wrap pt-1"
            role="tablist"
            aria-label="날씨 테마 직접 선택"
          >
            {WEATHER_MOOD_ORDER.map((moodKey) => {
              const cfg = WEATHER_THEMES[moodKey];
              const isActive = activeMood === moodKey;
              return (
                <button
                  key={moodKey}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => onSelectMoodOverride(moodKey)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? theme.accentBgClass
                      : `${theme.subtleSurfaceClass} border ${subtleDivider}`
                  }`}
                >
                  {cfg.labelKo}
                </button>
              );
            })}
          </div>
        </div>

        {/* 10+ Recommended Tracks Grid */}
        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-3">
          {recommendations.map((track) => {
            const isSelected = selectedTrack?.id === track.id;
            const isFav = favoriteIds.has(track.id);
            const inPlaylist = playlistIds.has(track.id);
            const isPlaying = playingTrackId === track.id;
            const reason = track.reasons[activeMood] || track.reasons.default;

            return (
              <article
                key={track.id}
                className={`rounded-xl p-3 border transition-colors flex flex-col justify-between gap-2.5 ${
                  isSelected
                    ? `${theme.accentBorderClass} ${
                        theme.isDark ? 'bg-slate-800/95' : 'bg-white'
                      }`
                    : `${subtleDivider} ${
                        theme.isDark
                          ? 'bg-slate-800/50 hover:bg-slate-800/80'
                          : 'bg-white/75 hover:bg-white/95'
                      }`
                }`}
              >
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => onSelectTrack(track)}
                    className="relative group shrink-0 cursor-pointer"
                    aria-label={`${track.title} 상세보기`}
                  >
                    <AlbumArtwork
                      src={track.artworkUrl}
                      title={track.title}
                      artist={track.artist}
                      sizeClass="w-14 h-14"
                      roundedClass="rounded-xl"
                    />
                  </button>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <a
                          href={track.melonUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-sm font-semibold hover:underline inline-flex items-center gap-1 max-w-full"
                          title="멜론 검색 결과로 이동"
                        >
                          <span className="truncate">{track.title}</span>
                          <ExternalLink className="w-3 h-3 shrink-0 opacity-60" />
                        </a>
                        <p className={`text-xs truncate ${mutedText}`}>
                          {track.artist} · {track.album} ({track.releaseYear})
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        {track.previewUrl && (
                          <button
                            type="button"
                            onClick={() => onTogglePlayPreview(track)}
                            aria-label={isPlaying ? '미리듣기 정지' : '30초 미리듣기'}
                            title={isPlaying ? '미리듣기 정지' : '30초 미리듣기'}
                            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                              isPlaying
                                ? theme.accentBgClass
                                : theme.isDark
                                ? 'hover:bg-slate-700'
                                : 'hover:bg-slate-100'
                            }`}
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
                          onClick={() => onToggleFavorite(track)}
                          aria-label={isFav ? '즐겨찾기 해제' : '즐겨찾기 추가'}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            isFav
                              ? 'text-rose-500 hover:bg-rose-500/10'
                              : theme.isDark
                              ? 'text-slate-400 hover:bg-slate-700'
                              : 'text-slate-400 hover:bg-slate-100'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onAddToPlaylist(track)}
                          aria-label="플레이리스트에 추가"
                          title={inPlaylist ? '이미 플레이리스트에 있음' : '플레이리스트에 추가'}
                          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                            inPlaylist
                              ? theme.accentTextClass
                              : theme.isDark
                              ? 'text-slate-300 hover:bg-slate-700'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={track.melonUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`${track.title} 멜론에서 보기`}
                          title="멜론에서 노래 듣기/검색"
                          className={`px-2 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 ${
                            theme.isDark
                              ? 'bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30'
                              : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/80'
                          }`}
                        >
                          <span>멜론</span>
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      </div>
                    </div>

                    <p className={`text-xs mt-1.5 leading-relaxed ${mutedText}`}>{reason}</p>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Section 2: Interactive Playlist Manager + Selected Track Details */}
      <section
        aria-label="플레이리스트 관리 및 곡 상세정보"
        className={`rounded-2xl p-5 md:p-6 ${theme.panelBgClass} ${theme.panelBorderClass}`}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-current/10">
          <div>
            <h2 className="text-base font-semibold tracking-tight">
              {activeArchiveTitle
                ? `${activeArchiveTitle} 플레이리스트`
                : '오늘의 플레이리스트'}
            </h2>
            <p className={`text-xs mt-0.5 tabular-nums ${mutedText}`}>
              총 {playlist.length}곡 · 각 곡의 앨범 커버와 함께 순서 변경 및 보관이 가능합니다
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={onShufflePlaylist}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${subtleDivider} ${theme.subtleSurfaceClass}`}
            >
              <Shuffle className="w-3.5 h-3.5" aria-hidden="true" />
              랜덤 추천
            </button>
            <button
              type="button"
              onClick={onResetToMoodPlaylist}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${subtleDivider} ${theme.subtleSurfaceClass}`}
            >
              추천곡 불러오기
            </button>
            <button
              type="button"
              onClick={onSaveTodayPlaylist}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${theme.accentBgClass}`}
            >
              <BookmarkCheck className="w-3.5 h-3.5" aria-hidden="true" />
              오늘 날짜로 보관
            </button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left 7 cols: Active Playlist Queue with Album Covers */}
          <div className="lg:col-span-7 flex flex-col gap-2 max-h-[420px] overflow-y-auto pr-1">
            {playlist.length === 0 ? (
              <div className={`rounded-xl p-6 text-center border border-dashed ${subtleDivider}`}>
                <Music className={`w-6 h-6 mx-auto mb-2 opacity-60 ${mutedText}`} />
                <p className="text-xs font-medium">플레이리스트가 비어 있습니다.</p>
                <p className={`text-xs mt-1 ${mutedText}`}>
                  추천곡이나 상단 음악 검색에서 &lsquo;+&rsquo; 버튼을 눌러 곡을 담아보세요.
                </p>
              </div>
            ) : (
              playlist.map((track, index) => {
                const isSelected = selectedTrack?.id === track.id;
                const isFav = favoriteIds.has(track.id);
                const isPlaying = playingTrackId === track.id;

                return (
                  <div
                    key={`${track.id}-${index}`}
                    className={`flex items-center gap-3 p-2.5 rounded-xl border transition-colors ${
                      isSelected
                        ? `${theme.accentBorderClass} ${
                            theme.isDark ? 'bg-slate-800/95' : 'bg-white'
                          }`
                        : `${subtleDivider} ${
                            theme.isDark
                              ? 'bg-slate-800/45 hover:bg-slate-800/80'
                              : 'bg-white/70 hover:bg-white'
                          }`
                    }`}
                  >
                    <span className={`w-5 text-center text-xs tabular-nums ${mutedText}`}>
                      {index + 1}
                    </span>

                    <button
                      type="button"
                      onClick={() => onSelectTrack(track)}
                      className="cursor-pointer shrink-0"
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
                      onClick={() => onSelectTrack(track)}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                    >
                      <p className="text-xs font-semibold truncate">{track.title}</p>
                      <p className={`text-[11px] truncate ${mutedText}`}>
                        {track.artist} · {track.album}
                      </p>
                    </button>

                    <div className="flex items-center gap-0.5 shrink-0">
                      {track.previewUrl && (
                        <button
                          type="button"
                          onClick={() => onTogglePlayPreview(track)}
                          aria-label={isPlaying ? '정지' : '미리듣기'}
                          className={`p-1.5 rounded-lg cursor-pointer ${
                            isPlaying ? theme.accentBgClass : 'hover:bg-current/10'
                          }`}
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
                        onClick={() => onToggleFavorite(track)}
                        aria-label="즐겨찾기"
                        className={`p-1.5 rounded-lg cursor-pointer ${
                          isFav ? 'text-rose-500' : 'opacity-65 hover:opacity-100'
                        }`}
                      >
                        <Heart className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMovePlaylistItem(index, 'up')}
                        disabled={index === 0}
                        aria-label="위로 이동"
                        className="p-1.5 rounded-lg opacity-65 hover:opacity-100 disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMovePlaylistItem(index, 'down')}
                        disabled={index === playlist.length - 1}
                        aria-label="아래로 이동"
                        className="p-1.5 rounded-lg opacity-65 hover:opacity-100 disabled:opacity-25 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <a
                        href={track.melonUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${track.title} 멜론으로 이동`}
                        title="멜론에서 보기"
                        className={`p-1.5 rounded-lg transition-colors ${
                          theme.isDark
                            ? 'text-emerald-300 hover:bg-emerald-500/20'
                            : 'text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                      <button
                        type="button"
                        onClick={() => onRemoveFromPlaylist(track.id)}
                        aria-label="플레이리스트에서 삭제"
                        className="p-1.5 rounded-lg opacity-65 hover:text-rose-500 hover:opacity-100 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Right 5 cols: Selected Track Detail Card */}
          <div
            className={`lg:col-span-5 rounded-xl p-4 border ${subtleDivider} ${
              theme.isDark ? 'bg-slate-800/60' : 'bg-white/85'
            }`}
          >
            {selectedTrack ? (
              <div className="flex flex-col gap-3">
                <div className="flex items-start gap-3.5">
                  <AlbumArtwork
                    src={selectedTrack.artworkUrl}
                    title={selectedTrack.title}
                    artist={selectedTrack.artist}
                    sizeClass="w-24 h-24"
                    roundedClass="rounded-xl"
                  />
                  <div className="min-w-0 flex-1">
                    <p className={`text-[11px] font-medium ${theme.accentTextClass}`}>
                      선택한 곡 상세정보
                    </p>
                    <h3 className="text-base font-bold leading-snug mt-0.5 break-words">
                      {selectedTrack.title}
                    </h3>
                    <p className={`text-xs mt-1 ${mutedText}`}>{selectedTrack.artist}</p>
                    <p className={`text-[11px] mt-0.5 tabular-nums ${mutedText}`}>
                      {selectedTrack.album} · {selectedTrack.releaseYear} · {selectedTrack.genre}
                    </p>
                  </div>
                </div>

                <p className={`text-xs leading-relaxed pt-2 border-t ${subtleDivider} ${mutedText}`}>
                  {selectedTrack.reasons[activeMood] || selectedTrack.reasons.default}
                </p>

                <div className="flex items-center gap-2 flex-wrap pt-1">
                  {selectedTrack.previewUrl && (
                    <button
                      type="button"
                      onClick={() => onTogglePlayPreview(selectedTrack)}
                      className={`px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${theme.accentBgClass}`}
                    >
                      {playingTrackId === selectedTrack.id ? (
                        <>
                          <Pause className="w-3.5 h-3.5" />
                          미리듣기 정지
                        </>
                      ) : (
                        <>
                          <Play className="w-3.5 h-3.5" />
                          30초 미리듣기
                        </>
                      )}
                    </button>
                  )}

                  <a
                    href={selectedTrack.melonUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`px-3 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 ${subtleDivider} ${theme.subtleSurfaceClass}`}
                  >
                    멜론에서 검색하기
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>
            ) : (
              <div className="py-10 text-center">
                <p className={`text-xs ${mutedText}`}>
                  곡을 선택하면 앨범 아트와 상세정보를 확인할 수 있습니다.
                </p>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
