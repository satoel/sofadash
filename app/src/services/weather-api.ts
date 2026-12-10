import { currentLanguage } from '../i18n';
/** Open-Meteo: free, no account and no key (docs/decisions.md, ADR-010). */
const TIMEOUT_MS = 10000;

export interface City {
  name: string;
  /** Province and country, to tell apart cities with the same name. */
  region: string;
  latitude: number;
  longitude: number;
}

/** Always in Celsius: the unit is a matter of display. */
export interface WeatherReading {
  celsius: number;
  minCelsius: number;
  maxCelsius: number;
  /** WMO weather code. */
  code: number;
  /** Missing in what versions up to 0.3.1 saved. */
  isDay?: boolean;
}

export interface WeatherApi {
  searchCities(name: string): Promise<City[]>;
  fetchWeather(city: City): Promise<WeatherReading>;
}

async function getJson<T>(url: string): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
    return (await response.json()) as T;
  } finally {
    clearTimeout(timer);
  }
}

interface SearchResponse {
  results?: Array<{
    name: string;
    admin1?: string;
    country?: string;
    latitude: number;
    longitude: number;
  }>;
}

interface ForecastResponse {
  current: { temperature_2m: number; weather_code: number; is_day: number };
  daily: { temperature_2m_max: number[]; temperature_2m_min: number[] };
}

/** About 1 km: plenty for the weather, and it does not give away an address. */
const roundCoordinate = (n: number) => Math.round(n * 100) / 100;

export const openMeteo: WeatherApi = {
  async searchCities(name) {
    const { results } = await getJson<SearchResponse>(
      `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=5&language=${currentLanguage()}&format=json`,
    );
    return (results || []).map((city) => ({
      name: city.name,
      region: [city.admin1, city.country].filter(Boolean).join(', '),
      latitude: roundCoordinate(city.latitude),
      longitude: roundCoordinate(city.longitude),
    }));
  },

  async fetchWeather({ latitude, longitude }) {
    const { current, daily } = await getJson<ForecastResponse>(
      `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
        '&current=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min' +
        '&timezone=auto&forecast_days=1',
    );
    const reading = {
      celsius: current.temperature_2m,
      minCelsius: daily.temperature_2m_min[0]!,
      maxCelsius: daily.temperature_2m_max[0]!,
      code: current.weather_code,
    };
    if (!Object.values(reading).every((n) => typeof n === 'number')) {
      throw new Error('Open-Meteo sent an incomplete answer');
    }
    return { ...reading, isDay: current.is_day !== 0 };
  },
};
