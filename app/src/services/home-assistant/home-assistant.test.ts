import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createSettings } from '../settings';
import { type ClientEvents, RejectedError } from './client';
import { createHomeAssistant } from '.';

const RESULT = { url: 'http://ha.test:8123', token: 'secret-token' };

function setup() {
  const settings = createSettings();
  const client = { call: vi.fn(async () => {}), close: vi.fn() };
  const connections: ClientEvents[] = [];
  const connect = vi.fn(
    async (_url: string, _token: string, _ids: unknown, events: ClientEvents) => {
      connections.push(events);
      return client;
    },
  );
  const home = createHomeAssistant(settings, connect, async () => RESULT.token);
  home.start();
  const status = () => home.store.get().status;
  return { settings, client, connections, connect, home, status };
}

const flush = () => vi.advanceTimersByTimeAsync(300);

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

test('does nothing until it is linked', () => {
  const { connect, status } = setup();
  expect(connect).not.toHaveBeenCalled();
  expect(status()).toBe('off');
});

test('links, shows the house, and has it ready for the next start', async () => {
  const { home, connections, status } = setup();
  await home.link(RESULT);
  await flush();
  expect(status()).toBe('connected');
  connections[0]!.onEntities({ a: { 'light.a': { s: 'on' } } });
  await flush();
  expect(home.store.get().house!.entities[0]).toMatchObject({ id: 'light.a', on: true });

  const next = setup();
  expect(next.home.store.get().house!.entities).toHaveLength(1);
  expect(next.connect).toHaveBeenCalledTimes(1);
});

test('the token stays out of the settings', async () => {
  const { home } = setup();
  await home.link(RESULT);
  expect(localStorage.getItem('sofadash:settings')).not.toContain(RESULT.token);
});

test('keeps trying, less and less often', async () => {
  const { home, connect, status } = setup();
  connect.mockRejectedValue(new Error('down'));
  await home.link(RESULT);
  await vi.advanceTimersByTimeAsync(0);
  expect(status()).toBe('offline');
  await vi.advanceTimersByTimeAsync(1000 + 2000 + 4000);
  expect(connect).toHaveBeenCalledTimes(4);
  await vi.advanceTimersByTimeAsync(10 * 60 * 1000);
  expect(connect.mock.calls.length).toBeLessThan(30);
});

test('a token that stopped working is not tried again', async () => {
  const { home, connect, status } = setup();
  connect.mockRejectedValue(new RejectedError('no'));
  await home.link(RESULT);
  await vi.advanceTimersByTimeAsync(60000);
  expect(status()).toBe('rejected');
  expect(connect).toHaveBeenCalledTimes(1);
});

test('turning it off disconnects, and turning it on reconnects', async () => {
  const { home, settings, client, connect, connections, status } = setup();
  await home.link(RESULT);
  await flush();
  settings.update('homeAssistant', { enabled: false });
  expect(client.close).toHaveBeenCalledTimes(1);
  expect(home.store.get()).toMatchObject({ status: 'off', house: null, isLinked: true });
  connections[0]!.onEntities({ a: { 'light.a': { s: 'on' } } });
  await flush();
  expect(home.store.get().house).toBe(null);
  settings.update('homeAssistant', { enabled: true });
  await flush();
  expect(connect).toHaveBeenCalledTimes(2);
  expect(status()).toBe('connected');
});

test('forgetting leaves nothing behind', async () => {
  const { home, client } = setup();
  await home.link(RESULT);
  await flush();
  home.forget();
  expect(client.close).toHaveBeenCalled();
  expect(home.store.get()).toEqual({ status: 'off', house: null, isLinked: false });
  expect(JSON.stringify(localStorage)).not.toContain(RESULT.token);
});

test('can be forgotten while it is off', async () => {
  const { home, settings } = setup();
  await home.link(RESULT);
  await flush();
  settings.update('homeAssistant', { enabled: false });
  home.forget();
  expect(home.store.get().isLinked).toBe(false);
});

test('controls lights and locks', async () => {
  const { home, client, connections } = setup();
  await home.link(RESULT);
  await flush();
  connections[0]!.onEntities({ a: { 'lock.door': { s: 'locked' } } });
  home.toggle('light.a');
  home.toggleLock('lock.door');
  home.runScene('scene.movie');
  expect(client.call.mock.calls).toEqual([
    ['light.toggle', 'light.a'],
    ['lock.unlock', 'lock.door'],
    ['scene.turn_on', 'scene.movie'],
  ]);
});
