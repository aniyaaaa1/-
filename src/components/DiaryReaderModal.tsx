import React, { useEffect } from 'react';
import { BookOpen, Edit3, X } from 'lucide-react';
import { ArchivedDayEntry, WeatherThemeConfig } from '../types';
import { AlbumArtwork } from './AlbumArtwork';
import { WeatherIcon } from './WeatherIcon';

interface DiaryReaderModalProps {
  entry: ArchivedDayEntry | null;
  theme: WeatherThemeConfig;
  onClose: () => void;
  onEditDiary: (entry: ArchivedDayEntry) => void;
}

export const DiaryReaderModal: React.FC<DiaryReaderModalProps> = ({
  entry,
  theme,
  onClose,
  onEditDiary,
}) => {
  useEffect(() => {
    if (!entry) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [entry, onClose]);

  if (!entry) return null;

  const mutedText = theme.isDark ? 'text-slate-300' : 'text-slate-600';
  const subtleDivider = theme.isDark ? 'border-slate-700/80' : 'border-slate-200/90';
  const hasContent = Boolean(entry.diaryText && entry.diaryText.trim().length > 0);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${entry.displayTitle} Diary 내용 보기`}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`w-full max-w-xl rounded-2xl p-5 md:p-6 shadow-2xl border max-h-[88vh] flex flex-col gap-4 ${
          theme.isDark
            ? 'bg-slate-900 border-slate-700 text-slate-100'
            : 'bg-white border-slate-200 text-slate-900'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className={`flex items-start justify-between gap-3 pb-3 border-b ${subtleDivider}`}>
          <div>
            <div className="flex items-center gap-2">
              <BookOpen className={`w-4 h-4 ${theme.accentTextClass}`} aria-hidden="true" />
              <h2 className="font-serif-editorial text-lg font-semibold tracking-tight">
                {entry.displayTitle} · Diary
              </h2>
            </div>
            <div className={`flex items-center gap-2 text-xs mt-1 ${mutedText}`}>
              {entry.mood && <WeatherIcon mood={entry.mood} className="w-3.5 h-3.5" />}
              <span>{entry.weatherSummary || '저장된 날의 기록'}</span>
              {entry.diaryUpdatedAt && (
                <span className="tabular-nums">
                  · 작성{' '}
                  {new Date(entry.diaryUpdatedAt).toLocaleTimeString('ko-KR', {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="다이어리 닫기"
            className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
              theme.isDark ? 'hover:bg-slate-800' : 'hover:bg-slate-100'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Lined Paper Diary Reader */}
        <div
          className={`rounded-xl border px-4 py-3 overflow-y-auto min-h-[220px] max-h-[340px] ${subtleDivider} ${
            theme.isDark ? 'bg-slate-950/65' : 'bg-amber-50/60'
          }`}
        >
          {hasContent ? (
            <p
              style={
                {
                  '--diary-line-color': theme.diaryLineColor,
                } as React.CSSProperties
              }
              className="diary-lined-paper whitespace-pre-wrap text-[14px] tracking-normal"
            >
              {entry.diaryText}
            </p>
          ) : (
            <div className="py-12 text-center">
              <p className={`text-sm font-medium ${mutedText}`}>
                이 날짜에 작성된 Diary 내용이 아직 없습니다.
              </p>
              <p className={`text-xs mt-1 ${mutedText}`}>
                아래 &lsquo;다이어리 수정/작성하기&rsquo; 버튼을 눌러 오늘의 감상을 남겨보세요.
              </p>
            </div>
          )}
        </div>

        {/* Associated Playlist Preview */}
        {entry.playlist.length > 0 && (
          <div>
            <p className={`text-xs font-semibold mb-2 ${mutedText}`}>
              이날 함께 들은 플레이리스트 ({entry.playlist.length}곡)
            </p>
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {entry.playlist.slice(0, 6).map((track) => (
                <a
                  key={track.id}
                  href={track.melonUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={`${track.artist} - ${track.title} (멜론에서 보기)`}
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl border shrink-0 transition-colors ${subtleDivider} ${
                    theme.isDark
                      ? 'bg-slate-800/70 hover:bg-slate-800'
                      : 'bg-slate-50 hover:bg-slate-100'
                  }`}
                >
                  <AlbumArtwork
                    src={track.artworkUrl}
                    title={track.title}
                    artist={track.artist}
                    sizeClass="w-8 h-8"
                    roundedClass="rounded-md"
                  />
                  <div className="max-w-[120px]">
                    <p className="text-[11px] font-semibold truncate">{track.title}</p>
                    <p className={`text-[10px] truncate ${mutedText}`}>{track.artist}</p>
                  </div>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={() => onEditDiary(entry)}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${theme.accentBgClass}`}
          >
            <Edit3 className="w-3.5 h-3.5" />
            다이어리 수정/작성하기
          </button>
          <button
            type="button"
            onClick={onClose}
            className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${subtleDivider} ${theme.subtleSurfaceClass}`}
          >
            닫기
          </button>
        </div>
      </div>
    </div>
  );
};
