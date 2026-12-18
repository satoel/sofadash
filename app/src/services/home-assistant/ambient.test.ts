import { expect, test } from 'vitest';
import { ambientFrom } from './ambient';
import { entityFrom } from './entities';
import { NO_AREA, type Room } from './rooms';

const on = (id: string, deviceClass = '') =>
  entityFrom(id, {
    state: id.startsWith('lock.') ? 'unlocked' : 'on',
    attributes: { device_class: deviceClass },
  });
const off = (id: string, deviceClass = '') =>
  entityFrom(id, {
    state: id.startsWith('lock.') ? 'locked' : 'off',
    attributes: { device_class: deviceClass },
  });

const room = (id: string, name: string, entities: Room['entities']): Room => ({
  id,
  name,
  entities,
});

test('counts the lights on in each room, most first', () => {
  const house = ambientFrom([
    room('kitchen', 'Cocina', [on('light.a'), off('light.b')]),
    room('living', 'Living', [on('light.c'), on('light.d'), on('switch.tv')]),
    room('bedroom', 'Dormitorio', [off('light.e')]),
    room(NO_AREA, '', [on('light.f')]),
  ]);
  expect(house.lights).toEqual([
    { room: 'Living', count: 2 },
    { room: 'Cocina', count: 1 },
    { room: '', count: 1 },
  ]);
  expect(house.hasLights).toBe(true);
});

test('tells the doors and locks that are open, and not motion', () => {
  const house = ambientFrom([
    room('hall', 'Entrada', [
      off('binary_sensor.front', 'door'),
      on('lock.front'),
      on('binary_sensor.hall', 'motion'),
    ]),
    room('garden', 'Jardín', [on('binary_sensor.window', 'window')]),
  ]);
  expect(house.open.map(({ id }) => id)).toEqual(['lock.front', 'binary_sensor.window']);
  expect(house.hasDoors).toBe(true);
  expect(house.hasLights).toBe(false);
});

test('has nothing to say about a house without doors', () => {
  const house = ambientFrom([room('living', 'Living', [on('binary_sensor.hall', 'motion')])]);
  expect(house).toEqual({ lights: [], open: [], hasLights: false, hasDoors: false });
});
