import { APP_NAME } from '../../brand';
import type { LinkResult } from '../../platform';
import { checkToken, createLastingToken } from './client';

const post = (url: string, fields: Record<string, string>) =>
  fetch(url, { method: 'POST', body: new URLSearchParams(fields) });

/** Turns what the phone sent into a token that lasts, making sure that it works. */
export async function tokenFrom(result: LinkResult): Promise<string> {
  const { url } = result;
  if ('token' in result) {
    await checkToken(url, result.token);
    return result.token;
  }
  const response = await post(`${url}/auth/token`, {
    grant_type: 'authorization_code',
    code: result.code,
    client_id: result.clientId,
  });
  if (!response.ok) throw new Error(`Home Assistant answered ${response.status}`);
  const session: { access_token: string; refresh_token: string } = await response.json();

  // Home Assistant does not take the same name twice.
  const name = `${APP_NAME} ${new Date().toISOString().slice(0, 19)}`;
  const token = await createLastingToken(url, session.access_token, name);
  // The sign-in did its job. If this fails, it just stays in the user's list of sessions.
  post(`${url}/auth/revoke`, { token: session.refresh_token }).catch(() => {});
  return token;
}
