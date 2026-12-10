import { afterEach, expect, test } from 'vitest';
import { setLanguage } from '../../i18n';
import { entityText, tileText } from '../../widgets/entity-text';
import { catalogFrom, EMPTY_REGISTRY } from './catalog';
import { entityFrom } from './entities';
import { houseFrom, idsToWatch } from './house';
import { applyEvent, type States } from './states';
import { callsFor, moveTile, newTile, type Tile, viewOf } from './tiles';

const entity = (state: string, attributes: Record<string, unknown> = {}) => ({ state, attributes });
const auto = { tiles: null, scenes: null };
const tile = (...entities: string[]): Tile => ({ id: 't', entities, name: '', place: 'card' });

afterEach(() => setLanguage('es'));

test('on its own, shows a bit of everything, however many lights there are', () => {
  const states: Record<string, ReturnType<typeof entity>> = { 'camera.door': entity('idle') };
  for (let i = 0; i < 9; i++) states[`light.l${i}`] = entity('off');
  states['climate.ac'] = entity('off');
  const shown = () => houseFrom(states, auto).tiles.map(({ entities }) => entities[0]!.id);
  expect(shown()).toEqual(['light.l0', 'light.l1', 'climate.ac', 'camera.door']);
  states['light.l0'] = entity('unavailable');
  expect(shown()).toEqual(['light.l1', 'light.l2', 'climate.ac', 'camera.door']);
  expect(houseFrom({}, auto).tiles).toEqual([]);
});

test('shows what the user chose, even what is gone', () => {
  const states = { 'light.a': entity('on', { friendly_name: 'Living' }) };
  const { tiles } = houseFrom(states, { tiles: [tile('light.a', 'switch.gone')], scenes: [] });
  expect(tiles[0]!.title).toBe('Living');
  expect(tiles[0]!.entities.map(({ isMissing }) => isMissing)).toEqual([false, true]);
  expect(houseFrom(states, { tiles: [], scenes: [] }).tiles).toEqual([]);
});

test('only hears about what it shows, and every light', () => {
  const states = {
    'light.a': entity('on'),
    'sensor.a': entity('1'),
    'sensor.noise': entity('2'),
    'scene.a': entity('unknown'),
  };
  expect(idsToWatch(states, { tiles: [tile('sensor.a')], scenes: ['scene.a'] })).toEqual([
    'light.a',
    'scene.a',
    'sensor.a',
  ]);
});

test.each([
  ['light.a', 'on', { brightness: 153 }, 'Encendida · 60%', true],
  ['light.a', 'on', { brightness: 1 }, 'Encendida · 1%', true],
  ['light.a', 'off', {}, 'Apagada', false],
  ['switch.a', 'on', {}, 'Encendido', true],
  ['climate.a', 'cool', { temperature: 24 }, 'Frío · 24°', true],
  ['climate.a', 'off', { temperature: 24 }, 'Apagado', false],
  ['cover.a', 'open', { current_position: 70 }, 'Abierto · 70%', true],
  ['cover.a', 'closed', { current_position: 0 }, 'Cerrado', false],
  ['lock.a', 'locked', {}, 'Cerrada', false],
  ['lock.a', 'unlocked', {}, 'Abierta', true],
  ['camera.a', 'idle', {}, 'En espera', false],
  ['sensor.a', '23.44', { unit_of_measurement: '°C' }, '23,4°C', false],
  ['sensor.a', '120', { unit_of_measurement: 'W' }, '120 W', false],
  ['sensor.a', 'Lavando', {}, 'Lavando', false],
  ['binary_sensor.a', 'on', { device_class: 'window' }, 'Abierto', true],
  ['binary_sensor.a', 'off', { device_class: 'motion' }, 'Sin movimiento', false],
  ['scene.a', 'unknown', {}, 'OK para activar', false],
  ['lock.a', 'unavailable', {}, 'No disponible', false],
])('%s %s %o', (id, state, attributes, text, on) => {
  const one = entityFrom(id, entity(state, attributes));
  expect(entityText(one)).toBe(text);
  expect(one.isOn).toBe(on);
});

test('numbers follow the custom of each language', () => {
  const one = entityFrom('sensor.a', entity('23.44', { unit_of_measurement: '°C' }));
  setLanguage('en');
  expect(entityText(one)).toBe('23.4°C');
});

