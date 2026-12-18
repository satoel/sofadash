import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createSettings } from '../settings';
import {
  authorization,
  clock,
  directStream,
  itemFrom,
  jellyfinAddress,
  transcodedStream,
} from './api';
import { createJellyfin } from '.';

const URL = 'http://192.168.0.10:8096';

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const answer = (status: number, body: unknown = null) =>
  ({
    ok: status >= 200 && status < 300,
    status,
    text: async () => (body === null ? '' : JSON.stringify(body)),
  }) as Response;

/** A server that answers by path, and keeps what it was asked. */
function fakeServer(routes: Record<string, (init: RequestInit) => Response>) {
  const calls: Array<{ path: string; init: RequestInit }> = [];
  const fetch = vi.fn(async (url: string, init: RequestInit = {}) => {
    const path = url.slice(URL.length);
    calls.push({ path, init });
    const route = Object.keys(routes).filter((prefix) => path.indexOf(prefix) === 0)[0];
    return route ? routes[route]!(init) : answer(404);
  });
  return { fetch, calls };
}

const movie = {
  Id: 'm1',
  Name: 'Nueve reinas',
  Type: 'Movie',
  ProductionYear: 2000,
  ImageTags: { Primary: 'tag' },
  UserData: { PlaybackPositionTicks: 600 * 10000000, PlayedPercentage: 12.4 },
};
const episode = {
  Id: 'e1',
  Name: 'Piloto',
  Type: 'Episode',
  SeriesId: 's1',
  SeriesName: 'Okupas',
  ParentIndexNumber: 1,
  IndexNumber: 1,
  SeriesPrimaryImageTag: 'tag',
};

test('understands the addresses people type', () => {
  expect(jellyfinAddress('192.168.0.10')).toBe(URL);
  expect(jellyfinAddress('https://media.casa.lan/')).toBe('https://media.casa.lan');
  expect(jellyfinAddress('no es una dirección')).toBeNull();
});

test('turns what Jellyfin sends into cards', () => {
  expect(itemFrom(URL, movie)).toEqual({
    id: 'm1',
    title: 'Nueve reinas',
    detail: '2000',
    resumeAt: 600,
    progress: 12,
    image: `${URL}/Items/m1/Images/Primary?fillHeight=330&quality=85`,
  });
  const card = itemFrom(URL, episode);
  expect(card.title).toBe('Okupas');
  expect(card.detail).toBe('T1 · E1 · Piloto');
  expect(card.image).toContain('/Items/s1/');
  expect(itemFrom(URL, { Id: 'x' }).image).toBeNull();
});

test('asks for the video as it is first, then as HLS the TV surely plays', () => {
  const request = {
    url: URL,
    itemId: 'm1',
    mediaSourceId: 'src',
    token: 'tok',
    deviceId: 'sofadash-1',
    playSessionId: 'ps',
  };
  expect(directStream(request).url).toBe(
    `${URL}/Videos/m1/stream?static=true&MediaSourceId=src&PlaySessionId=ps&ApiKey=tok`,
  );
  const hls = transcodedStream(request);
  expect(hls.method).toBe('Transcode');
  expect(hls.url).toContain('/Videos/m1/master.m3u8?');
  expect(hls.url).toContain('VideoCodec=h264');
});

test('tells Jellyfin who is asking', () => {
  expect(authorization('d1')).toContain('DeviceId="d1"');
  expect(authorization('d1', 'tok')).toContain('Token="tok"');
});

test('writes times as a player does', () => {
  expect(clock(65)).toBe('1:05');
  expect(clock(3909)).toBe('1:05:09');
});

test('stays off until somebody signs in', () => {
  const settings = createSettings();
  const { fetch } = fakeServer({});
  const jellyfin = createJellyfin(settings, { fetch });
  jellyfin.start();
  expect(jellyfin.store.get()).toMatchObject({ status: 'off', isLinked: false });
  expect(settings.get().jellyfin.enabled).toBe(false);
  expect(fetch).not.toHaveBeenCalled();
});

test('says so when the password is wrong, and keeps nothing', async () => {
  const settings = createSettings();
  const { fetch } = fakeServer({ '/Users/AuthenticateByName': () => answer(401) });
  const jellyfin = createJellyfin(settings, { fetch });
  jellyfin.start();
  expect(await jellyfin.signIn(URL, 'ana', 'mal')).toBe('wrong');
  expect(jellyfin.store.get().isLinked).toBe(false);
  expect(settings.get().jellyfin.enabled).toBe(false);
});

