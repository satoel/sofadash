import type { PlatformAdapter } from '../platform';
import type { SettingsService } from './settings';
import { readJson, writeJson } from './storage';
import { createStore, type Store } from './store';
import type { City, WeatherApi, WeatherReading } from './weather-api';

const MINUTE = 60000;
const REFRESH_MS = 15 * MINUTE;
/** An old temperature is worse than none. */
const EXPIRES_MS = 3 * 60 * MINUTE;

interface SavedReading extends WeatherReading {
  cityKey: string;
  at: number;
}

export interface WeatherService {
  /** Null when it is off, there is no city, or nothing recent enough to show. */
  store: Store<WeatherReading | null>;
  start(): void;
  searchCities: WeatherApi['searchCities'];
}

const keyOf = (city: City) => `${city.latitude},${city.longitude}`;

export function createWeather(
  api: WeatherApi,
  settings: SettingsService,
  lifecycle: PlatformAdapter['lifecycle'],
): WeatherService {
  let saved = readJson<SavedReading | null>('weather', null);
  /** The city of the request in flight. */
  let loading: string | null = null;

  function wantedCity(): City | null {
    const { enabled, city } = settings.get().weather;
    return enabled ? city : null;
  }

  /** The saved reading, if it is of this city and recent enough. */
  function savedFor(city: City | null, maxAgeMs: number): SavedReading | null {
    if (!city || !saved || saved.cityKey !== keyOf(city)) return null;
    return Math.abs(Date.now() - saved.at) < maxAgeMs ? saved : null;
  }

  const store = createStore<WeatherReading | null>(savedFor(wantedCity(), EXPIRES_MS));

  function show(): void {
    const reading = savedFor(wantedCity(), EXPIRES_MS);
    if (reading !== store.get()) store.set(reading);
  }

  async function update(): Promise<void> {
    show();
    const city = wantedCity();
    if (!city || !lifecycle.isVisible() || savedFor(city, REFRESH_MS)) return;
    const cityKey = keyOf(city);
    if (loading === cityKey) return;
    loading = cityKey;
    try {
      const reading = await api.fetchWeather(city);
      if (loading !== cityKey) return; // Another city was picked meanwhile.
      saved = { ...reading, cityKey, at: Date.now() };
      writeJson('weather', saved);
      show();
    } catch (error) {
      // Retried on the next tick. Meanwhile, the last reading stays until it expires.
      console.warn('Could not get the weather', error);
    } finally {
      if (loading === cityKey) loading = null;
    }
  }

  return {
    store,
    searchCities: api.searchCities,
    start() {
      update();
      setInterval(update, MINUTE);
      lifecycle.onVisibilityChange(update);
      settings.subscribe(update);
    },
  };
}
