import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createSettings } from '../settings';
import { type ClientEvents, type Connect, RejectedError } from './client';
import type { CatalogEntry } from './catalog';
import type { States } from './states';
import { createHomeAssistant, type HomeMoment } from '.';

const RESULT = { url: 'http://ha.test:8123', token: 'secret-token' };

function setup() {
  const settings = createSettings();
  const states: States = {
    'light.a': { state: 'off', attributes: {} },
    'sensor.t': { state: '20', attributes: {} },
  };
  const client = {
    states,
    watch: vi.fn(async () => {}),
    catalog: vi.fn(async (): Promise<CatalogEntry[]> => []),
    call: vi.fn(async () => {}),
    close: vi.fn(),
  };
  const connections: ClientEvents[] = [];
  const connect = vi.fn<Connect>(async (_url, _token, events) => {
    connections.push(events);
    return client;
  });
  const home = createHomeAssistant(settings, { connect, exchange: async () => RESULT.token });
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
  expect(home.store.get().house!.tiles[0]!.entities[0]).toMatchObject({
    id: 'light.a',
    isOn: true,
  });

  const next = setup();
  expect(next.home.store.get().house!.tiles).toHaveLength(1);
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
  expect(home.store.get()).toEqual({
    status: 'off',
    house: null,
    rooms: null,
    isLinked: false,
    notices: [],
    cameras: [],
  });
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

test('controls tiles', async () => {
  const { home, client } = setup();
  await home.link(RESULT);
  await flush();
  expect(home.press(home.store.get().house!.tiles[0]!)).toBe(true);
  home.call('lock.unlock', ['lock.door']);
  home.runScene('scene.movie');
  expect(client.call.mock.calls).toEqual([
    ['homeassistant.turn_on', ['light.a'], undefined],
    ['lock.unlock', ['lock.door'], undefined],
    ['scene.turn_on', ['scene.movie'], undefined],
  ]);
});

test('what the user chooses replaces what was there, and is what it hears about', async () => {
  const { home, client, settings } = setup();
  await home.link(RESULT);
  await flush();
  expect(client.watch.mock.calls).toEqual([[['light.a']]]);
  home.editTiles((tiles) =>
    tiles.concat({ id: 'mine', entities: ['sensor.t'], name: 'Adentro', place: 'chip' }),
  );
  await flush();
  expect(home.store.get().house!.tiles.map(({ title }) => title)).toEqual(['light.a', 'Adentro']);
  expect(client.watch).toHaveBeenLastCalledWith(['light.a', 'sensor.t']);
  // Nothing new to hear about.
  home.editTiles((tiles) => tiles.slice().reverse());
  await flush();
  expect(client.watch).toHaveBeenCalledTimes(2);
  expect(home.store.get().house!.tiles.map(({ title }) => title)).toEqual(['Adentro', 'light.a']);

  home.forget();
  expect(settings.get().homeAssistant.tiles).toBe(null);
});

test('the keys of the cameras are not kept', async () => {
  const { home, client, connections } = setup();
  await home.link(RESULT);
  await flush();
  home.editTiles(() => [{ id: 'c', entities: ['camera.a'], name: '', place: 'card' }]);
  connections[0]!.onEntities({
    a: { 'camera.a': { s: 'idle', a: { entity_picture: '/x?token=camera-key' } } },
  });
  await flush();
  expect(home.store.get().house!.tiles[0]!.entities[0]!.picture).toContain('camera-key');
  expect(JSON.stringify(localStorage)).not.toContain('camera-key');
  expect(client.watch).toHaveBeenLastCalledWith(['camera.a', 'light.a']);
});

test('hears about the rooms only while somebody looks at them', async () => {
  const { home, client } = setup();
  client.catalog.mockResolvedValue([
    { id: 'sensor.t', name: 'T', area: 'Living', areaId: 'l', category: 'readings' },
  ]);
  await home.link(RESULT);
  await flush();
  expect(home.store.get().rooms).toBeNull();
  await home.openRooms();
  await flush();
  expect(home.store.get().rooms).toMatchObject([{ id: 'l', entities: [{ id: 'sensor.t' }] }]);
  expect(client.watch).toHaveBeenLastCalledWith(['light.a', 'sensor.t']);
  home.closeRooms();
  await flush();
  expect(home.store.get().rooms).toBeNull();
  expect(client.watch).toHaveBeenLastCalledWith(['light.a']);
});

test('tells about the alarm, and the camera of a notice, without being an administrator', async () => {
  const { home, connections, settings } = setup();
  const moments: HomeMoment[] = [];
  home.onMoment((moment) => moments.push(moment));
  settings.update('notifications', { alarm: { id: 'alarm_control_panel.a', name: 'Casa' } });
  await home.link(RESULT);
  await flush();
  const { onEntities, onNotices } = connections[0]!;
  const alarm = (s: string) => ({ a: { 'alarm_control_panel.a': { s } } });
  onEntities(alarm('armed_away'));
  onEntities(alarm('triggered'));
  onEntities(alarm('disarmed'));
  expect(moments).toMatchObject([
    { type: 'alarm', notification: { text: 'Casa', seconds: null } },
    { type: 'over', tag: 'alarm' },
  ]);
  onNotices({
    type: 'added',
    notifications: {
      n: {
        notification_id: 'n',
        message: 'Hola <!-- sofadash camera=camera.door duration=0 -->',
        created_at: '',
      },
    },
  });
  expect(moments[2]).toMatchObject({
    type: 'bell',
    notification: { text: 'Hola', cameraId: 'camera.door', seconds: null },
  });
});
