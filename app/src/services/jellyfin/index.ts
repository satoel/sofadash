import type { SettingsService } from '../settings';
import { readJson, writeJson } from '../storage';
import { createStore, type Store } from '../store';
import {
  authorization,
  directStream,
  itemFrom,
  latestPath,
  type MediaItem,
  type RawItem,
  resumePath,
  type Stream,
  type StreamRequest,
  ticks,
  transcodedStream,
} from './api';

const TIMEOUT_MS = 10000;
/** Nobody needs it fresher: what one is watching changes when one watches. */
const FRESH_MS = 60000;
const EVERY_MS = 10 * 60000;
const ROW = 12;
const QUICK_CONNECT_MS = 3000;
const QUICK_CONNECT_TRIES = 100;

/** Off: not signed in, or turned off. Rejected: the token is no longer valid. */
export type JellyfinStatus = 'off' | 'loading' | 'ready' | 'offline' | 'rejected';

export interface JellyfinState {
  status: JellyfinStatus;
  isLinked: boolean;
  /** Started and not finished, newest first. */
  resume: MediaItem[];
  /** Added lately. */
  latest: MediaItem[];
}

export interface QuickConnect {
  /** For the user to approve in another Jellyfin that is signed in. */
  code: string;
  /** Resolves once approved and signed in. */
  done: Promise<void>;
  cancel(): void;
}

/** One time something is played, told to Jellyfin so that "Continue watching" keeps up. */
export interface Playback {
  item: MediaItem;
  /** The best try first. */
  streams: Stream[];
  report(
    event: 'start' | 'progress' | 'stop',
    stream: Stream,
    seconds: number,
    paused: boolean,
  ): void;
}

export interface JellyfinService {
  store: Store<JellyfinState>;
  start(): void;
  /** Reads the rows again, unless they are recent. */
  refresh(force?: boolean): void;
  /** Wrong if the user or the password are not right. */
  signIn(url: string, username: string, password: string): Promise<'ok' | 'wrong'>;
  quickConnect(url: string): Promise<QuickConnect>;
  forget(): void;
  play(item: MediaItem): Promise<Playback>;
}

export class HttpError extends Error {
  constructor(public status: number) {
    super(`Jellyfin answered ${status}`);
  }
}

interface Linked {
  token: string;
  userId: string;
}

// Apart from the settings, which the user may export.
const TOKEN_KEY = 'jellyfin-token';
const DEVICE_KEY = 'jellyfin-device';
const ITEMS_KEY = 'jellyfin-items';

