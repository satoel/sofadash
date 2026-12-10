import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createSettings } from './settings';
import { createWeather } from './weather';
import { type City, openMeteo, type WeatherApi, type WeatherReading } from './weather-api';

const MINUTE = 60000;
const cordoba: City = { name: 'Córdoba', region: 'Argentina', latitude: -31.41, longitude: -64.19 };
const madrid: City = { name: 'Madrid', region: 'España', latitude: 40.42, longitude: -3.7 };
const reading = (celsius: number): WeatherReading => ({
  celsius,
  minCelsius: celsius - 5,
  maxCelsius: celsius + 5,
  code: 0,
});

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function setup(city: City | null = cordoba) {
  const settings = createSettings();
  settings.update('weather', { city });
  const api = {
    fetchWeather: vi.fn<WeatherApi['fetchWeather']>(async () => reading(24)),
    searchCities: vi.fn(async () => []),
  };
  const lifecycle = { isVisible: () => true, onVisibilityChange: () => () => {}, exit: () => {} };
  const weather = createWeather(api, settings, lifecycle);
  weather.start();
  return { weather, settings, api, settle: () => vi.advanceTimersByTimeAsync(0) };
}

test('asks for nothing without a city, or when turned off', async () => {
  const { weather, settings, api } = setup(null);
  await vi.advanceTimersByTimeAsync(60 * MINUTE);
  settings.update('weather', { enabled: false, city: cordoba });
  await vi.advanceTimersByTimeAsync(60 * MINUTE);
  expect(api.fetchWeather).not.toHaveBeenCalled();
  expect(weather.store.get()).toBe(null);
});

test('shows the weather and refreshes it every 15 minutes', async () => {
  const { weather, api, settle } = setup();
  await settle();
  expect(weather.store.get()!.celsius).toBe(24);
  await vi.advanceTimersByTimeAsync(14 * MINUTE);
  expect(api.fetchWeather).toHaveBeenCalledTimes(1);
  await vi.advanceTimersByTimeAsync(2 * MINUTE);
  expect(api.fetchWeather).toHaveBeenCalledTimes(2);
});

test('the next start shows the saved weather right away', async () => {
  await setup().settle();
  expect(setup().weather.store.get()!.celsius).toBe(24);
});

test('without internet, keeps the last weather for three hours', async () => {
  const { weather, api, settle } = setup();
  await settle();
  api.fetchWeather.mockRejectedValue(new Error('offline'));
  await vi.advanceTimersByTimeAsync(179 * MINUTE);
  expect(weather.store.get()).not.toBe(null);
  await vi.advanceTimersByTimeAsync(2 * MINUTE);
  expect(weather.store.get()).toBe(null);
});

test('never shows one city with the weather of another', async () => {
  const { weather, settings, api, settle } = setup();
  let answerCordoba: (value: WeatherReading) => void = () => {};
  await settle();
  api.fetchWeather.mockImplementation((city) =>
    city.name === 'Madrid'
      ? Promise.resolve(reading(10))
      : new Promise((resolve) => (answerCordoba = resolve)),
  );
  await vi.advanceTimersByTimeAsync(16 * MINUTE); // Córdoba is being refreshed, slowly.
  settings.update('weather', { city: madrid });
  expect(weather.store.get()).toBe(null);
  await settle();
  answerCordoba(reading(24));
  await settle();
  expect(weather.store.get()!.celsius).toBe(10);
});

test('changing the unit does not ask again', async () => {
  const { settings, api, settle } = setup();
  await settle();
  settings.update('weather', { unit: 'fahrenheit' });
  await settle();
  expect(api.fetchWeather).toHaveBeenCalledTimes(1);
});

test('reads Open-Meteo answers', async () => {
  const answer = (body: unknown) =>
    vi.stubGlobal(
      'fetch',
      vi.fn(async () => ({ ok: true, json: async () => body })),
    );
  answer({
    results: [
      {
        name: 'Córdoba',
        admin1: 'Andalucía',
        country: 'España',
        latitude: 37.89155,
        longitude: -4.77275,
      },
    ],
  });
  expect(await openMeteo.searchCities('córdoba')).toEqual([
    { name: 'Córdoba', region: 'Andalucía, España', latitude: 37.89, longitude: -4.77 },
  ]);
  answer({});
  expect(await openMeteo.searchCities('xx')).toEqual([]);
  answer({
    current: { temperature_2m: 11.8, weather_code: 3, is_day: 0 },
    daily: { temperature_2m_max: [12.3], temperature_2m_min: [8.9] },
  });
  expect(await openMeteo.fetchWeather(madrid)).toEqual({
    celsius: 11.8,
    minCelsius: 8.9,
    maxCelsius: 12.3,
    code: 3,
    isDay: false,
  });
  answer({
    current: { temperature_2m: null },
    daily: { temperature_2m_max: [], temperature_2m_min: [] },
  });
  await expect(openMeteo.fetchWeather(madrid)).rejects.toThrow('incomplete');
});
