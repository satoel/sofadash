// @vitest-environment node
import http from 'node:http';
import { afterEach, beforeEach, expect, test } from 'vitest';
import service from './index.js';

const SECRET = 'a-long-enough-secret';
const PIN = '4821';
let base;
let houseUrl;
let link;
let house;
let isLocal = true;

const listen = (server) =>
  new Promise((resolve) => server.listen(0, '127.0.0.1', () => resolve(server.address().port)));
const app = async (path, body) =>
  (await fetch(`${base}/app/${path}`, { method: 'POST', body: JSON.stringify(body) })).json();
const form = (fields) =>
  fetch(`${base}/link`, {
    method: 'POST',
    redirect: 'manual',
    body: new URLSearchParams({ pin: PIN, url: houseUrl, ...fields }),
  });
const poll = () => app('poll', { secret: SECRET });

beforeEach(async () => {
  isLocal = true;
  house = http.createServer((request, response) => {
    response.statusCode = request.url === '/auth/providers' ? 200 : 404;
    response.end('[]');
  });
  houseUrl = `http://127.0.0.1:${await listen(house)}`;
  link = service.createLinkServer({
    port: 0,
    findAddress: (callback) => callback('192.168.0.24'),
    isLocal: () => isLocal,
  });
  await new Promise((resolve) => {
    const server = link.listen(() => {
      base = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
});
afterEach(() => {
  link.close();
  house.close();
});

test.each([
  ['192.168.0.10:8123', 'http://192.168.0.10:8123'],
  [' https://casa.example/lovelace/0 ', 'https://casa.example'],
  ['192.168.0.10', 'http://192.168.0.10:8123'],
  ['HomeAssistant.local/', 'http://homeassistant.local:8123'],
  ['', null],
  ['http://', null],
  ['javascript:alert(1)', null],
])('reads the address %s', (text, url) => expect(service.normalizeUrl(text)).toBe(url));

test('shows nothing until the TV asks for a link', async () => {
  expect((await fetch(base)).status).toBe(410);
  expect((await form({})).status).toBe(410);
});

test('signs in through Home Assistant and hands over the code, once', async () => {
  const { origin } = await app('start', { pin: PIN, secret: SECRET });
  expect(origin).toMatch(/^http:\/\/192\.168\.0\.24:\d+$/);
  expect(await poll()).toEqual({ status: 'waiting' });
  expect(await (await fetch(base)).text()).toContain('Conectá tu Home Assistant');
  expect((await poll()).status).toBe('opened');

  const target = new URL((await form({})).headers.get('location'));
  expect(target.origin + target.pathname).toBe(`${houseUrl}/auth/authorize`);
  expect(target.searchParams.get('client_id')).toBe(`${origin}/`);
  expect(target.searchParams.get('redirect_uri')).toBe(`${origin}/callback`);

  expect((await fetch(`${base}/callback?code=stolen&state=guess`)).status).toBe(400);
  const state = target.searchParams.get('state');
  expect((await fetch(`${base}/callback?code=good&state=${state}`)).status).toBe(200);
  expect(await app('poll', { secret: 'somebody else here' })).toEqual({ status: 'gone' });
  expect(await poll()).toEqual({
    status: 'done',
    result: { url: houseUrl, code: 'good', clientId: `${origin}/` },
  });
  expect(await poll()).toEqual({ status: 'gone' });
});

test('takes a pasted token instead', async () => {
  await app('start', { pin: PIN, secret: SECRET });
  expect((await form({ token: ' abc ' })).status).toBe(200);
  expect((await poll()).result).toEqual({ url: houseUrl, token: 'abc' });
});

test('says so when there is no Home Assistant there', async () => {
  await app('start', { pin: PIN, secret: SECRET });
  house.close();
  const response = await form({ url: `${houseUrl}"><script>` });
  expect(response.status).toBe(400);
  expect(await response.text()).not.toContain('"><script>');
  expect((await form({})).status).toBe(502);
});

test('gives up after a few wrong codes', async () => {
  await app('start', { pin: PIN, secret: SECRET });
  for (let i = 0; i < 4; i++) expect((await form({ pin: '0000' })).status).toBe(403);
  expect((await form({ pin: '0000' })).status).toBe(410);
  expect((await form({})).status).toBe(410);
});

const themeForm = (fields) =>
  fetch(`${base}/theme`, {
    method: 'POST',
    body: new URLSearchParams({ pin: PIN, source: 'autor/cine@1.0.0', ...fields }),
  });

test('hands over the theme typed on the phone, and nothing else', async () => {
  await app('start', { pin: PIN, secret: SECRET, purpose: 'theme', language: 'en' });
  const page = await (await fetch(base)).text();
  expect(page).toContain('Install a theme');
  expect(page).not.toContain('Home Assistant');
  // Not the Home Assistant form, nor its callback.
  expect((await form({})).status).toBe(404);
  expect((await fetch(`${base}/callback?code=x&state=y`)).status).toBe(404);
  expect((await themeForm({ source: 'not a theme' })).status).toBe(400);
  expect((await themeForm({ pin: '0000' })).status).toBe(403);
  expect((await themeForm({ source: ' https://example.com/cine.zip ' })).status).toBe(200);
  expect(await poll()).toEqual({
    status: 'done',
    result: { theme: 'https://example.com/cine.zip' },
  });
});

test.each([
  ['autor/cine@1.0.0', true],
  ['autor/cine', true],
  ['autor/temas@v2/cine', true],
  ['https://github.com/autor/cine', true],
  ['http://192.168.0.5/cine.zip', true],
  ['', false],
  ['cine', false],
  ['autor/cine@1.0.0 extra', false],
  ['javascript:alert(1)', false],
])('takes %s as a theme: %s', (source, ok) => expect(service.isThemeSource(source)).toBe(ok));

test('only this TV can talk to the app side', async () => {
  isLocal = false;
  const response = await fetch(`${base}/app/start`, {
    method: 'POST',
    body: JSON.stringify({ pin: PIN, secret: SECRET }),
  });
  expect(response.status).toBe(403);
});

test('works out the ids that Sunshine gives its games', () => {
  expect(service.crc32('The quick brown fox jumps over the lazy dog')).toBe(0x414fa339);
  // Signed, without its sign; with the index when two would share one.
  const [first, second] = service.gameIds([
    { name: 'Desktop', hash: null },
    { name: 'Desktop', hash: null },
  ]);
  expect(first).toBe(Math.abs(service.crc32('Desktop') | 0));
  expect(second).toBe(Math.abs(service.crc32('Desktop1') | 0));
  expect(service.gameIds([{ name: 'Hades', hash: 'ab' }])).toEqual([
    Math.abs(service.crc32('Hadesab') | 0),
  ]);
});

test("hands over Sunshine's games, and only to this TV", async () => {
  const asked = [];
  link.close();
  link = service.createLinkServer({
    port: 0,
    isLocal: () => isLocal,
    listGames(host, username, password, callback) {
      asked.push([host, username, password]);
      if (password === 'wrong') return callback({ error: 'wrong', status: 401 });
      callback(null, [{ name: 'Desktop', id: 1, cover: null }]);
    },
  });
  await new Promise((resolve) => {
    const server = link.listen(() => {
      base = `http://127.0.0.1:${server.address().port}`;
      resolve();
    });
  });
  const ask = (body) =>
    fetch(`${base}/app/sunshine`, { method: 'POST', body: JSON.stringify(body) });

  const answer = await ask({ host: '192.168.0.20', username: 'me', password: 'secret' });
  expect(await answer.json()).toEqual({ apps: [{ name: 'Desktop', id: 1, cover: null }] });
  expect((await ask({ host: '192.168.0.20', username: 'me', password: 'wrong' })).status).toBe(401);
  expect((await ask({ host: 'evil.example/../x', username: '', password: '' })).status).toBe(400);
  isLocal = false;
  expect((await ask({ host: '192.168.0.20', username: 'me', password: 'secret' })).status).toBe(
    403,
  );
  expect(asked).toEqual([
    ['192.168.0.20', 'me', 'secret'],
    ['192.168.0.20', 'me', 'wrong'],
  ]);
});
