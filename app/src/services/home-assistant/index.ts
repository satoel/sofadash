import type { LinkResult } from '../../platform';
import type { NewNotification } from '../notifications';
import { notificationFrom } from '../notifications/event';
import type { SettingsService } from '../settings';
import { readJson, writeJson } from '../storage';
import { createStore, type Store } from '../store';
import type { CatalogEntry } from './catalog';
import { type Client, type Connect, connect as connectForReal, RejectedError } from './client';
import { type House, houseFrom, idsToWatch } from './house';
import { tokenFrom } from './link';
import { applyNotices, type Notice, type NoticesEvent } from './notices';
import { signIn } from './sign-in';
import { alarmChange, alarmNotification } from './alarm';
import { didRing, doorbellNotification } from './doorbell';
import { domainOf, type Entity, entityFrom } from './entities';
import { idsByRoom, type Room, roomsFrom } from './rooms';
import { applyEvent, type EntitiesEvent, type States } from './states';
import { callsFor, type Tile, tileOf, type TileView } from './tiles';

const MIN_RETRY_MS = 1000;
const MAX_RETRY_MS = 30000;
/** A burst of changes is drawn once. */
const REDRAW_MS = 200;
const MAX_EXTRA_CAMERAS = 3;

/** Off: not linked, or the user turned it off. Rejected: it has to be linked again. */
export type HomeStatus = 'off' | 'connecting' | 'connected' | 'offline' | 'rejected';

export interface HomeState {
  status: HomeStatus;
  /** Null when there is nothing to show. The last one known while not connected. */
  house: House | null;
  isLinked: boolean;
  /** Newest first. */
  notices: Notice[];
  /** The ones being watched that may not be on the home. */
  cameras: Entity[];
  /** Only while somebody is looking at them. Null until they are known. */
  rooms: Room[] | null;
}

/** Something to show right now, or to take away. */
export type HomeMoment =
  | { type: 'event' | 'bell' | 'doorbell' | 'alarm'; notification: NewNotification }
  | { type: 'over'; tag: string };

export interface HomeAssistantService {
  store: Store<HomeState>;
  start(): void;
  /** Starts a link without a phone. */
  signIn: typeof signIn;
  /** Finishes a link, wherever it began. */
  link(result: LinkResult): Promise<void>;
  /** Forgets everything about this Home Assistant. */
  forget(): void;
  /** For the service on this TV, to watch the house while the page cannot. Null if it is off. */
  credentials(): { url: string; token: string } | null;
  /** Turns a tile on or off, or runs it. False if there is nothing like that to do. */
  press(tile: TileView): boolean;
  call(service: string, entities: string[], data?: object): void;
  runScene(sceneId: string): void;
  /** Everything that can be put on the home. */
  catalog(isListed?: (id: string) => boolean): Promise<CatalogEntry[]>;
  /** Hears about what is worth showing at once. */
  onMoment(listener: (moment: HomeMoment) => void): void;
  /** Starts hearing about a camera that may not be on the home. */
  watchCamera(id: string): void;
  /** Starts hearing about every room. Rejects if they could not be read. */
  openRooms(): Promise<void>;
  closeRooms(): void;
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
  let tell: (moment: HomeMoment) => void = () => {};
  let extraCameras: string[] = [];
  let areRoomsOpen = false;
  /** What there is in the house, kept so that the rooms open at once the next time. */
  let known: CatalogEntry[] | null = null;
  /** What the current connection was made with. */
  let connectedWith = '';

  const isLinked = () => isSample || (!!token && !!settings.get().homeAssistant.url);
  const isWanted = () => isLinked() && settings.get().homeAssistant.enabled;

