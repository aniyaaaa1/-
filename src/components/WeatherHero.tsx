import React, { useState } from 'react';
import {
  Compass,
  Droplets,
  MapPin,
  RefreshCw,
  Search,
  Thermometer,
  Umbrella,
  Wind,
  AlertCircle,
} from 'lucide-react';
import { CityResult, WeatherSnapshot, WeatherThemeConfig } from '../types';
import { searchCities } from '../services/weatherService';
import { WeatherIcon } from './WeatherIcon';

interface WeatherHeroProps {
  theme: WeatherThemeConfig;
  weather: WeatherSnapshot | null;
  loading: boolean;
  error: string | null;
  geoNotice: string | null;
  onRetryWeather: () => void;
  onRequestGeolocation: () => void;
  onSelectCity: (city: CityResult) => void;
}

function formatShortDay(dateStr: string, index: number): { day: string; dateLabel: string } {
  if (index === 0) {
    return { day: '오늘', dateLabel: dateStr.slice(5).replace('-', '.') };
  }
  const d = new Date(dateStr + 'T00:00:00');
  const dayNames = ['일', '월', '화', '수', '목', '금', '토'];
  return {
    day: `${dayNames[d.getDay()]}요일`,
    dateLabel: `${d.getMonth() + 1}.${d.getDate()}`,
  };
}

