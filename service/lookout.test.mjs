// @vitest-environment node
import crypto from 'node:crypto';
import http from 'node:http';
import { afterEach, expect, test, vi } from 'vitest';
import service from './index.js';

const WATCH = {
  url: 'http://192.168.0.10:8123',
  token: 'a-token',
  sourceId: 'HDMI2',
  doorbell: 'binary_sensor.timbre',
  alarm: 'alarm_control_panel.casa',
  event: 'sofadash_notify',
};

/** A socket that only writes down what it is told, and lets the test answer. */
function fakeHouse() {
  const house = { sockets: [], sent: [] };
  house.open = (url, events) => {
    const socket = {
      url,
      events,
      isClosed: false,
      send: (text) => house.sent.push(JSON.parse(text)),
      close() {
        if (socket.isClosed) return;
        socket.isClosed = true;
        events.onClose();
      },
    };
    house.sockets.push(socket);
    return socket;
  };
  house.say = (message) => house.sockets.at(-1).events.onText(JSON.stringify(message));
  house.signIn = () => {
    house.say({ type: 'auth_required' });
    house.say({ type: 'auth_ok' });
  };
  house.entities = (event) => house.say({ id: 1, type: 'event', event });
  return house;
}

function lookoutWith(house, options = {}) {
  const bringToFront = vi.fn();
  const lookout = service.createLookout({ open: house.open, bringToFront, ...options });
  return { lookout, bringToFront };
}

afterEach(() => vi.useRealTimers());

test('reads back what it frames, in pieces or not', () => {
  const messages = [];
  const read = service.frameReader((opcode, payload) => messages.push([opcode, `${payload}`]));
  const long = 'x'.repeat(70000);
  const frames = Buffer.concat([
    service.encodeFrame(1, Buffer.from('hola')),
    service.encodeFrame(1, Buffer.from('a'.repeat(300))),
    service.encodeFrame(1, Buffer.from(long)),
  ]);
  for (let at = 0; at < frames.length; at += 999) read(frames.subarray(at, at + 999));
  expect(messages).toEqual([
    [1, 'hola'],
    [1, 'a'.repeat(300)],
    [1, long],
  ]);
});

test('does not take a message that is too big', () => {
  const read = service.frameReader(() => {});
  const header = Buffer.from([0x81, 127, 0, 0, 0, 0, 0x10, 0, 0, 0]);
  expect(read(header)).toBe(false);
});

test('signs in, and hears only about what it was given', () => {
  const house = fakeHouse();
  const { lookout } = lookoutWith(house);
  expect(lookout.watch(WATCH)).toBe(true);
  expect(house.sockets[0].url).toBe('http://192.168.0.10:8123');
  house.signIn();
  expect(house.sent).toEqual([
    { type: 'auth', access_token: 'a-token' },
    {
      id: 1,
      type: 'subscribe_entities',
      entity_ids: ['binary_sensor.timbre', 'alarm_control_panel.casa'],
    },
    { id: 2, type: 'subscribe_events', event_type: 'sofadash_notify' },
  ]);
  lookout.stop();
});

test.each([
  [{ ...WATCH, url: 'javascript:alert(1)' }],
  [{ ...WATCH, token: '' }],
  [{ ...WATCH, sourceId: '' }],
  [{ ...WATCH, doorbell: 'binary_sensor.timbre"}' }],
  [{ ...WATCH, event: 'a b' }],
  [{ ...WATCH, doorbell: '', alarm: '', event: '' }],
])('does not watch %o', (request) => {
  const house = fakeHouse();
  expect(lookoutWith(house).lookout.watch(request)).toBe(false);
  expect(house.sockets).toEqual([]);
});