  const store = createStore<HomeState>({
    status: isWanted() ? 'connecting' : 'off',
    house: isWanted() ? readJson<House | null>(HOUSE_KEY, null) : null,
    isLinked: isLinked(),
    notices: [],
    cameras: [],
    rooms: null,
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
      const { house: old } = store.get();
      update({
        house,
        cameras: camerasToWatch()
          .filter((id) => states[id])
          .map((id) => entityFrom(id, states[id])),
        rooms: areRoomsOpen && known ? roomsFrom(shownRooms(known), states) : null,
      });
      if (JSON.stringify(house) === JSON.stringify(old)) return;
      writeJson(HOUSE_KEY, withoutKeys(house));
    }, REDRAW_MS);
  }

  const shownRooms = (catalog: CatalogEntry[]) =>
    idsByRoom(catalog, settings.get().homeAssistant.rooms);

  function roomsToWatch(): string[] {
    if (!areRoomsOpen || !known) return [];
    return shownRooms(known).reduce((all, { ids }) => all.concat(ids), [] as string[]);
  }

  async function openRooms(): Promise<void> {
    areRoomsOpen = true;
    if (!client) throw new Error('Home Assistant is not connected');
    watch();
    const asked = client;
    const catalog = await asked.catalog();
    if (asked !== client) return;
    known = catalog;
    watch();
  }

  function closeRooms(): void {
    if (!areRoomsOpen) return;
    areRoomsOpen = false;
    update({ rooms: null });
    watch();
  }

  function camerasToWatch(): string[] {
    const { doorbellCamera } = settings.get().notifications;
    return extraCameras.concat(doorbellCamera ? doorbellCamera.id : []);
  }

  function watchCamera(id: string): void {
    if (domainOf(id) !== 'camera' || extraCameras.indexOf(id) >= 0) return;
    extraCameras = extraCameras.concat(id).slice(-MAX_EXTRA_CAMERAS);
    watch();
  }

  function listenBell(event: NoticesEvent): void {
    const notices = applyNotices(store.get().notices, event);
    update({ notices });
    if (event.type === 'current') return;
    for (const id of Object.keys(event.notifications)) {
      const tag = `bell:${id}`;
      const notice = notices.filter((one) => one.id === id)[0];
      if (event.type === 'removed') tell({ type: 'over', tag });
      else if (notice) {
        const { title, text, camera = '', duration } = notice;
        if (camera) watchCamera(camera);
        const notification: NewNotification = { tag, title, text, cameraId: camera };
        if (duration !== undefined) notification.seconds = duration || null;
        tell({ type: 'bell', notification });
      }
    }
  }

  function listenAutomation(data: unknown): void {
    const notification = notificationFrom(data, settings.get().homeAssistant.url);
    if (!notification) return console.warn('An automation sent nothing to show');
    if (notification.cameraId) watchCamera(notification.cameraId);
    tell({ type: 'event', notification });
  }

  function listenDoorbell(before: States, event: EntitiesEvent): void {
    const { doorbell } = settings.get().notifications;
    // What was already ringing when it connected is not news.
    if (!doorbell || !event.c || !event.c[doorbell.id]) return;
    if (!didRing(doorbell.id, before[doorbell.id], states[doorbell.id])) return;
    tell({ type: 'doorbell', notification: doorbellNotification(settings.get().notifications) });
  }

  function listenAlarm(before: States): void {
    const { alarm } = settings.get().notifications;
    if (!alarm) return;
    const change = alarmChange(before[alarm.id], states[alarm.id]);
    if (change === 'stopped') tell({ type: 'over', tag: 'alarm' });
    if (change !== 'started') return;
    tell({ type: 'alarm', notification: alarmNotification(settings.get().notifications) });
  }

  function disconnect(): void {
    attempt++;
    known = null;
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
          const before = states;
          states = applyEvent(states, event);
          listenDoorbell(before, event);
          listenAlarm(before);
          drawSoon();
        },
        onNotices: (event) => isCurrent() && listenBell(event),
        onNotify: (data) => isCurrent() && listenAutomation(data),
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
    const { doorbell, alarm } = settings.get().notifications;
    const ids = idsToWatch(client.states, settings.get().homeAssistant)
      .concat(camerasToWatch(), roomsToWatch(), doorbell ? doorbell.id : [], alarm ? alarm.id : [])
      .filter((id, i, all) => all.indexOf(id) === i);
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
    if (!wanted)
      return update({ status: 'off', house: null, notices: [], cameras: [], rooms: null });
    update({
      status: 'connecting',
      notices: [],
      cameras: [],
      rooms: null,
      house: readJson<House | null>(HOUSE_KEY, null),
    });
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
      settings.update('homeAssistant', { url: '', tiles: null, scenes: null, rooms: null });
      settings.update('notifications', { doorbell: null, doorbellCamera: null, alarm: null });
      sync();
    },
    press(tile) {
      const calls = callsFor(tile);
      calls.forEach(({ service, entities }) => call(service, entities));
      return calls.length > 0;
    },
    call,
    runScene: (id) => call('scene.turn_on', [id]),
    onMoment(listener) {
      tell = listener;
    },
    credentials: () =>
      isWanted() && !isSample && token ? { url: settings.get().homeAssistant.url, token } : null,
    watchCamera,
    openRooms,
    closeRooms,
    catalog: (isListed) =>
      client
        ? client.catalog(isListed)
        : Promise.reject(new Error('Home Assistant is not connected')),
    editTiles(change) {
      const { tiles } = settings.get().homeAssistant;
      const { house } = store.get();
      const current = tiles || (house ? house.tiles.map(tileOf) : []);
      settings.update('homeAssistant', { tiles: change(current) });
    },
  };
}
