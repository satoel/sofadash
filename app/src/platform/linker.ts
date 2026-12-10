import type { LinkPoll, PlatformAdapter } from './types';

// The service of service/index.js, on this same TV.
const SERVICE_URL = 'http://127.0.0.1:8099/app/';
const START_TRIES = 20;
const RETRY_MS = 500;
const TIMEOUT_MS = 8000;

async function ask<T>(path: string, body: object): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  // As plain text, so that it is a simple request: no preflight.
  const response = await fetch(SERVICE_URL + path, {
    method: 'POST',
    body: JSON.stringify(body),
    signal: controller.signal,
  }).finally(() => clearTimeout(timer));
  if (!response.ok) {
    throw new Error(`service answered ${response.status} ${await response.text()}`);
  }
  return response.json();
}

/** The TV's errors are not instances of Error. */
export function describe(error: unknown): string {
  const { name, message } = (error || {}) as { name?: string; message?: string };
  return [name, message].filter(Boolean).join(': ') || String(error);
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function createLinker(launchService: () => Promise<void>): PlatformAdapter['linker'] {
  return {
    async start(pin, secret, language) {
      let launchProblem = '';
      try {
        await launchService();
      } catch (error) {
        // It may be running already: worth asking before giving up.
        launchProblem = `launch failed (${describe(error)}), `;
      }
      // Launched does not mean that it is listening yet.
      for (let tries = 1; ; tries++) {
        try {
          return (await ask<{ origin: string }>('start', { pin, secret, language })).origin;
        } catch (error) {
          if (tries === (launchProblem ? 3 : START_TRIES)) {
            // eslint-disable-next-line preserve-caught-error -- the message already tells it
            throw new Error(`${launchProblem}${describe(error)}`);
          }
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
