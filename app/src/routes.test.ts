import { expect, test } from 'vitest';
import { HOME, parentOf, type Route } from './routes';

const ROUTES: Route[] = [
  { name: 'apps' },
  { name: 'settings', section: 'system' },
  { name: 'overlay', sourceId: 'HDMI2' },
  { name: 'city' },
  { name: 'app-menu', appId: 'x', from: 'apps' },
  { name: 'source-menu', sourceId: 'HDMI2', from: 'settings' },
  { name: 'source-name', sourceId: 'HDMI2', from: 'home' },
  { name: 'jellyfin' },
  { name: 'jellyfin-sign-in', method: 'quick' },
  {
    name: 'player',
    item: { id: 'x', title: 'x', detail: '', resumeAt: 0, progress: 0, image: null },
    from: 'jellyfin',
  },
  { name: 'games' },
  { name: 'moonlight-setup' },
  { name: 'moonlight-wake' },
];

test.each(ROUTES)('Back always leads home from $name', (route) => {
  let current: Route | null = route;
  for (let i = 0; i < 4 && current!.name !== 'home'; i++) current = parentOf(current!);
  expect(current).toEqual(HOME);
});

test('Back from home leaves the app', () => expect(parentOf(HOME)).toBe(null));