test('signs in and reads the rows', async () => {
  const settings = createSettings();
  const { fetch, calls } = fakeServer({
    '/Users/AuthenticateByName': () =>
      answer(200, { AccessToken: 'tok', User: { Id: 'u1', Name: 'Ana' } }),
    '/Users/u1/Items/Resume': () => answer(200, { Items: [movie] }),
    '/Users/u1/Items/Latest': () => answer(200, [episode]),
  });
  const jellyfin = createJellyfin(settings, { fetch });
  jellyfin.start();
  expect(await jellyfin.signIn(URL, 'ana', 'clave-9137')).toBe('ok');
  await vi.waitFor(() => expect(jellyfin.store.get().status).toBe('ready'));
  const state = jellyfin.store.get();
  expect(state.resume.map(({ id }) => id)).toEqual(['m1']);
  expect(state.latest.map(({ id }) => id)).toEqual(['e1']);
  expect(settings.get().jellyfin).toMatchObject({ enabled: true, url: URL, userName: 'Ana' });
  // The password is sent once, and never kept.
  expect(JSON.stringify(localStorage)).not.toContain('clave-9137');
  const headers = calls[calls.length - 1]!.init.headers as Record<string, string>;
  expect(headers.Authorization).toContain('Token="tok"');
});

test('asks to sign in again when the server forgets this TV', async () => {
  const settings = createSettings();
  const { fetch } = fakeServer({
    '/Users/AuthenticateByName': () =>
      answer(200, { AccessToken: 'tok', User: { Id: 'u1', Name: 'Ana' } }),
    '/Users/u1/Items': () => answer(401),
  });
  const jellyfin = createJellyfin(settings, { fetch });
  jellyfin.start();
  await jellyfin.signIn(URL, 'ana', 'clave-9137');
  await vi.waitFor(() => expect(jellyfin.store.get().status).toBe('rejected'));
});

test('forgets everything, on the server too', async () => {
  const settings = createSettings();
  const { fetch, calls } = fakeServer({
    '/Users/AuthenticateByName': () =>
      answer(200, { AccessToken: 'tok', User: { Id: 'u1', Name: 'Ana' } }),
    '/Users/u1/Items/Resume': () => answer(200, { Items: [] }),
    '/Users/u1/Items/Latest': () => answer(200, []),
    '/Sessions/Logout': () => answer(204),
  });
  const jellyfin = createJellyfin(settings, { fetch });
  jellyfin.start();
  await jellyfin.signIn(URL, 'ana', 'clave-9137');
  jellyfin.forget();
  expect(jellyfin.store.get()).toMatchObject({ status: 'off', isLinked: false });
  expect(settings.get().jellyfin).toMatchObject({ enabled: false, url: '' });
  expect(calls.some(({ path }) => path === '/Sessions/Logout')).toBe(true);
});

test('signs in with a code approved somewhere else', async () => {
  vi.useFakeTimers();
  const settings = createSettings();
  let approved = false;
  const { fetch } = fakeServer({
    '/QuickConnect/Initiate': () => answer(200, { Code: '123456', Secret: 'sec' }),
    '/QuickConnect/Connect': () => answer(200, { Authenticated: approved }),
    '/Users/AuthenticateWithQuickConnect': () =>
      answer(200, { AccessToken: 'tok', User: { Id: 'u1', Name: 'Ana' } }),
    '/Users/u1/Items': () => answer(200, { Items: [] }),
  });
  const jellyfin = createJellyfin(settings, { fetch });
  jellyfin.start();
  const quick = await jellyfin.quickConnect(URL);
  expect(quick.code).toBe('123456');
  await vi.advanceTimersByTimeAsync(3000);
  expect(jellyfin.store.get().isLinked).toBe(false);
  approved = true;
  await vi.advanceTimersByTimeAsync(3000);
  await quick.done;
  expect(jellyfin.store.get().isLinked).toBe(true);
});

test('a cancelled code signs in nobody', async () => {
  vi.useFakeTimers();
  const settings = createSettings();
  const { fetch } = fakeServer({
    '/QuickConnect/Initiate': () => answer(200, { Code: '123456', Secret: 'sec' }),
    '/QuickConnect/Connect': () => answer(200, { Authenticated: true }),
  });
  const jellyfin = createJellyfin(settings, { fetch });
  const quick = await jellyfin.quickConnect(URL);
  quick.cancel();
  const done = expect(quick.done).rejects.toThrow('cancelled');
  await vi.advanceTimersByTimeAsync(3000);
  await done;
});
