import type { LinkPoll, PlatformAdapter } from './types';

// The service of service/index.js, on this same TV.
const SERVICE_URL = 'http://127.0.0.1:8099/app/';
const START_TRIES = 20;
const RETRY_MS = 500;

async function ask<T>(path: string, body: object): Promise<T> {
  // As plain text, so that it is a simple request: no preflight.
  const response = await fetch(SERVICE_URL + path, { method: 'POST', body: JSON.stringify(body) });
  if (!response.ok) throw new Error(`The link service answered ${response.status}`);
  return response.json();
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function createLinker(launchService: () => Promise<void>): PlatformAdapter['linker'] {
  return {
    async start(pin, secret) {
      await launchService();
      // Launched does not mean that it is listening yet.
      for (let tries = 1; ; tries++) {
        try {
          return (await ask<{ origin: string }>('start', { pin, secret })).origin;
        } catch (error) {
          if (tries === START_TRIES) throw error;
          await wait(RETRY_MS);
        }
      }
    },
    poll: (secret) => ask<LinkPoll>('poll', { secret }),
    async stop(secret) {
      await ask('stop', { secret });
    },
  };
}