export const WeatherHero: React.FC<WeatherHeroProps> = ({
  theme,
  weather,
  loading,
  error,
  geoNotice,
  onRetryWeather,
  onRequestGeolocation,
  onSelectCity,
}) => {
  const [cityQuery, setCityQuery] = useState('');
  const [cityResults, setCityResults] = useState<CityResult[]>([]);
  const [searchingCity, setSearchingCity] = useState(false);
  const [citySearchError, setCitySearchError] = useState<string | null>(null);

  const mutedText = theme.isDark ? 'text-slate-300' : 'text-slate-600';
  const subtleDivider = theme.isDark ? 'border-slate-700/70' : 'border-slate-200/80';

  const handleCitySearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cityQuery.trim()) return;
    setSearchingCity(true);
    setCitySearchError(null);
    try {
      const results = await searchCities(cityQuery);
      setCityResults(results);
      if (results.length === 0) {
        setCitySearchError('검색된 지역이 없습니다. 다른 도시명을 입력해 주세요.');
      }
    } catch (err) {
      setCitySearchError(
        err instanceof Error ? err.message : '지역 검색 중 오류가 발생했습니다.'
      );
    } finally {
      setSearchingCity(false);
    }
  };

  return (
    <section
      aria-label="실시간 날씨 및 주간 기상예보"
      className={`rounded-2xl p-5 md:p-6 ${theme.panelBgClass} ${theme.panelBorderClass}`}
    >
      {/* Top toolbar: Location search (clearly separated from top-center Music Search) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pb-4 border-b border-current/10">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className={`w-4 h-4 shrink-0 ${theme.accentTextClass}`} aria-hidden="true" />
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base font-semibold tracking-tight truncate">
                {weather ? weather.locationName : '위치 확인 중'}
              </h2>
              {weather && (
                <span className={`text-xs ${mutedText}`}>
                  {weather.sourceType === 'geolocation'
                    ? '· 현재 위치 (GPS)'
                    : weather.sourceType === 'searched'
                    ? '· 선택한 지역'
                    : '· 기본 지역 (서울)'}
                </span>
              )}
            </div>
            {geoNotice && (
              <p className={`text-xs mt-0.5 ${mutedText}`}>{geoNotice}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <form onSubmit={handleCitySearch} className="relative flex items-center">
            <label htmlFor="city-weather-search" className="sr-only">
              날씨 지역 검색
            </label>
            <input
              id="city-weather-search"
              type="text"
              value={cityQuery}
              onChange={(e) => setCityQuery(e.target.value)}
              placeholder="지역 검색 (예: 부산, 도쿄, London)"
              className={`w-52 sm:w-56 pl-3 pr-8 py-1.5 rounded-lg text-xs border transition-colors focus:outline-none ${
                theme.isDark
                  ? 'bg-slate-800/80 border-slate-700 text-slate-100 placeholder:text-slate-400 focus:border-sky-400'
                  : 'bg-white/90 border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-sky-500'
              }`}
            />
            <button
              type="submit"
              aria-label="지역 날씨 검색"
              className="absolute right-2 p-0.5 opacity-70 hover:opacity-100 cursor-pointer"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </form>

          <button
            type="button"
            onClick={onRequestGeolocation}
            title="현재 GPS 위치 다시 찾기"
            className={`px-2.5 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1 border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${subtleDivider} ${theme.subtleSurfaceClass}`}
          >
            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
            내 위치
          </button>

          <button
            type="button"
            onClick={onRetryWeather}
            disabled={loading}
            title="날씨 정보 새로고침"
            className={`p-1.5 rounded-lg border transition-colors cursor-pointer ${subtleDivider} ${theme.subtleSurfaceClass}`}
            aria-label="날씨 새로고침"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* City search dropdown results */}
      {(cityResults.length > 0 || citySearchError || searchingCity) && (
        <div
          className={`mt-3 p-2.5 rounded-xl border ${subtleDivider} ${
            theme.isDark ? 'bg-slate-800/75' : 'bg-slate-50/90'
          }`}
        >
          <div className="flex items-center justify-between mb-1.5">
            <span className={`text-xs font-medium ${mutedText}`}>
              {searchingCity ? '지역을 검색하는 중...' : '지역 선택'}
            </span>
            <button
              type="button"
              onClick={() => {
                setCityResults([]);
                setCitySearchError(null);
              }}
              className={`text-xs underline cursor-pointer ${mutedText}`}
            >
              닫기
            </button>
          </div>
          {citySearchError ? (
            <p className="text-xs text-rose-500">{citySearchError}</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-1.5">
              {cityResults.map((city) => (
                <button
                  key={city.id}
                  type="button"
                  onClick={() => {
                    onSelectCity(city);
                    setCityResults([]);
                    setCityQuery('');
                  }}
                  className={`text-left px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer ${
                    theme.isDark
                      ? 'bg-slate-900/70 hover:bg-slate-700 text-slate-100'
                      : 'bg-white hover:bg-sky-50 text-slate-900 border border-slate-200/70'
                  }`}
                >
                  <p className="font-semibold truncate">{city.name}</p>
                  <p className={`text-[11px] truncate ${mutedText}`}>
                    {[city.admin1, city.country].filter(Boolean).join(', ')}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Honest Error State: never display fake weather data when API fails */}
      {error && !weather && (
        <div
          role="alert"
          className={`mt-5 rounded-xl p-5 border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            theme.isDark
              ? 'bg-rose-950/50 border-rose-500/40 text-rose-100'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-rose-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold">실시간 날씨 데이터를 불러오지 못했습니다</p>
              <p className="text-xs mt-1 opacity-85">
                {error} — 실제 기상 API 응답을 확인하지 못해 임의의 수치를 표시하지 않았습니다.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRetryWeather}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            다시 시도
          </button>
        </div>
      )}

      {/* Non-blocking warning if refresh failed while cached real snapshot exists */}
      {error && weather && (
        <div
          role="status"
          className={`mt-3 rounded-xl px-3.5 py-2.5 border flex items-center justify-between gap-3 text-xs ${
            theme.isDark
              ? 'bg-amber-950/40 border-amber-500/30 text-amber-200'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <span>최신 날씨 갱신에 실패했습니다 ({error}).</span>
          <button
            type="button"
            onClick={onRetryWeather}
            className="font-semibold underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            재시도
          </button>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && !weather && (
        <div className="py-10 flex flex-col items-center justify-center gap-2">
          <RefreshCw className={`w-6 h-6 animate-spin ${theme.accentTextClass}`} />
          <p className={`text-sm ${mutedText}`}>실시간 날씨와 기상예보를 불러오는 중입니다...</p>
        </div>
      )}

      {/* Verified Real Weather Display */}
      {weather && (
        <>
          <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            {/* Main Temperature & Condition */}
            <div className="lg:col-span-5 flex items-center gap-4">
              <div
                className={`w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 ${
                  theme.isDark ? 'bg-slate-800/80' : 'bg-white/85 border border-slate-200/70'
                }`}
              >
                <WeatherIcon
                  code={weather.weatherCode}
                  mood={weather.mood}
                  isDay={weather.isDay}
                  className={`w-9 h-9 ${theme.accentTextClass}`}
                />
              </div>
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-bold tracking-tight tabular-nums">
                    {weather.temperature}°
                  </span>
                  <span className="text-lg font-medium">{weather.conditionLabel}</span>
                </div>
                <p className={`text-xs mt-1 tabular-nums ${mutedText}`}>
                  최고 {weather.tempMax}° · 최저 {weather.tempMin}° ·{' '}
                  {weather.isDay ? '주간' : '야간'}
                </p>
              </div>
            </div>

            {/* Detailed Today Metrics */}
            <div className="lg:col-span-7 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div
                className={`rounded-xl p-3 border ${subtleDivider} ${
                  theme.isDark ? 'bg-slate-800/55' : 'bg-white/70'
                }`}
              >
                <div className={`flex items-center gap-1.5 text-[11px] ${mutedText}`}>
                  <Thermometer className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>체감온도</span>
                </div>
                <p className="text-base font-semibold mt-1 tabular-nums">
                  {weather.apparentTemperature}°C
                </p>
              </div>

              <div
                className={`rounded-xl p-3 border ${subtleDivider} ${
                  theme.isDark ? 'bg-slate-800/55' : 'bg-white/70'
                }`}
              >
                <div className={`flex items-center gap-1.5 text-[11px] ${mutedText}`}>
                  <Umbrella className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>강수확률</span>
                </div>
                <p className="text-base font-semibold mt-1 tabular-nums">
                  {weather.precipitationProbability}%
                </p>
              </div>

              <div
                className={`rounded-xl p-3 border ${subtleDivider} ${
                  theme.isDark ? 'bg-slate-800/55' : 'bg-white/70'
                }`}
              >
                <div className={`flex items-center gap-1.5 text-[11px] ${mutedText}`}>
                  <Droplets className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>습도</span>
                </div>
                <p className="text-base font-semibold mt-1 tabular-nums">
                  {weather.humidity}%
                </p>
              </div>

              <div
                className={`rounded-xl p-3 border ${subtleDivider} ${
                  theme.isDark ? 'bg-slate-800/55' : 'bg-white/70'
                }`}
              >
                <div className={`flex items-center gap-1.5 text-[11px] ${mutedText}`}>
                  <Wind className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>풍속</span>
                </div>
                <p className="text-base font-semibold mt-1 tabular-nums">
                  {weather.windSpeed} km/h
                </p>
              </div>
            </div>
          </div>

          {/* 7-Day Forecast Strip */}
          <div className="mt-5 pt-4 border-t border-current/10">
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-xs font-semibold tracking-tight">향후 7일간 기상예보</h3>
              <span className={`text-[11px] tabular-nums ${mutedText}`}>
                갱신 {new Date(weather.fetchedAt).toLocaleTimeString('ko-KR', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
              {weather.dailyForecast.slice(0, 7).map((dayItem, idx) => {
                const { day, dateLabel } = formatShortDay(dayItem.date, idx);
                return (
                  <div
                    key={dayItem.date}
                    className={`rounded-xl px-2.5 py-2.5 flex flex-col items-center text-center border ${subtleDivider} ${
                      idx === 0
                        ? theme.isDark
                          ? 'bg-slate-800/90'
                          : 'bg-white/95'
                        : theme.isDark
                        ? 'bg-slate-800/45'
                        : 'bg-white/55'
                    }`}
                  >
                    <span className="text-xs font-semibold">{day}</span>
                    <span className={`text-[10px] tabular-nums ${mutedText}`}>
                      {dateLabel}
                    </span>
                    <WeatherIcon
                      code={dayItem.weatherCode}
                      isDay={true}
                      className={`w-5 h-5 my-2 ${theme.accentTextClass}`}
                    />
                    <span className="text-xs font-semibold tabular-nums">
                      {dayItem.tempMax}°{' '}
                      <span className={`font-normal ${mutedText}`}>/ {dayItem.tempMin}°</span>
                    </span>
                    <span className={`text-[10px] mt-0.5 tabular-nums ${mutedText}`}>
                      강수 {dayItem.precipitationProbabilityMax}%
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </section>
  );
};
