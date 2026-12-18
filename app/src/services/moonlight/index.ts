import type { AppInfo, PlatformAdapter, SunshineApp } from '../../platform';
import type { HomeAssistantService } from '../home-assistant';
import type { GameApp, SettingsService } from '../settings';
import { readJson, writeJson } from '../storage';
import { createStore, type Store } from '../store';
import {
  MOONLIGHT_ID,
  MOONLIGHT_OPERATION,
  moonlightPayload,
  parseServerInfo,
  type ServerInfo,
  serverInfoUrl,
  wakeService,
} from './pc';

const TIMEOUT_MS = 4000;
/** While somebody looks at the games. */
const CHECK_EVERY_MS = 15000;
/** A PC takes a while to start. */
const WAKE_WAIT_MS = 90000;
const COVER_WIDTH = 216;
const COVER_HEIGHT = 288;

/** Off: not set up, or turned off. Waking: asked to turn on, and not on yet. */
export type PcStatus = 'off' | 'checking' | 'on' | 'asleep' | 'waking';

export interface MoonlightState {
  status: PcStatus;
  /** Small JPEG data URLs, by name of the game. */
  covers: Record<string, string>;
}

export interface MoonlightService {
  store: Store<MoonlightState>;
  start(): void;
  /** Asks the PC whether it is on. */
  check(): void;
  /** Keeps asking, until the function it returns is called. */
  watch(): () => void;
  /** Reads the PC and its games. The password is not kept. */
  setUp(host: string, username: string, password: string): Promise<void>;
  /** Resolves once Moonlight was asked to open it. Rejects if Moonlight is not installed. */
  launch(game: GameApp | null): Promise<void>;
  wake(): void;
  forget(): void;
}

export class NoMoonlightError extends Error {
  constructor() {
    super('Moonlight is not installed');
  }
}

const COVERS_KEY = 'game-covers';

/** Small enough to keep: Sunshine's pictures are large PNGs. Null if it cannot be drawn. */
function shrink(dataUrl: string): Promise<string | null> {
  return new Promise((resolve) => {
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = COVER_WIDTH;
        canvas.height = COVER_HEIGHT;
        const context = canvas.getContext('2d');
        if (!context) return resolve(null);
        // Covers the card, cropping whatever does not fit.
        const scale = Math.max(COVER_WIDTH / image.width, COVER_HEIGHT / image.height);
        const width = image.width * scale;
        const height = image.height * scale;
        context.drawImage(
          image,
          (COVER_WIDTH - width) / 2,
          (COVER_HEIGHT - height) / 2,
          width,
          height,
        );
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      } catch (error) {
        console.warn('Could not shrink a cover', error);
        resolve(null);
      }
    };
    image.onerror = () => resolve(null);
    image.src = dataUrl;
  });
}

async function readServerInfo(host: string, request: typeof fetch): Promise<ServerInfo | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await request(serverInfoUrl(host), { signal: controller.signal });
    return response.ok ? parseServerInfo(await response.text()) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** By id first, then by name: whoever installed another build of Moonlight still gets it. */
export function findMoonlight(apps: AppInfo[]): string | null {
  const byId = apps.filter(({ id }) => id === MOONLIGHT_ID)[0];
  const byName = apps.filter(({ name }) => /moonlight/i.test(name))[0];
  const found = byId || byName;
  return found ? found.id : null;
}

interface Needs {
  settings: SettingsService;
  sunshine: PlatformAdapter['sunshine'];
  launchWith: PlatformAdapter['apps']['launchWith'];
  apps: Store<AppInfo[]>;
  home: Pick<HomeAssistantService, 'call'>;
  fetch?: typeof fetch;
  shrinkCover?: (dataUrl: string) => Promise<string | null>;
}

export function createMoonlight({
  settings,
  sunshine,
  launchWith,
  apps,
  home,
  fetch: request = (url, init) => fetch(url, init),
  shrinkCover = shrink,
}: Needs): MoonlightService {
  let checking = 0;
  let wakingUntil = 0;
  let watchers = 0;
  let timer: ReturnType<typeof setInterval> | null = null;

  const isWanted = () => {
    const { enabled, host } = settings.get().moonlight;
    return enabled && !!host;
  };

  const store = createStore<MoonlightState>({
    status: isWanted() ? 'checking' : 'off',
    covers: readJson<Record<string, string>>(COVERS_KEY, {}),
  });

  function update(change: Partial<MoonlightState>): void {
    const next = { ...store.get(), ...change };
    if (JSON.stringify(next) !== JSON.stringify(store.get())) store.set(next);
  }

  async function check(): Promise<void> {
    if (!isWanted()) return update({ status: 'off' });
    const current = ++checking;
    const { host, serverUid } = settings.get().moonlight;
    const info = await readServerInfo(host, request);
    if (current !== checking) return;
    // Another PC at the same address is not the one whose games are listed.
    const isOn = !!info && (!serverUid || info.uniqueId === serverUid);
    if (isOn) wakingUntil = 0;
    const isWaking = !isOn && Date.now() < wakingUntil;
    update({ status: isOn ? 'on' : isWaking ? 'waking' : 'asleep' });
  }

  function keepChecking(): void {
    if (timer !== null) clearInterval(timer);
    timer = watchers > 0 && isWanted() ? setInterval(() => void check(), CHECK_EVERY_MS) : null;
  }

  let wanted = '';
  function onSettings(): void {
    const { enabled, host } = settings.get().moonlight;
    const now = JSON.stringify([enabled, host]);
    if (now === wanted) return;
    wanted = now;
    keepChecking();
    void check();
  }

  async function keepCovers(found: SunshineApp[]): Promise<void> {
    const covers: Record<string, string> = {};
    for (const { name, cover } of found) {
      if (!cover) continue;
      const small = await shrinkCover(cover);
      if (small) covers[name] = small;
    }
    writeJson(COVERS_KEY, covers);
    update({ covers });
  }

  return {
    store,
    start() {
      settings.subscribe(onSettings);
      onSettings();
    },
    check: () => void check(),
    watch() {
      watchers++;
      keepChecking();
      void check();
      let isOver = false;
      return () => {
        if (isOver) return;
        isOver = true;
        watchers--;
        keepChecking();
      };
    },
    async setUp(host, username, password) {
      const info = await readServerInfo(host, request);
      if (!info) throw new Error('no-sunshine');
      const found = await sunshine.listApps(host, username, password);
      settings.update('moonlight', {
        host,
        serverUid: info.uniqueId,
        hostName: info.hostName,
        apps: found.map(({ name, id }) => ({ name, id })),
        enabled: true,
      });
      await keepCovers(found);
      void check();
    },
    async launch(game) {
      const moonlight = findMoonlight(apps.get());
      if (!moonlight) throw new NoMoonlightError();
      const { serverUid } = settings.get().moonlight;
      await launchWith(
        moonlight,
        MOONLIGHT_OPERATION,
        moonlightPayload(serverUid, game ? game.id : null),
      );
    },
    wake() {
      const { wake } = settings.get().moonlight;
      const service = wake && wakeService(wake.id);
      if (!wake || !service) return;
      home.call(service, [wake.id]);
      wakingUntil = Date.now() + WAKE_WAIT_MS;
      update({ status: 'waking' });
    },
    forget() {
      writeJson(COVERS_KEY, {});
      update({ covers: {} });
      settings.update('moonlight', {
        enabled: false,
        host: '',
        serverUid: '',
        hostName: '',
        apps: [],
      });
    },
  };
}