test('brings the app to the front when somebody rings, and not for how things were', () => {
  const house = fakeHouse();
  const { lookout, bringToFront } = lookoutWith(house);
  lookout.watch(WATCH);
  house.signIn();
  // Already on when it connected: not news.
  house.entities({ a: { 'binary_sensor.timbre': { s: 'on' } } });
  house.entities({ c: { 'binary_sensor.timbre': { '+': { s: 'off' } } } });
  expect(bringToFront).not.toHaveBeenCalled();
  expect(lookout.isBusy()).toBe(true);

  house.entities({ c: { 'binary_sensor.timbre': { '+': { s: 'on' } } } });
  expect(bringToFront).toHaveBeenCalledTimes(1);
  expect(house.sockets[0].isClosed).toBe(true);
  // Once, and then it is the page's.
  expect(lookout.take()).toEqual({ alert: { kind: 'doorbell' }, sourceId: 'HDMI2' });
  expect(lookout.take()).toEqual({ alert: null, sourceId: null });
  expect(lookout.isBusy()).toBe(false);
});

test('an event of the doorbell rings each time it changes', () => {
  const house = fakeHouse();
  const { lookout, bringToFront } = lookoutWith(house);
  lookout.watch({ ...WATCH, doorbell: 'event.timbre' });
  house.signIn();
  house.entities({ a: { 'event.timbre': { s: '2026-12-18T10:00:00Z' } } });
  house.entities({ c: { 'event.timbre': { '+': { s: '2026-12-18T15:00:00Z' } } } });
  expect(bringToFront).toHaveBeenCalledTimes(1);
});

test('brings the app to the front when the alarm goes off', () => {
  const house = fakeHouse();
  const { lookout, bringToFront } = lookoutWith(house);
  lookout.watch(WATCH);
  house.signIn();
  house.entities({ a: { 'alarm_control_panel.casa': { s: 'armed_away' } } });
  house.entities({ c: { 'alarm_control_panel.casa': { '+': { s: 'triggered' } } } });
  expect(bringToFront).toHaveBeenCalledTimes(1);
  expect(lookout.take().alert).toEqual({ kind: 'alarm' });
});

test('only for the notifications of automations with priority high', () => {
  const house = fakeHouse();
  const { lookout, bringToFront } = lookoutWith(house);
  lookout.watch(WATCH);
  house.signIn();
  house.say({ id: 2, type: 'event', event: { data: { title: 'Lavarropas', priority: 'normal' } } });
  expect(bringToFront).not.toHaveBeenCalled();
  house.say({
    id: 2,
    type: 'event',
    event: {
      data: {
        title: 'Hay alguien',
        message: 'x'.repeat(500),
        image: 'camera.entrada',
        duration: 20,
        priority: 'high',
        other: 'not this',
        tag: { not: 'words' },
      },
    },
  });
  expect(bringToFront).toHaveBeenCalledTimes(1);
  expect(lookout.take().alert).toEqual({
    kind: 'event',
    data: {
      title: 'Hay alguien',
      message: 'x'.repeat(400),
      image: 'camera.entrada',
      duration: '20',
    },
  });
});

test('gives up when the token is not taken, and tries again when the connection drops', () => {
  vi.useFakeTimers();
  const house = fakeHouse();
  const { lookout } = lookoutWith(house, { retryMs: 1000 });
  lookout.watch(WATCH);
  house.sockets[0].close();
  vi.advanceTimersByTime(1000);
  expect(house.sockets).toHaveLength(2);
  house.say({ type: 'auth_invalid' });
  expect(house.sockets[1].isClosed).toBe(true);
  expect(lookout.isBusy()).toBe(false);
  vi.advanceTimersByTime(5000);
  expect(house.sockets).toHaveLength(2);
});

test('stops watching after a while, and drops a connection that went quiet', () => {
  vi.useFakeTimers();
  const house = fakeHouse();
  const { lookout } = lookoutWith(house, { pingMs: 1000, retryMs: 1000, watchMs: 10000 });
  lookout.watch(WATCH);
  house.signIn();
  vi.advanceTimersByTime(1000);
  expect(house.sent.at(-1)).toEqual({ id: 3, type: 'ping' });
  vi.advanceTimersByTime(2000);
  expect(house.sockets[0].isClosed).toBe(true);
  vi.advanceTimersByTime(1000);
  expect(house.sockets).toHaveLength(2);
  vi.advanceTimersByTime(10000);
  expect(lookout.isBusy()).toBe(false);
  expect(house.sockets[1].isClosed).toBe(true);
});

