import type { CatalogEntry } from './catalog';
import { type Entity, entityFrom, isSwitchable } from './entities';
import type { Settings } from '../settings';
import type { HomeState } from '.';
import type { States } from './states';
import type { TileView } from './tiles';

/** The one for whatever is nowhere in particular. */
export const NO_AREA = '';

export interface RoomName {
  /** Of the area, or NO_AREA. */
  id: string;
  /** Empty for NO_AREA. */
  name: string;
}

export interface Room extends RoomName {
  entities: Entity[];
}

/** More than this in a room is slow to draw, and hopeless to go through with a remote. */
const MAX_IN_ROOM = 60;

/** Sensors of every sort would bury the rest, and so would buttons that are nowhere. */
const isWorthShowing = ({ category, areaId }: CatalogEntry) =>
  category !== 'others' && (category !== 'actions' || areaId !== NO_AREA);

/** Every room with something in it, by name. */
export function roomNames(catalog: CatalogEntry[]): RoomName[] {
  const rooms: RoomName[] = [];
  for (const entry of catalog.filter(isWorthShowing)) {
    if (!rooms.some(({ id }) => id === entry.areaId)) {
      rooms.push({ id: entry.areaId, name: entry.area });
    }
  }
  return rooms;
}

/** The ids of what is in each room, in the order the user chose. Null for all of them. */
export function idsByRoom(
  catalog: CatalogEntry[],
  chosen: string[] | null,
): Array<RoomName & { ids: string[] }> {
  const all = roomNames(catalog);
  const rooms = chosen
    ? chosen.map((id) => all.filter((room) => room.id === id)[0]!).filter(Boolean)
    : all;
  const listed = catalog.filter(isWorthShowing);
  return rooms.map((room) => ({
    ...room,
    ids: listed
      .filter(({ areaId }) => areaId === room.id)
      .slice(0, MAX_IN_ROOM)
      .map(({ id }) => id),
  }));
}

export function roomsFrom(rooms: Array<RoomName & { ids: string[] }>, states: States): Room[] {
  return rooms.map(({ id, name, ids }) => ({
    id,
    name,
    entities: ids.map((one) => entityFrom(one, states[one])),
  }));
}

/** What "turn off" turns off. Not the plugs: one of them may be the fridge. */
export const canTurnOff = ({ domain, isMissing }: Entity) =>
  !isMissing && ['light', 'fan', 'climate'].indexOf(domain) >= 0;

export const countOn = ({ entities }: Room): number =>
  entities.filter((entity) => entity.isOn && isSwitchable(entity)).length;

const PREFIX = 'entity:';

/** Things of a room are shown as tiles that are not on the home. */
export function roomTile(entity: Entity): TileView {
  return {
    id: PREFIX + entity.id,
    name: '',
    place: 'card',
    title: entity.name,
    entities: [entity],
  };
}

export const isRoomTile = (tileId: string) => tileId.indexOf(PREFIX) === 0;

export function findRoomTile(rooms: ReadonlyArray<Room> | null, tileId: string): TileView | null {
  for (const { entities } of rooms || []) {
    const entity = entities.filter(({ id }) => PREFIX + id === tileId)[0];
    if (entity) return roomTile(entity);
  }
  return null;
}

/** Whether there is a House screen to go to. */
export const hasRooms = ({ status }: HomeState, { homeAssistant }: Settings) =>
  status !== 'off' && homeAssistant.showRooms;
