import { domainOf, type Entity, entityFrom, isRunnable, isSwitchable } from './entities';
import type { States } from './states';

/** One thing on the home: an entity, or several that go together. */
export interface Tile {
  id: string;
  entities: string[];
  /** Empty for the name of its first entity. */
  name: string;
  /** A card next to the inputs, or a small chip under the weather. */
  place: 'card' | 'chip';
}

export interface TileView extends Omit<Tile, 'entities'> {
  title: string;
  entities: Entity[];
}

const AUTO_KINDS = ['light', 'climate', 'lock', 'camera'];
const MAX_AUTO = 4;

/**
 * Until the user chooses: one of each kind by turns, so that a house with many lights still
 * shows its air conditioner. Those that are missing go last.
 */
export function automaticTiles(states: States): Tile[] {
  const ids = Object.keys(states).sort();
  const byKind = AUTO_KINDS.map((kind) => {
    const all = ids.filter((id) => domainOf(id) === kind);
    const isMissing = (id: string) => entityFrom(id, states[id]).isMissing;
    return all.filter((id) => !isMissing(id)).concat(all.filter(isMissing));
  });
  const picked: string[] = [];
  for (let turn = 0; picked.length < MAX_AUTO && turn < ids.length; turn++) {
    for (const list of byKind) if (list[turn]) picked.push(list[turn]!);
  }
  const rank = (id: string) => AUTO_KINDS.indexOf(domainOf(id));
  return picked
    .slice(0, MAX_AUTO)
    .sort((a, b) => rank(a) - rank(b))
    .map((id) => ({ id: `auto:${id}`, entities: [id], name: '', place: 'card' as const }));
}

export function viewOf(tile: Tile, states: States): TileView {
  const entities = tile.entities.map((id) => entityFrom(id, states[id]));
  return { ...tile, title: tile.name || (entities[0] ? entities[0].name : ''), entities };
}

export function tileOf({ id, name, place, entities }: TileView): Tile {
  return { id, name, place, entities: entities.map((entity) => entity.id) };
}

export function newTile(entities: string[]): Tile {
  const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  return { id, entities, name: '', place: 'card' };
}

/** Moves a tile one place. Does nothing past either end. */
export function moveTile(tiles: Tile[], id: string, step: -1 | 1): Tile[] {
  const from = tiles.map((tile) => tile.id).indexOf(id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= tiles.length) return tiles;
  const next = tiles.slice();
  const [tile] = next.splice(from, 1);
  next.splice(to, 0, tile!);
  return next;
}

export interface Call {
  service: string;
  entities: string[];
}

/** What OK does on a tile, or an empty list if there is nothing to turn on or off. */
export function callsFor({ entities }: TileView): Call[] {
  const present = entities.filter(({ isMissing }) => !isMissing);
  const ids = (list: Entity[]) => list.map(({ id }) => id);

  const switchable = present.filter(isSwitchable);
  if (switchable.length) {
    const service = switchable.some(({ isOn }) => isOn) ? 'turn_off' : 'turn_on';
    return [{ service: `homeassistant.${service}`, entities: ids(switchable) }];
  }
  const covers = present.filter(({ domain }) => domain === 'cover');
  if (covers.length) {
    const service = covers.some(({ isOn }) => isOn) ? 'close_cover' : 'open_cover';
    return [{ service: `cover.${service}`, entities: ids(covers) }];
  }
  return present.filter(isRunnable).map(({ id, domain }) => ({
    service: `${domain}.${domain === 'scene' || domain === 'script' ? 'turn_on' : 'press'}`,
    entities: [id],
  }));
}