test('forgets what happened if the app never asks', () => {
  vi.useFakeTimers();
  const house = fakeHouse();
  const { lookout } = lookoutWith(house, { keepMs: 1000 });
  lookout.watch(WATCH);
  house.signIn();
  house.entities({ a: { 'alarm_control_panel.casa': { s: 'disarmed' } } });
  house.entities({ c: { 'alarm_control_panel.casa': { '+': { s: 'triggered' } } } });
  expect(lookout.isBusy()).toBe(true);
  vi.advanceTimersByTime(1000);
  expect(lookout.isBusy()).toBe(false);
});

/** Just enough of Home Assistant's WebSocket to sign in and ring once. */
function wsHouse() {
  const server = http.createServer((request, response) => response.end());
  const received = [];
  const frame = (text) => {
    const payload = Buffer.from(text);
    return Buffer.concat([Buffer.from([0x81, payload.length]), payload]);
  };
  server.on('upgrade', (request, socket) => {
    const accept = crypto
      .createHash('sha1')
      .update(`${request.headers['sec-websocket-key']}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`)
      .digest('base64');
    socket.write(
      `HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${accept}\r\n\r\n`,
    );
    const say = (message) => socket.write(frame(JSON.stringify(message)));
    // A ping first, with bytes that are not text: it has to answer them back as they came.
    socket.write(Buffer.from([0x89, 2, 0xff, 0x80]));
    say({ type: 'auth_required' });
    socket.on(
      'data',
      service.frameReader((opcode, payload) => {
        if (opcode !== 1) return received.push(`${opcode}:${payload.toString('hex')}`);
        const message = JSON.parse(`${payload}`);
        received.push(message.type);
        if (message.type === 'auth') say({ type: 'auth_ok' });
        if (message.type === 'subscribe_entities') {
          say({ id: 1, type: 'event', event: { a: { 'binary_sensor.timbre': { s: 'off' } } } });
          say({
            id: 1,
            type: 'event',
            event: { c: { 'binary_sensor.timbre': { '+': { s: 'on' } } } },
          });
        }
      }),
    );
  });
  return { server, received };
}

test('talks WebSocket to a real server', async () => {
  const { server, received } = wsHouse();
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const rang = new Promise((bringToFront) => {
    const lookout = service.createLookout({ bringToFront });
    lookout.watch({ ...WATCH, url: `http://127.0.0.1:${server.address().port}`, alarm: '' });
  });
  await rang;
  server.close();
  expect(received).toEqual(['10:ff80', 'auth', 'subscribe_entities', 'subscribe_events']);
});

test('the app side watches and hands over what happened, only on this TV', async () => {
  const house = fakeHouse();
  const { lookout } = lookoutWith(house);
  let isLocal = true;
  const link = service.createLinkServer({ port: 0, lookout, isLocal: () => isLocal });
  const base = await new Promise((resolve) => {
    const server = link.listen(() => resolve(`http://127.0.0.1:${server.address().port}`));
  });
  const ask = (path, body) =>
    fetch(`${base}/app/${path}`, { method: 'POST', body: JSON.stringify(body) });

  expect((await ask('watch', { ...WATCH, token: '' })).status).toBe(400);
  expect((await ask('watch', WATCH)).status).toBe(200);
  house.signIn();
  house.entities({ a: { 'binary_sensor.timbre': { s: 'off' } } });
  house.entities({ c: { 'binary_sensor.timbre': { '+': { s: 'on' } } } });
  isLocal = false;
  expect((await ask('alert', {})).status).toBe(403);
  isLocal = true;
  expect(await (await ask('alert', {})).json()).toEqual({
    alert: { kind: 'doorbell' },
    sourceId: 'HDMI2',
  });
  link.close();
});
