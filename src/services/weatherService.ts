import { CityResult, DailyForecast, WeatherMood, WeatherSnapshot } from '../types';

export const SEOUL_COORDS = {
  latitude: 37.5665,
  longitude: 126.978,
  locationName: '서울특별시',
  country: '대한민국',
};

export function describeWmoCode(code: number): string {
  if (code === 0) return '맑음';
  if (code === 1) return '대체로 맑음';
  if (code === 2) return '구름 조금';
  if (code === 3) return '흐림';
  if (code === 45 || code === 48) return '안개';
  if (code >= 51 && code <= 57) return '이슬비';
  if (code >= 61 && code <= 67) return '비';
  if (code >= 71 && code <= 77) return '눈';
  if (code >= 80 && code <= 82) return '소나기';
  if (code === 85 || code === 86) return '눈보라';
  if (code >= 95) return '뇌우';
  return '흐림';
}

export function resolveWeatherMood(
  weatherCode: number,
  temperature: number,
  isDay: boolean
): WeatherMood {
  const isRain =
    (weatherCode >= 51 && weatherCode <= 67) ||
    (weatherCode >= 80 && weatherCode <= 82) ||
    weatherCode >= 95;
  const isSnow =
    (weatherCode >= 71 && weatherCode <= 77) || weatherCode === 85 || weatherCode === 86;

  if (isSnow) return 'snowy';
  if (isRain) return 'rainy';
  if (!isDay) return 'night';
  if (temperature >= 28) return 'heatwave';
  if (temperature <= 5) return 'cold';
  if (weatherCode === 0 || weatherCode === 1) return 'sunny';
  return 'cloudy';
}

async function reverseGeocodeName(lat: number, lon: number): Promise<string> {
  try {
    const res = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=ko`
    );
    if (!res.ok) throw new Error('Reverse geocode error');
    const data = await res.json();
    const parts = [data.city || data.principalSubdivision, data.locality].filter(Boolean);
    const uniqueParts = Array.from(new Set(parts));
    if (uniqueParts.length > 0) {
      return uniqueParts.join(' ');
    }
    if (data.countryName) return data.countryName;
  } catch {
    // Fallback to Open-Meteo coordinates label if reverse geocoder is blocked
  }
  return `위도 ${lat.toFixed(2)}, 경도 ${lon.toFixed(2)}`;
}

export async function fetchWeatherByCoords(
  latitude: number,
  longitude: number,
  options?: {
    explicitName?: string;
    country?: string;
    sourceType?: WeatherSnapshot['sourceType'];
  }
): Promise<WeatherSnapshot> {
  const params = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    current:
      'temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m',
    hourly: 'precipitation_probability',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: '7',
  });

  const response = await fetch(`https://api.open-meteo.com/v1/forecast?${params.toString()}`);
  if (!response.ok) {
    throw new Error(`기상청/Open-Meteo 응답 오류 (HTTP ${response.status})`);
  }

  const data = await response.json();

  if (
    !data ||
    !data.current ||
    typeof data.current.temperature_2m !== 'number' ||
    !data.daily ||
    !Array.isArray(data.daily.time)
  ) {
    throw new Error('유효하지 않은 날씨 데이터 형식입니다.');
  }

  const current = data.current;
  const currentTimeIso: string = current.time;
  let currentPrecipProb = 0;
  if (data.hourly && Array.isArray(data.hourly.time) && Array.isArray(data.hourly.precipitation_probability)) {
    const idx = data.hourly.time.findIndex((t: string) => t === currentTimeIso.slice(0, 13) + ':00');
    const fallbackIdx = idx >= 0 ? idx : 0;
    const rawProb = data.hourly.precipitation_probability[fallbackIdx];
    if (typeof rawProb === 'number') currentPrecipProb = rawProb;
  }

  const dailyForecast: DailyForecast[] = data.daily.time.map((dateStr: string, i: number) => ({
    date: dateStr,
    weatherCode: Number(data.daily.weather_code?.[i] ?? 0),
    tempMax: Math.round(Number(data.daily.temperature_2m_max?.[i] ?? 0)),
    tempMin: Math.round(Number(data.daily.temperature_2m_min?.[i] ?? 0)),
    precipitationProbabilityMax: Number(data.daily.precipitation_probability_max?.[i] ?? 0),
  }));

  const locationName =
    options?.explicitName || (await reverseGeocodeName(latitude, longitude));

  const temp = Math.round(current.temperature_2m);
  const weatherCode = Number(current.weather_code);
  const isDay = Number(current.is_day) === 1;
  const mood = resolveWeatherMood(weatherCode, temp, isDay);

  return {
    locationName,
    country: options?.country,
    latitude,
    longitude,
    temperature: temp,
    apparentTemperature: Math.round(current.apparent_temperature),
    weatherCode,
    conditionLabel: describeWmoCode(weatherCode),
    mood,
    isDay,
    precipitationProbability:
      currentPrecipProb || dailyForecast[0]?.precipitationProbabilityMax || 0,
    humidity: Math.round(current.relative_humidity_2m),
    windSpeed: Math.round(Number(current.wind_speed_10m) * 10) / 10,
    tempMax: dailyForecast[0]?.tempMax ?? temp,
    tempMin: dailyForecast[0]?.tempMin ?? temp,
    dailyForecast,
    fetchedAt: new Date().toISOString(),
    sourceType: options?.sourceType ?? 'default-seoul',
  };
}

export async function searchCities(query: string): Promise<CityResult[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const params = new URLSearchParams({
    name: trimmed,
    count: '6',
    language: 'ko',
    format: 'json',
  });

  const res = await fetch(`https://geocoding-api.open-meteo.com/v1/search?${params.toString()}`);
  if (!res.ok) {
    throw new Error('지역 검색 API 요청에 실패했습니다.');
  }
  const data = await res.json();
  if (!data.results || !Array.isArray(data.results)) {
    return [];
  }

  return data.results.map((item: any) => ({
    id: item.id,
    name: item.name,
    admin1: item.admin1,
    country: item.country,
    latitude: item.latitude,
    longitude: item.longitude,
  }));
}
