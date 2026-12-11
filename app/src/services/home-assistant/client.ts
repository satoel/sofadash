import {
  callService,
  type Connection,
  createConnection,
  createLongLivedTokenAuth,
  ERR_INVALID_AUTH,
  getStates,
} from 'home-assistant-js-websocket';
import { catalogFrom, type CatalogEntry, EMPTY_REGISTRY, type Registry } from './catalog';
import { isAlarm, isDoorbell, isSupported } from './entities';
import { EVENT_TYPE } from '../notifications/event';
import type { NoticesEvent } from './notices';
import type { EntitiesEvent, States } from './states';

export interface ClientEvents {
  /** Once for every entity being watched, and then every time something changes. */
  onEntities(event: EntitiesEvent): void;
  /** What is behind the bell. */
  onNotices(event: NoticesEvent): void;
  /** What an automation wants to show. */
  onNotify(data: unknown): void;
  onUp(): void;
  onDown(): void;
  /** The token stopped working: there is no point in going on. */
  onRejected(): void;
}

export interface Client {
  /** Everything there was in the house that can be shown, as it was when connecting. */
  states: States;
  /** Hears about these entities, and about no other. */
  watch(ids: string[]): Promise<void>;
  /** What the user can choose from. */
  catalog(isListed?: (id: string) => boolean): Promise<CatalogEntry[]>;
  call(service: string, entities: string[], data?: object): Promise<void>;
  close(): void;
}

/** Rejects with RejectedError if Home Assistant does not take the token. */
export type Connect = (url: string, token: string, events: ClientEvents) => Promise<Client>;

export class RejectedError extends Error {
  readonly isRejected = true;
}

// The library throws numbers, and they say nothing about the token.
async function open(url: string, token: string): Promise<Connection> {
  try {
    return await createConnection({ auth: createLongLivedTokenAuth(url, token), setupRetry: 0 });
  } catch (error) {
    if (error === ERR_INVALID_AUTH) throw new RejectedError('Home Assistant rejected the token');
    // eslint-disable-next-line preserve-caught-error -- it is a number, already in the message
    throw new Error(`Could not connect to Home Assistant (${error})`);
  }
}

async function readStates(connection: Connection): Promise<States> {
  const states: Record<string, States[string]> = {};
  for (const { entity_id, state, attributes } of await getStates(connection)) {
    if (isSupported(entity_id) || isDoorbell(entity_id) || isAlarm(entity_id)) {
      states[entity_id] = { state, attributes };
    }
  }
  return states;
}

/** Only makes the list nicer, so whatever cannot be read is left out. */
async function readRegistry(connection: Connection): Promise<Registry> {
  const ask = <T>(type: string, otherwise: T) =>
    connection.sendMessagePromise<T>({ type }).catch((error) => {
      console.warn(`Home Assistant did not answer ${type}`, error);
      return otherwise;
    });
  const [areas, devices, display] = await Promise.all([
    ask('config/area_registry/list', EMPTY_REGISTRY.areas),
    ask('config/device_registry/list', EMPTY_REGISTRY.devices),
    ask('config/entity_registry/list_for_display', { entities: EMPTY_REGISTRY.entities }),
  ]);
  return { areas, devices, entities: display.entities };
}

export const connect: Connect = async (url, token, events) => {
  const connection = await open(url, token);
  let states: States;
  try {
    states = await readStates(connection);
  } catch (error) {
    connection.close();
    throw error;
  }
  connection.addEventListener('ready', events.onUp);
  connection.addEventListener('disconnected', events.onDown);
  connection.addEventListener('reconnect-error', events.onRejected);

  connection
    .subscribeMessage<NoticesEvent>(events.onNotices, { type: 'persistent_notification/subscribe' })
    .catch((error) => console.warn('Home Assistant does not tell about its notices', error));

  connection
    .subscribeEvents<{ data: unknown }>(({ data }) => events.onNotify(data), EVENT_TYPE)
    // Home Assistant only tells the administrators about it.
    .catch((error) => console.warn(`Home Assistant does not tell about ${EVENT_TYPE}`, error));

  let stopWatching: (() => Promise<void>) | null = null;
  return {
    states,
    async watch(ids) {
      const stopOld = stopWatching;
      stopWatching = null;
      if (stopOld) await stopOld();
      // Without any, it would be about all of them.
      if (!ids.length) return;
      stopWatching = await connection.subscribeMessage<EntitiesEvent>(events.onEntities, {
        type: 'subscribe_entities',
        entity_ids: ids,
      });
    },
    async catalog(isListed = isSupported) {
      const [now, registry] = await Promise.all([readStates(connection), readRegistry(connection)]);
      return catalogFrom(now, registry, isListed);
    },
    async call(service, entities, data) {
      const [domain, name] = service.split('.') as [string, string];
      await callService(connection, domain, name, data, { entity_id: entities });
    },
    close: () => connection.close(),
  };
};

/** Trades the key of a fresh sign-in, good for half an hour, for one that lasts. */
export async function createLastingToken(
  url: string,
  shortToken: string,
  clientName: string,
): Promise<string> {
  const connection = await open(url, shortToken);
  try {
    return await connection.sendMessagePromise<string>({
      type: 'auth/long_lived_access_token',
      client_name: clientName,
      lifespan: 3650,
    });
  } finally {
    connection.close();
  }
}

export async function checkToken(url: string, token: string): Promise<void> {
  (await open(url, token)).close();
}
