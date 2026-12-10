import type { TizenBrewModule } from './types';

// From the source of TizenBrew 2.0.5. Not verified on the TV yet: see docs/tv-checklist.md.
const SERVICE_URL = 'ws://127.0.0.1:8081';
const GET_MODULES = 4;
const RETRY_MS = 500;
const TIMEOUT_MS = 6000;

interface ReportedModule {
  /** Like "npm/@foxreis/tizentube". */
  fullName: string;
  appName?: string;
}

const UNKNOWN_NAME = 'Unknown Module';

function toModule({ fullName, appName }: ReportedModule): TizenBrewModule {
  const slash = fullName.indexOf('/');
  const name = fullName.slice(slash + 1);
  return {
    type: fullName.slice(0, slash),
    name,
    title: appName && appName !== UNKNOWN_NAME ? appName : name,
  };
}

/**
 * Asks TizenBrew's service, which only runs after TizenBrew has been opened, for its modules.
 * The service talks to its latest client only, so this must never run while TizenBrew opens:
 * call it only when the user asks.
 */
export function listTizenBrewModules(): Promise<TizenBrewModule[]> {
  return new Promise((resolve, reject) => {
    const socket = new WebSocket(SERVICE_URL);
    const ask = () => socket.send(JSON.stringify({ type: GET_MODULES }));
    let retry: ReturnType<typeof setTimeout> | undefined;

    function finish(settle: () => void): void {
      clearTimeout(timeout);
      if (retry !== undefined) clearTimeout(retry);
      socket.onopen = socket.onmessage = socket.onerror = socket.onclose = null;
      socket.close();
      settle();
    }
    const fail = (reason: string) => finish(() => reject(new Error(reason)));
    const timeout = setTimeout(() => fail('TizenBrew took too long to answer'), TIMEOUT_MS);

    socket.onopen = ask;
    socket.onerror = () => fail('TizenBrew is not running');
    socket.onclose = () => fail('TizenBrew hung up');
    socket.onmessage = ({ data }) => {
      let message: { type?: number; payload?: ReportedModule[] | null };
      try {
        message = JSON.parse(data);
      } catch {
        return;
      }
      if (message.type !== GET_MODULES) return;
      const { payload } = message;
      if (Array.isArray(payload)) finish(() => resolve(payload.map(toModule)));
      // It is still loading them.
      else retry = setTimeout(ask, RETRY_MS);
    };
  });
}
