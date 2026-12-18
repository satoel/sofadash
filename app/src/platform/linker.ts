import type { LinkPoll, LookoutAnswer, PlatformAdapter, SunshineApp } from './types';

// The service of service/index.js, on this same TV.
const SERVICE_URL = 'http://127.0.0.1:8099/app/';
const START_TRIES = 20;
const RETRY_MS = 500;
const TIMEOUT_MS = 8000;
/** Sunshine sends every picture, one after the other. */
const SUNSHINE_TIMEOUT_MS = 60000;

async function ask<T>(path: string, body: object, timeoutMs = TIMEOUT_MS): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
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

/** Launches the service, which may be closed, and asks it the first thing. */
async function launchAndAsk<T>(
  launchService: () => Promise<void>,
  path: string,
  body: object,
  timeoutMs?: number,
  /** Stops at the first answer that is an error, which another try would not change. */
  isFinal = false,
): Promise<T> {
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
      return await ask<T>(path, body, timeoutMs);
    } catch (error) {
      const answered = isFinal && /^service answered/.test(describe(error));
      if (answered || tries === (launchProblem ? 3 : START_TRIES)) {
        // eslint-disable-next-line preserve-caught-error -- the message already tells it
        throw new Error(`${launchProblem}${describe(error)}`);
      }
      await wait(RETRY_MS);
    }
  }
}

export function createSunshine(launchService: () => Promise<void>): PlatformAdapter['sunshine'] {
  return {
    async listApps(host, username, password) {
      const answer = await launchAndAsk<{ apps: SunshineApp[] }>(
        launchService,
        'sunshine',
        { host, username, password },
        SUNSHINE_TIMEOUT_MS,
        true,
      );
      return answer.apps;
    },
  };
}

export function createLookout(launchService: () => Promise<void>): PlatformAdapter['lookout'] {
  return {
    async watch(request) {
      await launchAndAsk(launchService, 'watch', request, TIMEOUT_MS, true);
    },
    // Not launched for this: if it is not running, it saw nothing.
    take: () => ask<LookoutAnswer>('alert', {}),
  };
}

export function createLinker(launchService: () => Promise<void>): PlatformAdapter['linker'] {
  return {
    async start(pin, secret, language, purpose = 'home-assistant') {
      const answer = await launchAndAsk<{ origin: string }>(launchService, 'start', {
        pin,
        secret,
        language,
        purpose,
      });
      return answer.origin;
    },
    poll: <Result>(secret: string) => ask<LinkPoll<Result>>('poll', { secret }),
    async stop(secret) {
      await ask('stop', { secret });
    },
  };
}
