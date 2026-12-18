import type { Entity } from './entities';
import { NO_AREA, type Room } from './rooms';

/** What is worth a look from the sofa while the TV rests. */
export interface AmbientHouse {
  /** Rooms with lights on, most first. */
  lights: Array<{ room: string; count: number }>;
  /** Doors, windows and locks that are open, in the order of the rooms. */
  open: Entity[];
  hasLights: boolean;
  /** Whether there is any door, window or lock to tell about. */
  hasDoors: boolean;
}

/** Motion and presence are doors to Home Assistant, but nobody leaves them open. */
const DOORS = ['door', 'window', 'opening', 'garage_door'];

const isDoor = ({ domain, deviceClass, isMissing }: Entity) =>
  !isMissing &&
  (domain === 'lock' || (domain === 'binary_sensor' && DOORS.indexOf(deviceClass) >= 0));

export function ambientFrom(rooms: Room[]): AmbientHouse {
  const lights = rooms
    .map(({ id, name, entities }) => ({
      room: id === NO_AREA ? '' : name,
      count: entities.filter(({ domain, isOn }) => domain === 'light' && isOn).length,
    }))
    .filter(({ count }) => count > 0);
  // Stable, so that rooms with as many lights keep the order the user chose.
  const ordered = lights
    .map((light, i) => ({ light, i }))
    .sort((a, b) => b.light.count - a.light.count || a.i - b.i)
    .map(({ light }) => light);
  const doors = rooms.reduce(
    (all, { entities }) => all.concat(entities.filter(isDoor)),
    [] as Entity[],
  );
  return {
    lights: ordered,
    open: doors.filter(({ isOn }) => isOn),
    hasLights: rooms.some(({ entities }) => entities.some(({ domain }) => domain === 'light')),
    hasDoors: doors.length > 0,
  };
}
