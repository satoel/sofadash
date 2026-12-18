import { beforeEach, expect, test, vi } from 'vitest';
import type { AppInfo } from '../platform';
import { createApps, isUserApp } from './apps';
import { TIZENBREW_ID } from './modules';
import { createSettings, DEFAULT_SETTINGS } from './settings';

const app = (id: string, name: string, show = true): AppInfo => ({
  id,
  name,
  show,
  iconPath: null,
});

const tv = (apps: AppInfo[]) => ({
  list: async () => apps,
  launch: vi.fn(async () => {}),
  listModules: async () => [{ type: 'gh', name: 'me/mine', title: 'Mine' }],
  launchModule: vi.fn(async () => {}),
  launchWith: vi.fn(async () => {}),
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

test('the next start has the saved list right away', async () => {
  const platform = tv([app('2', 'beta'), app('1', 'Alfa'), app('org.tizen.x', 'x')]);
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
  expect(createSettings().get()).toEqual({
    ...DEFAULT_SETTINGS,
    language: { id: 'en' },
    setup: { done: false },
  });
});

test('whoever comes from a version without languages keeps Spanish, and no first steps', () => {
  localStorage.setItem('sofadash:settings', '{}');
  expect(createSettings().get()).toEqual(DEFAULT_SETTINGS);
});

test('TizenBrew modules show up as apps, only if TizenBrew is installed', async () => {
  const ids = (service: ReturnType<typeof createApps>) => service.store.get().map(({ id }) => id);
  const without = createApps(tv([app('a.b', 'App')]));
  await without.refresh();
  expect(ids(without)).toEqual(['a.b']);

  const platform = tv([app('a.b', 'App'), app(TIZENBREW_ID, 'TizenBrew')]);
  const apps = createApps(platform);
  await apps.refresh();
  expect(ids(apps)).toEqual(['a.b', TIZENBREW_ID, 'module:npm/@foxreis/tizentube']);
  await apps.findModules();
  expect(ids(createApps(platform))).toEqual(['a.b', 'module:gh/me/mine', TIZENBREW_ID]);
});

test('a module that does not open leaves the user in TizenBrew', async () => {
  const platform = tv([app(TIZENBREW_ID, 'TizenBrew')]);
  const apps = createApps(platform);
  await apps.launch('module:npm/@foxreis/tizentube');
  expect(platform.launchModule).toHaveBeenCalledTimes(1);
  expect(platform.launch).not.toHaveBeenCalled();

  platform.launchModule.mockRejectedValueOnce(new Error('no'));
  vi.spyOn(console, 'error').mockImplementationOnce(() => {});
  await apps.launch('module:npm/@foxreis/tizentube');
  expect(platform.launch).toHaveBeenCalledWith(TIZENBREW_ID);
});

test('the grid of 0.3.4, which was a theme, becomes a layout', () => {
  localStorage.setItem('sofadash:settings', JSON.stringify({ theme: { id: 'sofadash.grid' } }));
  const { theme, layout } = createSettings().get();
  expect([theme.id, layout.id]).toEqual(['sofadash.midnight', 'grid']);
});
