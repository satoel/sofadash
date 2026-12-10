import { afterEach, expect, test, vi } from 'vitest';
import { houseAddress } from './address';
import { signIn } from './sign-in';

const URL = 'http://ha.test:8123';

function answers(...steps: object[]) {
  type Fetch = (url: string, options: { body: string }) => Promise<object>;
  const fetch = vi.fn<Fetch>(async () => ({ ok: true, json: async () => steps.shift() }));
  vi.stubGlobal('fetch', fetch);
  return fetch;
}

const form = { type: 'form', flow_id: 'f1', step_id: 'init', errors: {} };

afterEach(() => vi.unstubAllGlobals());

test.each([
  ['192.168.0.10', 'http://192.168.0.10:8123'],
  ['192.168.0.10:8124/lovelace', 'http://192.168.0.10:8124'],
  ['https://casa.example/', 'https://casa.example'],
  ['HomeAssistant.local', 'http://homeassistant.local:8123'],
  ['', null],
  ['una casa', null],
  ['http://', null],
])('reads the address %s', (text, url) => expect(houseAddress(text)).toBe(url));

test('signs in with a username and a password', async () => {
  const fetch = answers(form, { type: 'create_entry', flow_id: 'f1', result: 'key' });
  expect(await signIn(URL, 'ana', 'secret')).toEqual({
    status: 'done',
    result: { url: URL, code: 'key', clientId: `${URL}/` },
  });
  expect(fetch.mock.calls.map(([url]) => url)).toEqual([
    `${URL}/auth/login_flow`,
    `${URL}/auth/login_flow/f1`,
  ]);
  expect(JSON.parse(fetch.mock.calls[1]![1].body)).toEqual({
    client_id: `${URL}/`,
    username: 'ana',
    password: 'secret',
  });
});

test('notices a wrong password', async () => {
  answers(form, { ...form, errors: { base: 'invalid_auth' } });
  expect(await signIn(URL, 'ana', 'nope')).toEqual({ status: 'wrong' });
});

test('goes through a second step', async () => {
  answers(
    form,
    { ...form, step_id: 'mfa' },
    { ...form, step_id: 'mfa', errors: { base: 'invalid_code' } },
    { type: 'create_entry', flow_id: 'f1', result: 'key' },
  );
  const step = await signIn(URL, 'ana', 'secret');
  if (step.status !== 'code') throw new Error('It should have asked for a code');
  expect((await step.submit('000000')).status).toBe('wrong');
  expect((await step.submit('123456')).status).toBe('done');
});
