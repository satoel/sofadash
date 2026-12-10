import type { LinkResult } from '../../platform';
import type { SettingsService } from '../settings';
import { readJson, writeJson } from '../storage';
import { createStore, type Store } from '../store';
import type { CatalogEntry } from './catalog';
import { type Client, type Connect, connect as connectForReal, RejectedError } from './client';
import { type House, houseFrom, idsToWatch } from './house';
import { tokenFrom } from './link';
import { applyNotices, type Notice } from './notices';
import { signIn } from './sign-in';
import { applyEvent, type States } from './states';
import { callsFor, type Tile, tileOf, type TileView } from './tiles';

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
  /** Newest first. */
  notices: Notice[];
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
  /** Turns a tile on or off, or runs it. False if there is nothing like that to do. */
  press(tile: TileView): boolean;
  call(service: string, entities: string[], data?: object): void;
  runScene(sceneId: string): void;
  /** Everything that can be put on the home. */
  catalog(): Promise<CatalogEntry[]>;
  /** Changes what is on the home. Until then, it is chosen automatically. */
  editTiles(change: (tiles: Tile[]) => Tile[]): void;
}

// Apart from the settings, which the user may export, and never in a log.
const TOKEN_KEY = 'ha-token';
/** Up to 0.4.2 it was 'house', and something else. */
const HOUSE_KEY = 'house-tiles';

/** The address of a camera carries a key that soon expires: there is no point in keeping it. */
function withoutKeys(house: House): House {
  const tiles = house.tiles.map((tile) => ({
    ...tile,
    entities: tile.entities.map((entity) => ({ ...entity, picture: '' })),
  }));
  return { ...house, tiles };
}

interface Options {
  connect?: Connect;
  exchange?: typeof tokenFrom;
  /** Always linked: for a made-up house. */
  isSample?: boolean;
}

export function createHomeAssistant(
  settings: SettingsService,
  { connect = connectForReal, exchange = tokenFrom, isSample = false }: Options = {},
): HomeAssistantService {
  let token = readJson<string | null>(TOKEN_KEY, null);
  let client: Client | null = null;
  let states: States = {};
  /** What is being watched, to notice when it has to change. */
  let watched = '';
  let retryTimer: ReturnType<typeof setTimeout> | null = null;
  let redrawTimer: ReturnType<typeof setTimeout> | null = null;
  /** Bumped to let go of whatever connection is going on. */
  let attempt = 0;
  /** What the current connection was made with. */
  let connectedWith = '';

  const isLinked = () => isSample || (!!token && !!settings.get().homeAssistant.url);
  const isWanted = () => isLinked() && settings.get().homeAssistant.enabled;

  const store = createStore<HomeState>({
    status: isWanted() ? 'connecting' : 'off',
    house: isWanted() ? readJson<House | null>(HOUSE_KEY, null) : null,
    isLinked: isLinked(),
    notices: [],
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
      const house = houseFrom(states, settings.get().homeAssistant);
      if (JSON.stringify(house) === JSON.stringify(store.get().house)) return;
      update({ house });
      writeJson(HOUSE_KEY, withoutKeys(house));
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
    watched = '';
  }

  async function open(retryMs: number): Promise<void> {
    const current = ++attempt;
    const isCurrent = () => current === attempt;
    const { url } = settings.get().homeAssistant;
    try {
      const opened = await connect(url, token || '', {
        onEntities(event) {
          if (!isCurrent()) return;
          states = applyEvent(states, event);
          drawSoon();
        },
        onNotices: (event) =>
          isCurrent() && update({ notices: applyNotices(store.get().notices, event) }),
        onUp: () => isCurrent() && update({ status: 'connected' }),
        onDown: () => isCurrent() && update({ status: 'offline' }),
        onRejected: () => isCurrent() && update({ status: 'rejected' }),
      });
      if (!isCurrent()) return opened.close();
      client = opened;
      states = opened.states;
      watch();
      update({ status: 'connected' });
    } catch (error) {
      if (!isCurrent()) return;
      console.warn('Home Assistant is not available', error);
      if (error instanceof RejectedError) return update({ status: 'rejected' });
      update({ status: 'offline' });
      retryTimer = setTimeout(() => open(Math.min(retryMs * 2, MAX_RETRY_MS)), retryMs);
    }
  }

  /** Asks for what is on the home, and nothing else. */
  function watch(): void {
    if (!client) return;
    const ids = idsToWatch(client.states, settings.get().homeAssistant);
    drawSoon();
    if (ids.join() === watched) return;
    watched = ids.join();
    client.watch(ids).catch((error) => console.error('Could not watch the house', error));
  }

  /** Connects, or stops, if what the user wants changed. */
  function sync(): void {
    const { url } = settings.get().homeAssistant;
    const wanted = isWanted() ? `${url} ${token}` : '';
    // Forgetting it while it is off leaves nothing to disconnect, but it is no longer linked.
    if (wanted === connectedWith) {
      update({});
      return watch();
    }
    connectedWith = wanted;
    disconnect();
    if (!wanted) return update({ status: 'off', house: null, notices: [] });
    update({ status: 'connecting', notices: [], house: readJson<House | null>(HOUSE_KEY, null) });
    open(MIN_RETRY_MS);
  }

  function call(service: string, entities: string[], data?: object): void {
    if (!client) return;
    client
      .call(service, entities, data)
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
      settings.update('homeAssistant', { url: '', tiles: null, scenes: null });
      sync();
    },
    press(tile) {
      const calls = callsFor(tile);
      calls.forEach(({ service, entities }) => call(service, entities));
      return calls.length > 0;
    },
    call,
    runScene: (id) => call('scene.turn_on', [id]),
    catalog: () =>
      client ? client.catalog() : Promise.reject(new Error('Home Assistant is not connected')),
    editTiles(change) {
      const { tiles } = settings.get().homeAssistant;
      const { house } = store.get();
      const current = tiles || (house ? house.tiles.map(tileOf) : []);
      settings.update('homeAssistant', { tiles: change(current) });
    },
  };
}
