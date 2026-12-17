import React from 'react';
import { Check, Feather, Music2, Save } from 'lucide-react';
import { TrackItem, WeatherThemeConfig } from '../types';
import { WeatherIcon } from './WeatherIcon';

interface DiarySidebarProps {
  theme: WeatherThemeConfig;
  activeDateDisplay: string;
  weatherLabel: string;
  temperature?: number | null;
  selectedTrack: TrackItem | null;
  diaryText: string;
  onChangeDiaryText: (val: string) => void;
  onSaveDiary: () => void;
  justSaved: boolean;
  lastSavedAt?: string;
}

export const DiarySidebar: React.FC<DiarySidebarProps> = ({
  theme,
  activeDateDisplay,
  weatherLabel,
  temperature,
  selectedTrack,
  diaryText,
  onChangeDiaryText,
  onSaveDiary,
  justSaved,
  lastSavedAt,
}) => {
  const mutedText = theme.isDark ? 'text-slate-300' : 'text-slate-600';
  const subtleDivider = theme.isDark ? 'border-slate-700/70' : 'border-slate-200/80';

  return (
    <aside
      aria-label="감성 다이어리"
      className={`rounded-2xl p-4 flex flex-col gap-3 ${theme.panelBgClass} ${theme.panelBorderClass}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="flex items-center gap-1.5">
            <Feather className={`w-4 h-4 ${theme.accentTextClass}`} aria-hidden="true" />
            <h2 className="text-sm font-semibold tracking-tight">Diary</h2>
          </div>
          <p className={`text-xs mt-0.5 tabular-nums ${mutedText}`}>
            {activeDateDisplay} · {weatherLabel}
            {typeof temperature === 'number' ? ` ${temperature}°C` : ''}
          </p>
        </div>

        <button
          type="button"
          onClick={onSaveDiary}
          className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${theme.accentBgClass}`}
        >
          {justSaved ? (
            <>
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              저장됨
            </>
          ) : (
            <>
              <Save className="w-3.5 h-3.5" aria-hidden="true" />
              Diary 저장
            </>
          )}
        </button>
      </div>

      {/* Currently listening context line */}
      <div
        className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs border ${subtleDivider} ${
          theme.isDark ? 'bg-slate-800/55' : 'bg-slate-50/85'
        }`}
      >
        <WeatherIcon mood={theme.id} className={`w-3.5 h-3.5 shrink-0 ${theme.accentTextClass}`} />
        <Music2 className="w-3.5 h-3.5 shrink-0 opacity-65" aria-hidden="true" />
        <span className="truncate">
          {selectedTrack
            ? `${selectedTrack.artist} — ${selectedTrack.title}`
            : '오늘의 플레이리스트와 함께 기록'}
        </span>
      </div>

      {/* Lined Paper Notebook (줄칸) */}
      <div
        className={`relative rounded-xl border px-3.5 py-2 transition-colors ${subtleDivider} ${
          theme.isDark ? 'bg-slate-950/55' : 'bg-amber-50/55'
        }`}
      >
        <textarea
          value={diaryText}
          onChange={(e) => onChangeDiaryText(e.target.value)}
          placeholder="오늘 날씨와 음악을 들으며 떠오른 생각을 줄노트 위에 짧게 남겨보세요..."
          rows={11}
          aria-label="오늘의 날씨와 음악 다이어리 작성"
          style={
            {
              '--diary-line-color': theme.diaryLineColor,
            } as React.CSSProperties
          }
          className={`diary-lined-paper w-full resize-none bg-transparent border-0 focus:outline-none text-[13.5px] tracking-normal placeholder:opacity-55 ${
            theme.isDark ? 'text-slate-100 placeholder:text-slate-400' : 'text-slate-800 placeholder:text-slate-500'
          }`}
        />
      </div>

      <div className={`flex items-center justify-between text-[11px] ${mutedText}`}>
        <span>좌측 목록 해당 날짜 아래 &lsquo;Diary&rsquo;로 보관됩니다</span>
        <span className="tabular-nums">
          {lastSavedAt
            ? `저장 ${new Date(lastSavedAt).toLocaleTimeString('ko-KR', {
                hour: '2-digit',
                minute: '2-digit',
              })}`
            : `${diaryText.length}자`}
        </span>
      </div>
    </aside>
  );
};
