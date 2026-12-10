import { beforeEach, expect, test } from 'vitest';
import type { AppInfo } from '../platform';
import { createApps, isUserApp, pickPinned } from './apps';
import { createSettings, DEFAULT_SETTINGS } from './settings';

const app = (id: string, name: string, show = true): AppInfo => ({
  id,
  name,
  show,
  iconPath: null,
});

beforeEach(() => localStorage.clear());

test.each([
  ['MoonLightS.MoonlightWasm', 'Moonlight'],
  ['org.tizen.netflix-app', 'Netflix'],
  ['org.tizen.browser', 'Internet'],
  ['org.tizen.primevideo-dummy', 'Prime Video'],
])('keeps %s', (id, name) => expect(isUserApp(app(id, name))).toBe(true));

test.each([
  ['org.tizen.settings', 'Settings'],
  ['MoonLightS.service', 'Moonlight'],
  ['MCmYXNxgcu.DisneyPlusService', 'Disney+'],
  ['30IKH0OX8U.x', 'YouTube'],
  ['SofadashTV.Sofadash', 'Sofadash'],
  ['a.b', ''],
])('drops %s', (id, name) => expect(isUserApp(app(id, name))).toBe(false));

test('drops hidden apps', () => expect(isUserApp(app('a.b', 'App', false))).toBe(false));

test('pins by preference, up to the limit', () => {
  const apps = [app('1', 'Netflix'), app('2', 'Otra'), app('3', 'Moonlight'), app('4', 'Jellyfin')];
  expect(pickPinned(apps, 2).map((a) => a.name)).toEqual(['Moonlight', 'Jellyfin']);
});

test('the next start has the saved list right away', async () => {
  const platform = {
    list: async () => [app('2', 'beta'), app('1', 'Alfa'), app('org.tizen.x', 'x')],
    launch: async () => {},
  };
  const first = createApps(platform);
  expect(first.store.get()).toEqual([]);
  await first.refresh();
  expect(
    createApps(platform)
      .store.get()
      .map((a) => a.name),
  ).toEqual(['Alfa', 'beta']);
});

test('settings survive a restart and broken storage', () => {
  createSettings().update('hdmi', { openMode: 'direct' });
  expect(createSettings().get().hdmi).toEqual({ ...DEFAULT_SETTINGS.hdmi, openMode: 'direct' });
  localStorage.setItem('sofadash:settings', '{oops');
  expect(createSettings().get()).toEqual(DEFAULT_SETTINGS);
});
