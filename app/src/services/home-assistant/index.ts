import type { LinkResult } from '../../platform';
import type { SettingsService } from '../settings';
import { readJson, writeJson } from '../storage';
import { createStore, type Store } from '../store';
import { type Client, type Connect, connect as connectForReal, RejectedError } from './client';
import { DOMAINS, domainOf, type House, houseFrom } from './house';
import { tokenFrom } from './link';
import { signIn } from './sign-in';
import { applyEvent, type States } from './states';

const MIN_RETRY_MS = 1000;
const MAX_RETRY_MS = 30000;
/** A burst of changes is drawn once. */
const REDRAW_MS = 200;

/** Off: not linked, or the user turned it off. Rejected: it has to be linked again. */
export type HomeStatus = 'off' | 'connecting' | 'connected' | 'offline' | 'rejected';

export interface HomeState {
  status: HomeStatus;
  /** Null when there is nothing to show. The last one known while not connected. */
  house: House | null;
  isLinked: boolean;
}

export interface HomeAssistantService {
  store: Store<HomeState>;
  start(): void;
  /** Starts a link without a phone. */
  signIn: typeof signIn;
  /** Finishes a link, wherever it began. */
  link(result: LinkResult): Promise<void>;
  /** Forgets everything about this Home Assistant. */
  forget(): void;
  /** Turns a light or a climate on or off. */
  toggle(entityId: string): void;
  /** Locks or unlocks. Apart, because it asks for a longer press. */
  toggleLock(entityId: string): void;
  runScene(sceneId: string): void;
}

// Apart from the settings, which the user may export, and never in a log.
const TOKEN_KEY = 'ha-token';
const HOUSE_KEY = 'house';

export function createHomeAssistant(
  settings: SettingsService,
  connect: Connect = connectForReal,
  exchange: typeof tokenFrom = tokenFrom,
): HomeAssistantService {
  let token = readJson<string | null>(TOKEN_KEY, null);
  let client: Client | null = null;
  let states: States = {};
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let redrawTimer: ReturnType<typeof setTimeout> | null = null;
  /** Bumped to let go of whatever connection is going on. */
  let attempt = 0;
  /** What the current connection was made with. */
  let connectedWith = '';

  const isLinked = () => !!token && !!settings.get().homeAssistant.url;
  const isWanted = () => isLinked() && settings.get().homeAssistant.enabled;

  const store = createStore<HomeState>({
    status: isWanted() ? 'connecting' : 'off',
    house: isWanted() ? readJson<House | null>(HOUSE_KEY, null) : null,
    isLinked: isLinked(),
  });

  function update(change: Partial<HomeState>): void {
    const next = { ...store.get(), ...change, isLinked: isLinked() };
    if (JSON.stringify(next) !== JSON.stringify(store.get())) store.set(next);
  }

  function drawSoon(): void {
    if (redrawTimer !== null) return;
    const current = attempt;
    redrawTimer = setTimeout(() => {
      redrawTimer = null;
      if (current !== attempt) return;
      const house = houseFrom(states);
      if (JSON.stringify(house) === JSON.stringify(store.get().house)) return;
      update({ house });
      writeJson(HOUSE_KEY, house);
    }, REDRAW_MS);
  }

  function disconnect(): void {
    attempt++;
    if (retryTimer !== null) clearTimeout(retryTimer);
    if (redrawTimer !== null) clearTimeout(redrawTimer);
    retryTimer = redrawTimer = null;
    if (client) client.close();
    client = null;
    states = {};
  }

  async function open(retryMs: number): Promise<void> {
    const current = ++attempt;
    const isCurrent = () => current === attempt;
    const { url } = settings.get().homeAssistant;
    try {
      const opened = await connect(url, token!, DOMAINS, {
        onEntities(event) {
          if (!isCurrent()) return;
          states = applyEvent(states, event);
          drawSoon();
        },
        onUp: () => isCurrent() && update({ status: 'connected' }),
        onDown: () => isCurrent() && update({ status: 'offline' }),
        onRejected: () => isCurrent() && update({ status: 'rejected' }),
      });
      if (!isCurrent()) return opened.close();
      client = opened;
      update({ status: 'connected' });
    } catch (error) {
      if (!isCurrent()) return;
      console.warn('Home Assistant is not available', error);
      if (error instanceof RejectedError) return update({ status: 'rejected' });
      update({ status: 'offline' });
      retryTimer = setTimeout(() => open(Math.min(retryMs * 2, MAX_RETRY_MS)), retryMs);
    }
  }

  /** Connects, or stops, if what the user wants changed. */
  function sync(): void {
    const { url } = settings.get().homeAssistant;
    const wanted = isWanted() ? `${url} ${token}` : '';
    // Forgetting it while it is off leaves nothing to disconnect, but it is no longer linked.
    if (wanted === connectedWith) return update({});
    connectedWith = wanted;
    disconnect();
    if (!wanted) return update({ status: 'off', house: null });
    update({ status: 'connecting', house: readJson<House | null>(HOUSE_KEY, null) });
    open(MIN_RETRY_MS);
  }

  function call(service: string, entityId: string): void {
    if (!client) return;
    client
      .call(service, entityId)
      .catch((error) => console.error(`Home Assistant could not run ${service}`, error));
  }

  return {
    store,
    signIn,
    start() {
      settings.subscribe(sync);
      sync();
    },
    async link(result) {
      token = await exchange(result);
      writeJson(TOKEN_KEY, token);
      writeJson(HOUSE_KEY, null);
      settings.update('homeAssistant', { url: result.url, enabled: true });
      sync();
    },
    forget() {
      token = null;
      writeJson(TOKEN_KEY, null);
      writeJson(HOUSE_KEY, null);
      settings.update('homeAssistant', { url: '' });
      sync();
    },
    toggle: (id) => call(`${domainOf(id)}.toggle`, id),
    toggleLock(id) {
      const lock = states[id];
      if (lock) call(lock.state === 'locked' ? 'lock.unlock' : 'lock.lock', id);
    },
    runScene: (id) => call('scene.turn_on', id),
  };
}