function randomHex(bytes: number): string {
  let text = '';
  for (let i = 0; i < bytes; i++)
    text += `0${Math.floor(Math.random() * 256).toString(16)}`.slice(-2);
  return text;
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function createJellyfin(
  settings: SettingsService,
  { fetch: request = (url: string, init?: RequestInit) => fetch(url, init) } = {},
): JellyfinService {
  let linked = readJson<Linked | null>(TOKEN_KEY, null);
  let deviceId = readJson<string>(DEVICE_KEY, '');
  if (!deviceId) {
    deviceId = `sofadash-${randomHex(8)}`;
    writeJson(DEVICE_KEY, deviceId);
  }
  let lastRead = 0;
  let attempt = 0;
  let timer: ReturnType<typeof setInterval> | null = null;

  const url = () => settings.get().jellyfin.url;
  const isLinked = () => !!linked && !!url();
  const isWanted = () => isLinked() && settings.get().jellyfin.enabled;
  const saved = readJson<Pick<JellyfinState, 'resume' | 'latest'>>(ITEMS_KEY, {
    resume: [],
    latest: [],
  });

  const store = createStore<JellyfinState>({
    status: isWanted() ? 'loading' : 'off',
    isLinked: isLinked(),
    ...(isWanted() ? saved : { resume: [], latest: [] }),
  });

  function update(change: Partial<JellyfinState>): void {
    const next = { ...store.get(), ...change, isLinked: isLinked() };
    if (JSON.stringify(next) !== JSON.stringify(store.get())) store.set(next);
  }

  /** Anonymous: before signing in, which must not depend on an old token. */
  async function call<T>(
    base: string,
    path: string,
    init: RequestInit = {},
    anonymous = false,
  ): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);
    const token = linked && !anonymous ? linked.token : undefined;
    const headers: Record<string, string> = { Authorization: authorization(deviceId, token) };
    if (init.body) headers['Content-Type'] = 'application/json';
    const response = await request(base + path, {
      ...init,
      headers,
      signal: controller.signal,
    }).finally(() => clearTimeout(timeout));
    if (!response.ok) throw new HttpError(response.status);
    const text = await response.text();
    return (text ? JSON.parse(text) : null) as T;
  }

  async function read(): Promise<void> {
    if (!isWanted()) return update({ status: 'off', resume: [], latest: [] });
    const current = ++attempt;
    const { showResume, showLatest } = settings.get().jellyfin;
    const { userId } = linked!;
    const base = url();
    if (!store.get().resume.length && !store.get().latest.length) update({ status: 'loading' });
    try {
      const [resume, latest] = await Promise.all([
        showResume
          ? call<{ Items: RawItem[] }>(base, resumePath(userId, ROW)).then(({ Items }) => Items)
          : Promise.resolve([] as RawItem[]),
        showLatest ? call<RawItem[]>(base, latestPath(userId, ROW)) : Promise.resolve([]),
      ]);
      if (current !== attempt) return;
      lastRead = Date.now();
      const items = {
        resume: resume.map((raw) => itemFrom(base, raw)),
        latest: latest.map((raw) => itemFrom(base, raw)),
      };
      writeJson(ITEMS_KEY, items);
      update({ status: 'ready', ...items });
    } catch (error) {
      if (current !== attempt) return;
      console.warn('Could not read Jellyfin', error);
      const isRejected = error instanceof HttpError && error.status === 401;
      update({ status: isRejected ? 'rejected' : 'offline' });
    }
  }

  function keepReading(): void {
    if (timer !== null) clearInterval(timer);
    timer = isWanted() ? setInterval(() => void read(), EVERY_MS) : null;
  }

  function link(token: string, userId: string): void {
    linked = { token, userId };
    writeJson(TOKEN_KEY, linked);
    lastRead = 0;
  }

  let wanted = '';
  function onSettings(): void {
    const { enabled, url: address, showResume, showLatest } = settings.get().jellyfin;
    const now = JSON.stringify([enabled, address, showResume, showLatest, isLinked()]);
    if (now === wanted) return;
    wanted = now;
    keepReading();
    void read();
  }

  return {
    store,
    start() {
      settings.subscribe(onSettings);
      onSettings();
    },
    refresh(force) {
      if (!isWanted() || (!force && Date.now() - lastRead < FRESH_MS)) return;
      void read();
    },
    async signIn(base, username, password) {
      try {
        const answer = await call<{ AccessToken: string; User: { Id: string; Name: string } }>(
          base,
          '/Users/AuthenticateByName',
          { method: 'POST', body: JSON.stringify({ Username: username, Pw: password }) },
          true,
        );
        link(answer.AccessToken, answer.User.Id);
        settings.update('jellyfin', { url: base, userName: answer.User.Name, enabled: true });
        onSettings();
        return 'ok';
      } catch (error) {
        if (error instanceof HttpError && error.status === 401) return 'wrong';
        throw error;
      }
    },
    async quickConnect(base) {
      const { Code, Secret } = await call<{ Code: string; Secret: string }>(
        base,
        '/QuickConnect/Initiate',
        { method: 'POST' },
        true,
      );
      let isCancelled = false;
      const done = (async () => {
        for (let tries = 0; tries < QUICK_CONNECT_TRIES && !isCancelled; tries++) {
          await wait(QUICK_CONNECT_MS);
          if (isCancelled) break;
          const state = await call<{ Authenticated: boolean }>(
            base,
            `/QuickConnect/Connect?Secret=${encodeURIComponent(Secret)}`,
            {},
            true,
          );
          if (!state.Authenticated) continue;
          const answer = await call<{ AccessToken: string; User: { Id: string; Name: string } }>(
            base,
            '/Users/AuthenticateWithQuickConnect',
            { method: 'POST', body: JSON.stringify({ Secret }) },
            true,
          );
          link(answer.AccessToken, answer.User.Id);
          settings.update('jellyfin', { url: base, userName: answer.User.Name, enabled: true });
          onSettings();
          return;
        }
        throw new Error(isCancelled ? 'cancelled' : 'timeout');
      })();
      return { code: Code, done, cancel: () => (isCancelled = true) };
    },
    forget() {
      const token = linked && linked.token;
      const base = url();
      if (token && base) {
        // So that it is gone from the server's devices too. Nobody waits for it.
        call(base, '/Sessions/Logout', { method: 'POST' }).catch(() => {});
      }
      linked = null;
      writeJson(TOKEN_KEY, null);
      writeJson(ITEMS_KEY, { resume: [], latest: [] });
      settings.update('jellyfin', { url: '', userName: '', enabled: false });
      onSettings();
    },
    async play(item) {
      if (!linked) throw new Error('Jellyfin is not linked');
      const base = url();
      const { userId, token } = linked;
      const info = await call<{ PlaySessionId: string; MediaSources: Array<{ Id: string }> }>(
        base,
        `/Items/${item.id}/PlaybackInfo?UserId=${userId}`,
        { method: 'POST', body: '{}' },
      );
      const source = info.MediaSources[0];
      if (!source) throw new Error('Nothing to play');
      const asked: StreamRequest = {
        url: base,
        itemId: item.id,
        mediaSourceId: source.Id,
        token,
        deviceId,
        playSessionId: info.PlaySessionId,
      };
      const paths = {
        start: '/Sessions/Playing',
        progress: '/Sessions/Playing/Progress',
        stop: '/Sessions/Playing/Stopped',
      };
      return {
        item,
        streams: [directStream(asked), transcodedStream(asked)],
        report(event, stream, seconds, paused) {
          const body = {
            ItemId: item.id,
            MediaSourceId: stream.mediaSourceId,
            PlaySessionId: stream.playSessionId,
            PlayMethod: stream.method,
            PositionTicks: ticks(seconds),
            IsPaused: paused,
            CanSeek: true,
          };
          call(base, paths[event], { method: 'POST', body: JSON.stringify(body) })
            .then(() => event === 'stop' && void read())
            .catch((error) => console.warn(`Could not tell Jellyfin about ${event}`, error));
        },
      };
    },
  };
}
