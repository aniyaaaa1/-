import React, { useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Heart,
  ListMusic,
  Plus,
  Trash2,
} from 'lucide-react';
import { ArchivedDayEntry, TrackItem, WeatherThemeConfig } from '../types';
import { AlbumArtwork } from './AlbumArtwork';
import { WeatherIcon } from './WeatherIcon';

interface ArchiveSidebarProps {
  theme: WeatherThemeConfig;
  archives: ArchivedDayEntry[];
  activeArchiveDate: string;
  favorites: TrackItem[];
  onSelectArchivePlaylist: (entry: ArchivedDayEntry) => void;
  onSelectArchiveDiary: (entry: ArchivedDayEntry) => void;
  onDeleteArchive: (dateKey: string) => void;
  onSaveTodayPlaylist: () => void;
  onAddTrackToPlaylist: (track: TrackItem) => void;
  onToggleFavorite: (track: TrackItem) => void;
  onSelectTrack: (track: TrackItem) => void;
}

export const ArchiveSidebar: React.FC<ArchiveSidebarProps> = ({
  theme,
  archives,
  activeArchiveDate,
  favorites,
  onSelectArchivePlaylist,
  onSelectArchiveDiary,
  onDeleteArchive,
  onSaveTodayPlaylist,
  onAddTrackToPlaylist,
  onToggleFavorite,
  onSelectTrack,
}) => {
  const [tab, setTab] = useState<'archive' | 'favorites'>('archive');

  const mutedText = theme.isDark ? 'text-slate-300' : 'text-slate-600';
  const subtleDivider = theme.isDark ? 'border-slate-700/70' : 'border-slate-200/80';

  return (
    <aside
      aria-label="보관함 목록"
      className={`rounded-2xl p-4 flex flex-col gap-3.5 ${theme.panelBgClass} ${theme.panelBorderClass}`}
    >
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold tracking-tight">날짜별 보관함</h2>
          <p className={`text-xs mt-0.5 ${mutedText}`}>
            저장한 플레이리스트 &amp; Diary
          </p>
        </div>
        <button
          type="button"
          onClick={onSaveTodayPlaylist}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${theme.accentBgClass}`}
          title="오늘 날짜로 현재 플레이리스트 보관"
        >
          <Plus className="w-3.5 h-3.5" aria-hidden="true" />
          오늘 보관
        </button>
      </div>

      {/* Segmented switcher: Archive vs Favorites */}
      <div
        className={`grid grid-cols-2 gap-1 p-1 rounded-xl ${
          theme.isDark ? 'bg-slate-800/80' : 'bg-slate-100/90'
        }`}
      >
        <button
          type="button"
          onClick={() => setTab('archive')}
          className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'archive'
              ? theme.isDark
                ? 'bg-slate-700 text-white shadow-sm'
                : 'bg-white text-slate-900 shadow-sm'
              : mutedText
          }`}
        >
          보관 목록 ({archives.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('favorites')}
          className={`py-1.5 px-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
            tab === 'favorites'
              ? theme.isDark
                ? 'bg-slate-700 text-white shadow-sm'
                : 'bg-white text-slate-900 shadow-sm'
              : mutedText
          }`}
        >
          즐겨찾기 ({favorites.length})
        </button>
      </div>

      {tab === 'archive' ? (
        <div className="flex flex-col gap-2 max-h-[540px] overflow-y-auto pr-1">
          {archives.length === 0 ? (
            <div className={`rounded-xl p-4 text-center border border-dashed ${subtleDivider}`}>
              <CalendarDays className={`w-6 h-6 mx-auto mb-2 opacity-60 ${mutedText}`} />
              <p className="text-xs font-medium">아직 보관된 날짜가 없습니다.</p>
              <p className={`text-xs mt-1 leading-relaxed ${mutedText}`}>
                마음에 드는 날의 플레이리스트를 &lsquo;오늘 보관&rsquo;으로 저장하거나 우측에서 Diary를 남겨보세요.
              </p>
            </div>
          ) : (
            archives.map((entry) => {
              const isSelected = entry.dateKey === activeArchiveDate;
              const hasPlaylist = entry.playlist.length > 0;
              const hasDiary = Boolean(entry.diaryText && entry.diaryText.trim().length > 0);

              return (
                <div
                  key={entry.dateKey}
                  className={`rounded-xl p-2.5 transition-colors border ${
                    isSelected
                      ? `${theme.accentBorderClass} ${
                          theme.isDark ? 'bg-slate-800/90' : 'bg-white/95'
                        }`
                      : `${subtleDivider} ${
                          theme.isDark ? 'bg-slate-800/45 hover:bg-slate-800/75' : 'bg-white/55 hover:bg-white/85'
                        }`
                  }`}
                >
                  {/* Primary item: Date-titled Playlist */}
                  <div className="flex items-start justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectArchivePlaylist(entry)}
                      className="flex-1 text-left min-w-0 cursor-pointer group"
                    >
                      <div className="flex items-center gap-1.5">
                        <ListMusic
                          className={`w-3.5 h-3.5 shrink-0 ${theme.accentTextClass}`}
                          aria-hidden="true"
                        />
                        <span className="text-xs font-semibold tabular-nums truncate group-hover:underline">
                          {entry.displayTitle}
                        </span>
                      </div>
                      <div className={`flex items-center gap-1.5 text-[11px] mt-1 ${mutedText}`}>
                        {entry.mood && (
                          <WeatherIcon mood={entry.mood} className="w-3 h-3 shrink-0" />
                        )}
                        <span className="truncate">
                          {entry.weatherSummary || '저장된 플레이리스트'}
                          {hasPlaylist ? ` · ${entry.playlist.length}곡` : ''}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteArchive(entry.dateKey)}
                      aria-label={`${entry.displayTitle} 보관 삭제`}
                      className={`p-1 rounded-md opacity-65 hover:opacity-100 transition-opacity cursor-pointer ${
                        theme.isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-200/70'
                      }`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Nested item immediately below that date's playlist: explicitly labeled "Diary" */}
                  <button
                    type="button"
                    onClick={() => onSelectArchiveDiary(entry)}
                    className={`mt-2 w-full flex items-center justify-between gap-2 pl-4 pr-2 py-1.5 rounded-lg text-left transition-colors cursor-pointer ${
                      theme.isDark
                        ? 'bg-slate-900/60 hover:bg-slate-900 text-slate-200'
                        : 'bg-slate-100/80 hover:bg-slate-200/70 text-slate-800'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      <BookOpen
                        className={`w-3.5 h-3.5 shrink-0 ${theme.accentTextClass}`}
                        aria-hidden="true"
                      />
                      <span className="text-xs font-semibold tracking-tight shrink-0">
                        Diary
                      </span>
                      {hasDiary ? (
                        <span className={`text-[11px] truncate ${mutedText}`}>
                          · {entry.diaryText?.trim().slice(0, 26)}
                        </span>
                      ) : (
                        <span className={`text-[11px] truncate ${mutedText}`}>
                          · 작성하기
                        </span>
                      )}
                    </div>
                  </button>
                </div>
              );
            })
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-2 max-h-[540px] overflow-y-auto pr-1">
          {favorites.length === 0 ? (
            <div className={`rounded-xl p-4 text-center border border-dashed ${subtleDivider}`}>
              <Heart className={`w-6 h-6 mx-auto mb-2 opacity-60 ${mutedText}`} />
              <p className="text-xs font-medium">즐겨찾기한 곡이 없습니다.</p>
              <p className={`text-xs mt-1 ${mutedText}`}>
                곡 목록에서 하트 버튼을 누르면 이곳에 모아볼 수 있습니다.
              </p>
            </div>
          ) : (
            favorites.map((track) => (
              <div
                key={track.id}
                className={`flex items-center gap-2.5 p-2 rounded-xl border ${subtleDivider} ${
                  theme.isDark ? 'bg-slate-800/50' : 'bg-white/65'
                }`}
              >
                <AlbumArtwork
                  src={track.artworkUrl}
                  title={track.title}
                  artist={track.artist}
                  sizeClass="w-10 h-10"
                  roundedClass="rounded-lg"
                />
                <button
                  type="button"
                  onClick={() => onSelectTrack(track)}
                  className="flex-1 min-w-0 text-left cursor-pointer"
                >
                  <p className="text-xs font-semibold truncate hover:underline">{track.title}</p>
                  <p className={`text-[11px] truncate ${mutedText}`}>{track.artist}</p>
                </button>
                <button
                  type="button"
                  onClick={() => onAddTrackToPlaylist(track)}
                  title="플레이리스트에 추가"
                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                    theme.isDark ? 'hover:bg-slate-700' : 'hover:bg-slate-200/80'
                  }`}
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onToggleFavorite(track)}
                  title="즐겨찾기 해제"
                  className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-500/10 transition-colors cursor-pointer"
                >
                  <Heart className="w-3.5 h-3.5 fill-current" />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </aside>
  );
};
