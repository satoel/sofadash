import type { EntityState, States } from './states';

export type EntityKind = 'light' | 'climate' | 'lock' | 'camera';

export interface HouseEntity {
  id: string;
  kind: EntityKind;
  name: string;
  /** As Home Assistant says it. */
  state: string;
  /** Percent of brightness, or degrees. */
  level: number | null;
  on: boolean;
}

/** What the home screen shows about the house. */
export interface House {
  lightsOn: number;
  entities: HouseEntity[];
  scenes: Array<{ id: string; name: string }>;
}

const KINDS: EntityKind[] = ['light', 'climate', 'lock', 'camera'];

/** The only entities worth hearing about. */
export const DOMAINS: string[] = [...KINDS, 'scene'];

const MAX_ENTITIES = 4;
const MAX_SCENES = 6;

export function domainOf(id: string): string {
  return id.slice(0, id.indexOf('.'));
}

const isMissing = ({ state }: EntityState) => state === 'unavailable' || state === 'unknown';

/** The brightness of a light or the temperature asked of a climate, if any. */
function levelOf(kind: EntityKind, { state, attributes }: EntityState): number | null {
  const { brightness, temperature } = attributes;
  if (kind === 'climate') return typeof temperature === 'number' ? temperature : null;
  if (kind !== 'light' || state !== 'on' || typeof brightness !== 'number') return null;
  return Math.max(1, Math.round((brightness / 255) * 100));
}

function isOn(kind: EntityKind, entity: EntityState): boolean {
  if (isMissing(entity)) return false;
  if (kind === 'climate') return entity.state !== 'off';
  if (kind === 'lock') return entity.state !== 'locked';
  return kind === 'light' && entity.state === 'on';
}

function nameOf(id: string, { attributes }: EntityState): string {
  return String(attributes.friendly_name || id);
}

/**
 * Until the user can choose: one of each kind by turns, so that a house with many lights still
 * shows its air conditioner. Those that are missing go last.
 */
function pickEntities(states: States): string[] {
  const ids = Object.keys(states).sort();
  const byKind = KINDS.map((kind) => {
    const all = ids.filter((id) => domainOf(id) === kind);
    const missing = all.filter((id) => isMissing(states[id]!));
    return all.filter((id) => missing.indexOf(id) < 0).concat(missing);
  });
  const picked: string[] = [];
  for (let turn = 0; picked.length < MAX_ENTITIES && turn < ids.length; turn++) {
    for (const list of byKind) if (list[turn]) picked.push(list[turn]!);
  }
  // In the order of the kinds, not of the draw.
  return picked
    .slice(0, MAX_ENTITIES)
    .sort(
      (a, b) => KINDS.indexOf(domainOf(a) as EntityKind) - KINDS.indexOf(domainOf(b) as EntityKind),
    );
}

export function houseFrom(states: States): House {
  const ids = Object.keys(states).sort();
  return {
    lightsOn: ids.filter((id) => domainOf(id) === 'light' && states[id]!.state === 'on').length,
    entities: pickEntities(states).map((id) => {
      const entity = states[id]!;
      const kind = domainOf(id) as EntityKind;
      return {
        id,
        kind,
        name: nameOf(id, entity),
        state: entity.state,
        level: levelOf(kind, entity),
        on: isOn(kind, entity),
      };
    }),
    scenes: ids
      .filter((id) => domainOf(id) === 'scene' && states[id]!.state !== 'unavailable')
      .slice(0, MAX_SCENES)
      .map((id) => ({ id, name: nameOf(id, states[id]!) })),
  };
}
