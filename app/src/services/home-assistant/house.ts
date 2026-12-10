import type { EntityState, States } from './states';

export type EntityKind = 'light' | 'climate' | 'lock' | 'camera';

export interface HouseEntity {
  id: string;
  kind: EntityKind;
  name: string;
  state: string;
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

const CLIMATE_MODES: Record<string, string> = {
  cool: 'Frío',
  heat: 'Calor',
  heat_cool: 'Automático',
  auto: 'Automático',
  dry: 'Seco',
  fan_only: 'Ventilación',
};
const LOCK_STATES: Record<string, string> = {
  locked: 'Cerrada',
  unlocked: 'Abierta',
  open: 'Abierta',
  locking: 'Cerrando…',
  unlocking: 'Abriendo…',
  opening: 'Abriendo…',
  jammed: 'Trabada',
};
const CAMERA_STATES: Record<string, string> = {
  idle: 'En espera',
  recording: 'Grabando',
  streaming: 'En vivo',
};

export function domainOf(id: string): string {
  return id.slice(0, id.indexOf('.'));
}

const isMissing = ({ state }: EntityState) => state === 'unavailable' || state === 'unknown';

function stateText(kind: EntityKind, entity: EntityState): string {
  const { state, attributes } = entity;
  if (isMissing(entity)) return 'No disponible';
  switch (kind) {
    case 'light': {
      if (state !== 'on') return 'Apagada';
      const { brightness } = attributes;
      if (typeof brightness !== 'number') return 'Encendida';
      return `Encendida · ${Math.max(1, Math.round((brightness / 255) * 100))}%`;
    }
    case 'climate': {
      if (state === 'off') return 'Apagado';
      const mode = CLIMATE_MODES[state] || state;
      const { temperature } = attributes;
      return typeof temperature === 'number' ? `${mode} · ${temperature}°` : mode;
    }
    case 'lock':
      return LOCK_STATES[state] || state;
    case 'camera':
      return CAMERA_STATES[state] || state;
  }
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
        state: stateText(kind, entity),
        on: isOn(kind, entity),
      };
    }),
    scenes: ids
      .filter((id) => domainOf(id) === 'scene' && states[id]!.state !== 'unavailable')
      .slice(0, MAX_SCENES)
      .map((id) => ({ id, name: nameOf(id, states[id]!) })),
  };
}
