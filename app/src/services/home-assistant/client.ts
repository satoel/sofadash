import {
  callService,
  type Connection,
  createConnection,
  createLongLivedTokenAuth,
  ERR_INVALID_AUTH,
  getStates,
} from 'home-assistant-js-websocket';
import { domainOf } from './house';
import type { EntitiesEvent } from './states';

export interface ClientEvents {
  /** Once for every entity, and then every time something changes. */
  onEntities(event: EntitiesEvent): void;
  onUp(): void;
  onDown(): void;
  /** The token stopped working: there is no point in going on. */
  onRejected(): void;
}

export interface Client {
  call(service: string, entityId: string): Promise<void>;
  close(): void;
}

/** Rejects with RejectedError if Home Assistant does not take the token. */
export type Connect = (
  url: string,
  token: string,
  domains: ReadonlyArray<string>,
  events: ClientEvents,
) => Promise<Client>;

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

export const connect: Connect = async (url, token, domains, events) => {
  const connection = await open(url, token);
  try {
    // Only what can be shown, so that the TV does not hear about every sensor of the house.
    const ids = (await getStates(connection))
      .map(({ entity_id }) => entity_id)
      .filter((id) => domains.indexOf(domainOf(id)) >= 0);
    if (ids.length) {
      await connection.subscribeMessage<EntitiesEvent>(events.onEntities, {
        type: 'subscribe_entities',
        entity_ids: ids,
      });
    }
  } catch (error) {
    connection.close();
    throw error;
  }
  connection.addEventListener('ready', events.onUp);
  connection.addEventListener('disconnected', events.onDown);
  connection.addEventListener('reconnect-error', events.onRejected);
  return {
    async call(service, entityId) {
      const [domain, name] = service.split('.') as [string, string];
      await callService(connection, domain, name, undefined, { entity_id: entityId });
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
