import { expect, test } from 'vitest';
import type { CatalogEntry } from './catalog';
import { canTurnOff, countOn, findRoomTile, idsByRoom, isRoomTile, roomsFrom } from './rooms';
import { entityFrom } from './entities';

const entry = (id: string, areaId: string, category: CatalogEntry['category']): CatalogEntry => ({
  id,
  name: id,
  area: areaId && areaId.toUpperCase(),
  areaId,
  category,
});
const CATALOG = [
  entry('light.k', 'kitchen', 'lights'),
  entry('sensor.power', 'kitchen', 'others'),
  entry('light.l', 'living', 'lights'),
  entry('switch.l', 'living', 'switches'),
  entry('script.l', 'living', 'actions'),
  entry('sensor.only', 'attic', 'others'),
  entry('lock.door', '', 'locks'),
  entry('button.restart', '', 'actions'),
];

test('goes room by room, without what nobody would look for there', () => {
  expect(idsByRoom(CATALOG, null)).toEqual([
    { id: 'kitchen', name: 'KITCHEN', ids: ['light.k'] },
    { id: 'living', name: 'LIVING', ids: ['light.l', 'switch.l', 'script.l'] },
    { id: '', name: '', ids: ['lock.door'] },
  ]);
});

test('shows the rooms that were chosen, in order, while they exist', () => {
  const rooms = idsByRoom(CATALOG, ['living', 'gone', 'kitchen']);
  expect(rooms.map(({ id }) => id)).toEqual(['living', 'kitchen']);
});

test('counts what is on, and finds its tile', () => {
  const rooms = roomsFrom(idsByRoom(CATALOG, ['living']), {
    'light.l': { state: 'on', attributes: { friendly_name: 'Velador' } },
    'switch.l': { state: 'off', attributes: {} },
  });
  expect(countOn(rooms[0]!)).toBe(1);
  const tile = findRoomTile(rooms, 'entity:light.l');
  expect(tile).toMatchObject({ id: 'entity:light.l', title: 'Velador' });
  expect(findRoomTile(rooms, 'entity:light.k')).toBeNull();
  expect(isRoomTile('entity:light.l')).toBe(true);
  expect(isRoomTile('auto:light.l')).toBe(false);
});

test('turning a room off leaves the plugs alone', () => {
  const on = { state: 'on', attributes: {} };
  expect(canTurnOff(entityFrom('light.a', on))).toBe(true);
  expect(canTurnOff(entityFrom('switch.fridge', on))).toBe(false);
});
