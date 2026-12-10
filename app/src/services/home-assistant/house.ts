import { domainOf, entityFrom } from './entities';
import type { States } from './states';
import { automaticTiles, type Tile, type TileView, viewOf } from './tiles';

/** What the home screen shows about the house. */
export interface House {
  lightsOn: number;
  tiles: TileView[];
  scenes: Array<{ id: string; name: string }>;
}

/** What the user wants to see. Null for whatever there is. */
export interface HouseChoices {
  tiles: Tile[] | null;
  scenes: string[] | null;
}

const MAX_SCENES = 6;

const scenesIn = (states: States) =>
  Object.keys(states)
    .filter((id) => domainOf(id) === 'scene' && !entityFrom(id, states[id]).isMissing)
    .sort()
    .slice(0, MAX_SCENES);

export function houseFrom(states: States, choices: HouseChoices): House {
  return {
    lightsOn: Object.keys(states).filter(
      (id) => domainOf(id) === 'light' && states[id]!.state === 'on',
    ).length,
    tiles: (choices.tiles || automaticTiles(states)).map((tile) => viewOf(tile, states)),
    scenes: (choices.scenes || scenesIn(states)).map((id) => ({
      id,
      name: entityFrom(id, states[id]).name,
    })),
  };
}

/** The entities worth hearing about, out of all those of the house. */
export function idsToWatch(states: States, choices: HouseChoices): string[] {
  const ids: Record<string, true> = {};
  for (const id of Object.keys(states)) if (domainOf(id) === 'light') ids[id] = true;
  for (const tile of choices.tiles || automaticTiles(states)) {
    for (const id of tile.entities) ids[id] = true;
  }
  for (const id of choices.scenes || scenesIn(states)) ids[id] = true;
  return Object.keys(ids).sort();
}
