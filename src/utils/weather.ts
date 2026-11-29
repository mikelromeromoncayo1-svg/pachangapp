export interface WeatherDay {
  date: string; // YYYY-MM-DD
  icon: string;
  tempMax: number;
  rainProb: number;
}

const WEATHER_CACHE_KEY = 'pachangapp_weather_pamplona_v1';
const CACHE_TTL_MS = 30 * 60 * 1000; // 30 minutos

function mapWmoCodeToEmoji(code: number): string {
  if (code === 0) return '☀️';
  if (code <= 3) return '⛅';
  if (code === 45 || code === 48) return '🌫️';
  if (code >= 51 && code <= 67) return '🌧️';
  if (code >= 71 && code <= 77) return '❄️';
  if (code >= 80 && code <= 82) return '🌦️';
  if (code >= 95) return '⛈️';
  return '⛅';
}

/**
 * Obtiene la previsión gratuita de 7 días para Pamplona usando Open-Meteo (sin API key)
 */
export async function fetchPamplonaWeather(): Promise<Record<string, WeatherDay>> {
  try {
    const cachedRaw = localStorage.getItem(WEATHER_CACHE_KEY);
    if (cachedRaw) {
      const cached = JSON.parse(cachedRaw);
      if (Date.now() - cached.savedAt < CACHE_TTL_MS && cached.data) {
        return cached.data;
      }
    }
  } catch {}

  try {
    const url =
      'https://api.open-meteo.com/v1/forecast?latitude=42.8125&longitude=-1.6458&daily=weathercode,temperature_2m_max,precipitation_probability_max&timezone=Europe%2FMadrid';
    const res = await fetch(url);
    if (!res.ok) return {};
    const json = await res.json();
    const daily = json?.daily;
    if (!daily || !Array.isArray(daily.time)) return {};

    const result: Record<string, WeatherDay> = {};
    daily.time.forEach((dateStr: string, idx: number) => {
      result[dateStr] = {
        date: dateStr,
        icon: mapWmoCodeToEmoji(daily.weathercode?.[idx] ?? 1),
        tempMax: Math.round(daily.temperature_2m_max?.[idx] ?? 15),
        rainProb: Math.round(daily.precipitation_probability_max?.[idx] ?? 0),
      };
    });

    try {
      localStorage.setItem(
        WEATHER_CACHE_KEY,
        JSON.stringify({ savedAt: Date.now(), data: result })
      );
    } catch {}

    return result;
  } catch {
    return {};
  }
}