test('sums up a group', () => {
  const states = {
    'light.a': entity('on'),
    'switch.b': entity('off'),
    'sensor.c': entity('48', { unit_of_measurement: '%' }),
  };
  const text = (changes: States = {}) =>
    tileText(viewOf(tile('light.a', 'switch.b', 'sensor.c'), { ...states, ...changes }));
  expect(text()).toBe('1 de 2 encendidos · 48%');
  expect(text({ 'switch.b': entity('on') })).toBe('Todo encendido · 48%');
  expect(text({ 'light.a': entity('off') })).toBe('Todo apagado · 48%');
});

test('a group turns off if anything is on, and on if nothing is', () => {
  const calls = (a: string, b: string) =>
    callsFor(
      viewOf(tile('light.a', 'switch.b', 'sensor.c'), {
        'light.a': entity(a),
        'switch.b': entity(b),
        'sensor.c': entity('1'),
      }),
    );
  const entities = ['light.a', 'switch.b'];
  expect(calls('on', 'off')).toEqual([{ service: 'homeassistant.turn_off', entities }]);
  expect(calls('off', 'off')).toEqual([{ service: 'homeassistant.turn_on', entities }]);
  expect(calls('unavailable', 'off')[0]!.entities).toEqual(['switch.b']);
});

test('nothing dangerous happens with a single press', () => {
  const states = { 'lock.a': entity('locked'), 'sensor.a': entity('1') };
  expect(callsFor(viewOf(tile('lock.a', 'sensor.a'), states))).toEqual([]);
});

test('runs scenes and scripts', () => {
  const states = { 'scene.a': entity('unknown'), 'button.b': entity('unknown') };
  expect(callsFor(viewOf(tile('scene.a', 'button.b'), states))).toEqual([
    { service: 'scene.turn_on', entities: ['scene.a'] },
    { service: 'button.press', entities: ['button.b'] },
  ]);
});

test('knows what each light can do', () => {
  const light = (...modes: string[]) =>
    entityFrom('light.a', entity('on', { supported_color_modes: modes })).light;
  expect(light('onoff')).toMatchObject({ dims: false, colors: false, whites: false });
  expect(light('brightness')).toMatchObject({ dims: true, colors: false, whites: false });
  expect(light('hs', 'color_temp')).toMatchObject({ dims: true, colors: true, whites: true });
});

test('moves tiles, which have ids of their own', () => {
  const tiles = ['a', 'b', 'c'].map((id) => ({ ...tile(), id }));
  const order = (id: string, step: -1 | 1) =>
    moveTile(tiles, id, step)
      .map((one) => one.id)
      .join('');
  expect(order('a', 1)).toBe('bac');
  expect(order('a', -1)).toBe('abc');
  expect(order('c', 1)).toBe('abc');
  expect(newTile(['light.a']).id).not.toBe(newTile(['light.a']).id);
});

test('lists scenes, counts lights', () => {
  const states = {
    'light.a': entity('on'),
    'light.b': entity('off'),
    'scene.movie': entity('unknown', { friendly_name: 'Cine' }),
  };
  expect(houseFrom(states, auto)).toMatchObject({
    lightsOn: 1,
    scenes: [{ id: 'scene.movie', name: 'Cine' }],
  });
});

test('the catalog leaves out what is hidden, technical or unknown, and goes by area', () => {
  const states = {
    'light.b': entity('on', { friendly_name: 'B' }),
    'light.a': entity('on', { friendly_name: 'A' }),
    'sensor.t': entity('1', { device_class: 'temperature' }),
    'sensor.signal': entity('1'),
    'light.hidden': entity('on'),
    'person.me': entity('home'),
  };
  const catalog = catalogFrom(states, {
    areas: [{ area_id: 'liv', name: 'Living' }],
    devices: [{ id: 'd1', area_id: 'liv' }],
    entities: [
      { ei: 'light.b', di: 'd1' },
      { ei: 'sensor.signal', ec: 1 },
      { ei: 'light.hidden', hb: true },
    ],
  });
  expect(catalog.map(({ id, area, category }) => [id, area, category])).toEqual([
    ['light.b', 'Living', 'lights'],
    ['light.a', '', 'lights'],
    ['sensor.t', '', 'readings'],
  ]);
  expect(catalogFrom(states, EMPTY_REGISTRY)).toHaveLength(5);
});

test('follows what Home Assistant says', () => {
  let states = applyEvent({}, { a: { 'light.a': { s: 'off', a: { x: 1, y: 2 } } } });
  states = applyEvent(states, {
    c: { 'light.a': { '+': { s: 'on', a: { z: 3 } }, '-': { a: ['x'] } }, 'light.ghost': {} },
  });
  expect(states).toEqual({ 'light.a': { state: 'on', attributes: { y: 2, z: 3 } } });
  expect(applyEvent(states, { r: ['light.a'] })).toEqual({});
});
