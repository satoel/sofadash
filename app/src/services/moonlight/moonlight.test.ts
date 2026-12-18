import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { AppInfo, SunshineApp } from '../../platform';
import { createSettings } from '../settings';
import { createStore } from '../store';
import { createMoonlight, findMoonlight, NoMoonlightError } from '.';
import { moonlightPayload, parseServerInfo, pcAddress, wakeService } from './pc';

const SERVER_INFO = `<?xml version="1.0" encoding="utf-8"?>
<root status_code="200"><hostname>GAMER</hostname><appversion>7.1.431.-1</appversion>
<uniqueid>0123-ABCD</uniqueid><state>SUNSHINE_SERVER_FREE</state></root>`;

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('understands the PC addresses people type', () => {
  expect(pcAddress('192.168.1.50')).toBe('192.168.1.50');
  expect(pcAddress('https://Gamer.local:47990/')).toBe('gamer.local');
  expect(pcAddress('una pc')).toBeNull();
});

test('reads who the PC is from what Sunshine tells anybody', () => {
  expect(parseServerInfo(SERVER_INFO)).toEqual({ uniqueId: '0123-ABCD', hostName: 'GAMER' });
  expect(parseServerInfo('<html>Not here</html>')).toBeNull();
});

test('writes the request as Smart Hub does, which Moonlight answers', () => {
  const { PAYLOAD } = moonlightPayload('0123-ABCD', 881448767);
  const outer = JSON.parse(PAYLOAD!) as { values: string };
  expect(JSON.parse(outer.values)).toEqual({ serverUid: '0123-ABCD', appId: 881448767 });
  const list = JSON.parse(moonlightPayload('0123-ABCD', null).PAYLOAD!) as { values: string };
  expect(JSON.parse(list.values)).toEqual({ serverUid: '0123-ABCD' });
});

test('knows how to press what turns the PC on', () => {
  expect(wakeService('button.wake_on_lan_pc')).toBe('button.press');
  expect(wakeService('switch.pc')).toBe('switch.turn_on');
  expect(wakeService('script.prender_pc')).toBe('script.turn_on');
  expect(wakeService('light.living')).toBeNull();
});

test('finds Moonlight among the apps, by id or by name', () => {
  const app = (id: string, name: string) => ({ id, name }) as AppInfo;
  expect(findMoonlight([app('a', 'Netflix'), app('MoonLightS.MoonlightWasm', 'Moonlight')])).toBe(
    'MoonLightS.MoonlightWasm',
  );
  expect(findMoonlight([app('other.build', 'Moonlight (dev)')])).toBe('other.build');
  expect(findMoonlight([app('a', 'Netflix')])).toBeNull();
});

const GAMES: SunshineApp[] = [
  { name: 'Desktop', id: 881448767, cover: null },
  { name: 'Hades II', id: 1093255277, cover: 'data:image/png;base64,AAAA' },
];

function setup({ isOn = true, installed = true } = {}) {
  const settings = createSettings();
  const fetch = vi.fn(async () =>
    isOn
      ? ({ ok: true, status: 200, text: async () => SERVER_INFO } as Response)
      : Promise.reject(new Error('unreachable')),
  );
  const listApps = vi.fn(async () => GAMES);
  const launchWith = vi.fn(async () => {});
  const call = vi.fn();
  const apps = createStore<AppInfo[]>(
    installed ? [{ id: 'MoonLightS.MoonlightWasm', name: 'Moonlight' } as AppInfo] : [],
  );
  const moonlight = createMoonlight({
    settings,
    sunshine: { listApps },
    launchWith,
    apps,
    home: { call },
    fetch: fetch as unknown as typeof globalThis.fetch,
    shrinkCover: async (cover) => `small:${cover.length}`,
  });
  moonlight.start();
  return { settings, moonlight, fetch, listApps, launchWith, call };
}

test('stays off until the PC is set up', () => {
  const { moonlight, fetch } = setup();
  expect(moonlight.store.get().status).toBe('off');
  expect(fetch).not.toHaveBeenCalled();
});

test('sets up the PC with its games and their covers, without keeping the password', async () => {
  const { settings, moonlight, listApps } = setup();
  await moonlight.setUp('192.168.1.50', 'ana', 'secreta');
  expect(listApps).toHaveBeenCalledWith('192.168.1.50', 'ana', 'secreta');
  expect(settings.get().moonlight).toMatchObject({
    enabled: true,
    host: '192.168.1.50',
    serverUid: '0123-ABCD',
    hostName: 'GAMER',
    apps: [
      { name: 'Desktop', id: 881448767 },
      { name: 'Hades II', id: 1093255277 },
    ],
  });
  expect(moonlight.store.get().covers).toEqual({ 'Hades II': 'small:26' });
  expect(JSON.stringify(localStorage)).not.toContain('secreta');
  await vi.waitFor(() => expect(moonlight.store.get().status).toBe('on'));
});

test('says so when Sunshine is not there', async () => {
  const { moonlight, listApps } = setup({ isOn: false });
  await expect(moonlight.setUp('192.168.1.50', 'ana', 'secreta')).rejects.toThrow('no-sunshine');
  expect(listApps).not.toHaveBeenCalled();
});

test('opens a game in Moonlight', async () => {
  const { moonlight, launchWith } = setup();
  await moonlight.setUp('192.168.1.50', 'ana', 'secreta');
  await moonlight.launch({ name: 'Hades II', id: 1093255277 });
  const [appId, operation, data] = launchWith.mock.calls[0] as unknown as [
    string,
    string,
    Record<string, string>,
  ];
  expect(appId).toBe('MoonLightS.MoonlightWasm');
  expect(operation).toBe('http://samsung.com/appcontrol/operation/eden_resume');
  expect(data).toEqual(moonlightPayload('0123-ABCD', 1093255277));
});

test('says so when Moonlight is not installed', async () => {
  const { moonlight, launchWith } = setup({ installed: false });
  await moonlight.setUp('192.168.1.50', 'ana', 'secreta');
  await expect(moonlight.launch(null)).rejects.toBeInstanceOf(NoMoonlightError);
  expect(launchWith).not.toHaveBeenCalled();
});

test('turns the PC on through Home Assistant, and waits for it', async () => {
  const { settings, moonlight, call } = setup({ isOn: false });
  settings.update('moonlight', {
    enabled: true,
    host: '192.168.1.50',
    serverUid: '0123-ABCD',
    wake: { id: 'button.encender_pc', name: 'Encender PC' },
  });
  await vi.waitFor(() => expect(moonlight.store.get().status).toBe('asleep'));
  moonlight.wake();
  expect(call).toHaveBeenCalledWith('button.press', ['button.encender_pc']);
  expect(moonlight.store.get().status).toBe('waking');
});

test('forgets the PC', async () => {
  const { settings, moonlight } = setup();
  await moonlight.setUp('192.168.1.50', 'ana', 'secreta');
  moonlight.forget();
  expect(settings.get().moonlight).toMatchObject({ enabled: false, host: '', apps: [] });
  expect(moonlight.store.get()).toMatchObject({ status: 'off', covers: {} });
});
