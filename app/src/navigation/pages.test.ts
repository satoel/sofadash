import { expect, test } from 'vitest';
import { validateHome, WIDGETS } from '../layouts/validate';
import { DEFAULT_SETTINGS } from '../services/settings';
import { createWidgets } from '../widgets';
import {
  besides,
  deckPages,
  moduleLayout,
  newOwnId,
  type OwnScreen,
  pageOf,
  routeOf,
  type ScreensChoices,
} from './pages';

const none: ScreensChoices = { order: null, hidden: [], own: [] };
const all = () => true;
const own = (id: string, modules: string[] = ['clock']): OwnScreen => ({
  id,
  name: id,
  layout: null,
  columns: 2,
  modules,
});

test('Inicio goes in the middle and Settings at the end', () => {
  expect(deckPages(none, all)).toEqual(['apps', 'jellyfin', 'home', 'house', 'games', 'settings']);
});

test('leaves out what is off or hidden, but never Inicio', () => {
  const screens = { ...none, hidden: ['apps', 'home'] };
  expect(deckPages(screens, (id) => id !== 'jellyfin')).toEqual([
    'home',
    'house',
    'games',
    'settings',
  ]);
});

test("the user's own screens go before Settings, in the order they chose", () => {
  const screens = { ...none, own: [own('own-1'), own('own-2')] };
  expect(deckPages(screens, all).slice(-3)).toEqual(['own-1', 'own-2', 'settings']);
  const order = ['own-2', 'home', 'gone', 'settings'];
  expect(deckPages({ ...screens, order }, all)).toEqual([
    'own-2',
    'home',
    'apps',
    'jellyfin',
    'house',
    'games',
    'own-1',
    'settings',
  ]);
});

test('the screens beside one, and none past the ends', () => {
  const pages = ['apps', 'home', 'settings'];
  expect(besides(pages, 'home', -1)).toBe('apps');
  expect(besides(pages, 'home', 1)).toBe('settings');
  expect(besides(pages, 'apps', -1)).toBeNull();
  expect(besides(pages, 'settings', 1)).toBeNull();
  expect(besides(pages, 'games', 1)).toBeNull();
});

test('a screen and its route go both ways', () => {
  for (const id of ['home', 'apps', 'house', 'jellyfin', 'games', 'own-3']) {
    expect(pageOf(routeOf(id, 'clock'))).toBe(id);
  }
  expect(routeOf('settings', 'keys')).toEqual({ name: 'settings', section: 'keys' });
  expect(pageOf({ name: 'app-menu', appId: 'x', from: 'apps' })).toBeNull();
});

test('a new screen takes the first free id', () => {
  expect(newOwnId([])).toBe('own-1');
  expect(newOwnId([own('own-1'), own('own-3')])).toBe('own-2');
});

test('modules go in rows of their columns, the wide ones alone, and the tabs last', () => {
  const node = moduleLayout({
    columns: 2,
    modules: ['clock', 'weather', 'ha.status', 'launcher.row', 'scenes', 'nope'],
  });
  expect(validateHome(node, WIDGETS)).toEqual([]);
  const rows = (node as { children: Array<{ widget?: string; children?: unknown[] }> }).children;
  expect(rows.map((row) => row.widget || (row.children ? row.children.length : 'spacer'))).toEqual([
    2,
    1,
    'launcher.row',
    'scenes',
    'spacer',
    'keyhints',
  ]);
});

test('the widgets a theme can use are those Sofadash has', () => {
  const catalog = createWidgets({
    house: null,
    choices: DEFAULT_SETTINGS.homeAssistant,
    hasHome: false,
    hasWeather: false,
  });
  expect(Object.keys(catalog).sort()).toEqual(WIDGETS.slice().sort());
});
