import { expect, test } from 'vitest';
import { entityText } from '../../widgets/entity-text';
import { houseFrom } from './house';
import { applyEvent, type States } from './states';

const entity = (state: string, attributes: Record<string, unknown> = {}) => ({ state, attributes });
const shown = (states: States) => houseFrom(states).entities.map(({ id }) => id);
const only = (id: string, state: string, attributes = {}) =>
  houseFrom({ [id]: entity(state, attributes) }).entities[0]!;

test('shows a bit of everything, however many lights there are', () => {
  const states: Record<string, ReturnType<typeof entity>> = { 'camera.door': entity('idle') };
  for (let i = 0; i < 9; i++) states[`light.l${i}`] = entity('off');
  states['climate.ac'] = entity('off');
  expect(shown(states)).toEqual(['light.l0', 'light.l1', 'climate.ac', 'camera.door']);
  states['light.l0'] = entity('unavailable');
  expect(shown(states)).toEqual(['light.l1', 'light.l2', 'climate.ac', 'camera.door']);
  expect(shown({})).toEqual([]);
});

test.each([
  ['light.a', 'on', { brightness: 153 }, 'Encendida · 60%', true],
  ['light.a', 'on', { brightness: 1 }, 'Encendida · 1%', true],
  ['light.a', 'off', {}, 'Apagada', false],
  ['climate.a', 'cool', { temperature: 24 }, 'Frío · 24°', true],
  ['climate.a', 'off', { temperature: 24 }, 'Apagado', false],
  ['lock.a', 'locked', {}, 'Cerrada', false],
  ['lock.a', 'unlocked', {}, 'Abierta', true],
  ['camera.a', 'idle', {}, 'En espera', false],
  ['lock.a', 'unavailable', {}, 'No disponible', false],
])('%s %s', (id, state, attributes, text, on) => {
  const entity = only(id, state, attributes);
  expect(entityText(entity)).toBe(text);
  expect(entity.on).toBe(on);
});

test('counts lights and lists scenes', () => {
  const house = houseFrom({
    'light.a': entity('on'),
    'light.b': entity('off'),
    'scene.movie': entity('unknown', { friendly_name: 'Cine' }),
  });
  expect(house.lightsOn).toBe(1);
  expect(house.scenes).toEqual([{ id: 'scene.movie', name: 'Cine' }]);
});

test('follows what Home Assistant says', () => {
  let states = applyEvent({}, { a: { 'light.a': { s: 'off', a: { x: 1, y: 2 } } } });
  states = applyEvent(states, {
    c: { 'light.a': { '+': { s: 'on', a: { z: 3 } }, '-': { a: ['x'] } }, 'light.ghost': {} },
  });
  expect(states).toEqual({ 'light.a': { state: 'on', attributes: { y: 2, z: 3 } } });
  expect(applyEvent(states, { r: ['light.a'] })).toEqual({});
});
