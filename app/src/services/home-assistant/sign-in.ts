import type { LinkResult } from '../../platform';

const TIMEOUT_MS = 10000;

/** Where a sign-in got to. */
export type SignIn =
  | { status: 'done'; result: LinkResult }
  | { status: 'wrong' }
  /** Home Assistant wants a second step: the code of an authenticator app, say. */
  | { status: 'code'; submit(code: string): Promise<SignIn> };

interface Step {
  type: 'form' | 'create_entry' | 'abort';
  flow_id: string;
  step_id?: string;
  errors?: Record<string, string> | null;
  /** The key to trade for a token, once it is over. */
  result?: string;
  reason?: string;
}

async function send(url: string, body: object): Promise<Step> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    // As plain text, so that it is a simple request: no preflight. Home Assistant does not mind.
    const response = await fetch(url, {
      method: 'POST',
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Home Assistant answered ${response.status}`);
    return await response.json();
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Signs in the way Home Assistant's own page does. The password goes there and nowhere else,
 * and is not kept. Rejects if there is no Home Assistant at that address.
 */
export async function signIn(url: string, username: string, password: string): Promise<SignIn> {
  // Only sites with an address of their own can ask to sign in. The TV has none: it uses theirs.
  const clientId = `${url}/`;
  const flows = `${url}/auth/login_flow`;

  async function advance(flowId: string, fields: Record<string, string>): Promise<SignIn> {
    const step = await send(`${flows}/${flowId}`, { client_id: clientId, ...fields });
    if (step.type === 'create_entry' && step.result) {
      return { status: 'done', result: { url, code: step.result, clientId } };
    }
    if (step.type === 'abort') throw new Error(`Home Assistant gave up (${step.reason})`);
    if (step.errors && Object.keys(step.errors).length) return { status: 'wrong' };
    if (step.step_id === 'mfa') {
      return { status: 'code', submit: (code) => advance(step.flow_id, { code }) };
    }
    throw new Error(`Home Assistant asked for something unknown (${step.step_id})`);
  }

  const first = await send(flows, {
    client_id: clientId,
    handler: ['homeassistant', null],
    redirect_uri: clientId,
  });
  return advance(first.flow_id, { username, password });
}
