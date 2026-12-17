import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Loader2,
  Mic2,
  Plus,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { CustomArtistEntry, TrackItem, WeatherThemeConfig } from '../types';
import { AlbumArtwork } from './AlbumArtwork';

interface CustomArtistsPanelProps {
  theme: WeatherThemeConfig;
  customArtists: CustomArtistEntry[];
  addingArtist: boolean;
  artistError: string | null;
  onAddArtist: (artistName: string) => Promise<void>;
  onToggleArtistEnabled: (artistId: string) => void;
  onRemoveArtist: (artistId: string) => void;
  onAddTrackToPlaylist: (track: TrackItem) => void;
  onSelectTrack: (track: TrackItem) => void;
}

export const CustomArtistsPanel: React.FC<CustomArtistsPanelProps> = ({
  theme,
  customArtists,
  addingArtist,
  artistError,
  onAddArtist,
  onToggleArtistEnabled,
  onRemoveArtist,
  onAddTrackToPlaylist,
  onSelectTrack,
}) => {
  const [inputName, setInputName] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const mutedText = theme.isDark ? 'text-slate-300' : 'text-slate-600';
  const subtleDivider = theme.isDark ? 'border-slate-700/70' : 'border-slate-200/80';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputName.trim();
    if (!trimmed || addingArtist) return;
    await onAddArtist(trimmed);
    setInputName('');
  };

  return (
    <section
      aria-label="내 관심 가수 목록"
      className={`rounded-2xl p-4 flex flex-col gap-3 ${theme.panelBgClass} ${theme.panelBorderClass}`}
    >
      <div>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <Mic2 className={`w-4 h-4 ${theme.accentTextClass}`} aria-hidden="true" />
            <h2 className="text-sm font-semibold tracking-tight">내 추천 가수 추가</h2>
          </div>
          <span className={`text-[11px] tabular-nums ${mutedText}`}>
            {customArtists.length}명
          </span>
        </div>
        <p className={`text-xs mt-0.5 ${mutedText}`}>
          가수를 추가하면 실제 발매곡이 추천 목록에 함께 반영됩니다
        </p>
      </div>

      {/* Add Artist Input Form */}
      <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
        <label htmlFor="custom-artist-input" className="sr-only">
          추가할 가수 이름
        </label>
        <input
          id="custom-artist-input"
          type="text"
          value={inputName}
          onChange={(e) => setInputName(e.target.value)}
          placeholder="가수 이름 (예: 아이유, 잔나비, Coldplay)"
          className={`flex-1 min-w-0 px-3 py-1.5 rounded-lg text-xs border transition-colors focus:outline-none ${
            theme.isDark
              ? 'bg-slate-800/80 border-slate-700 text-slate-100 placeholder:text-slate-400 focus:border-sky-400'
              : 'bg-white/90 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-sky-500'
          }`}
        />
        <button
          type="submit"
          disabled={addingArtist || !inputName.trim()}
          className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 ${theme.accentBgClass}`}
        >
          {addingArtist ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
          ) : (
            <UserPlus className="w-3.5 h-3.5" aria-hidden="true" />
          )}
          추가
        </button>
      </form>

      {artistError && (
        <p className="text-[11px] text-rose-500 leading-snug">{artistError}</p>
      )}

      {/* Custom Artists List */}
      <div className="flex flex-col gap-2 max-h-[340px] overflow-y-auto pr-1">
        {customArtists.length === 0 ? (
          <div className={`rounded-xl p-3.5 text-center border border-dashed ${subtleDivider}`}>
            <p className={`text-xs ${mutedText}`}>
              좋아하는 아티스트를 추가하면 해당 가수의 곡을 바로 추천받고 플레이리스트에 담을 수 있습니다.
            </p>
          </div>
        ) : (
          customArtists.map((artist) => {
            const isExpanded = expandedId === artist.id;
            return (
              <div
                key={artist.id}
                className={`rounded-xl p-2.5 border transition-colors ${subtleDivider} ${
                  theme.isDark ? 'bg-slate-800/50' : 'bg-white/65'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setExpandedId((prev) => (prev === artist.id ? null : artist.id))
                    }
                    className="flex-1 min-w-0 text-left flex items-center gap-1.5 cursor-pointer group"
                  >
                    <span className="text-xs font-semibold truncate group-hover:underline">
                      {artist.name}
                    </span>
                    <span className={`text-[11px] shrink-0 tabular-nums ${mutedText}`}>
                      · {artist.tracks.length}곡
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-3.5 h-3.5 shrink-0 opacity-60" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0 opacity-60" />
                    )}
                  </button>

                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleArtistEnabled(artist.id)}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        artist.enabled
                          ? theme.accentBgClass
                          : theme.isDark
                          ? 'bg-slate-700 text-slate-300'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                      title={
                        artist.enabled
                          ? '추천 목록에 포함 중 (클릭하여 제외)'
                          : '추천에서 일시 제외됨 (클릭하여 포함)'
                      }
                    >
                      {artist.enabled ? '추천 ON' : 'OFF'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveArtist(artist.id)}
                      aria-label={`${artist.name} 삭제`}
                      className={`p-1 rounded-md opacity-65 hover:opacity-100 hover:text-rose-500 transition-opacity cursor-pointer`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Expanded track list for this custom artist */}
                {isExpanded && artist.tracks.length > 0 && (
                  <div className={`mt-2 pt-2 border-t flex flex-col gap-1.5 ${subtleDivider}`}>
                    {artist.tracks.map((track) => (
                      <div
                        key={track.id}
                        className={`flex items-center gap-2 p-1.5 rounded-lg ${
                          theme.isDark ? 'hover:bg-slate-800' : 'hover:bg-white'
                        }`}
                      >
                        <AlbumArtwork
                          src={track.artworkUrl}
                          title={track.title}
                          artist={track.artist}
                          sizeClass="w-8 h-8"
                          roundedClass="rounded-md"
                        />
                        <button
                          type="button"
                          onClick={() => onSelectTrack(track)}
                          className="flex-1 min-w-0 text-left cursor-pointer"
                        >
                          <p className="text-[11px] font-semibold truncate">{track.title}</p>
                          <p className={`text-[10px] truncate ${mutedText}`}>{track.album}</p>
                        </button>
                        <button
                          type="button"
                          onClick={() => onAddTrackToPlaylist(track)}
                          title="플레이리스트에 추가"
                          className="p-1 rounded hover:bg-current/10 cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                        <a
                          href={track.melonUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="멜론에서 보기"
                          className={`p-1 rounded ${
                            theme.isDark ? 'text-emerald-300' : 'text-emerald-700'
                          } hover:bg-current/10`}
                        >
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
};
