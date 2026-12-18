import { createContext } from 'preact';
import type { LayoutNode } from '../layouts/types';
import type { Route, SettingsSection } from '../routes';

/** The screens that come with Sofadash, in their usual order. Settings is always the last one. */
export const BUILT_IN = ['apps', 'jellyfin', 'home', 'house', 'games'];
export const SETTINGS = 'settings';
export const MAX_OWN = 6;
export const MAX_COLUMNS = 3;
/** Ids of the screens the user adds. */
const OWN = 'own-';

/** A screen of the user's own (ADR-017): a layout, or modules in a grid. */
export interface OwnScreen {
  id: string;
  name: string;
  /** Of a layout, built in or of a theme. Null for the modules. */
  layout: string | null;
  columns: number;
  /** Widget names, each once. */
  modules: string[];
}

export interface ScreensChoices {
  /** Ids in order, without Settings. Null for the usual one. */
  order: string[] | null;
  hidden: string[];
  own: OwnScreen[];
}

/** Every screen, in order, with Settings last. `can` says whether one can be shown now. */
export function deckPages(screens: ScreensChoices, can: (id: string) => boolean): string[] {
  const known = BUILT_IN.concat(screens.own.map(({ id }) => id));
  const order = (screens.order || []).filter((id) => known.indexOf(id) >= 0);
  for (const id of known) if (order.indexOf(id) < 0) order.push(id);
  return order
    .filter((id) => id === 'home' || (screens.hidden.indexOf(id) < 0 && can(id)))
    .concat(SETTINGS);
}

export function isOwn(id: string): boolean {
  return id.indexOf(OWN) === 0;
}

/** A free id for a new screen. */
export function newOwnId(own: OwnScreen[]): string {
  let n = 1;
  while (own.some(({ id }) => id === OWN + n)) n++;
  return OWN + n;
}

/** The screen a route is, if it is one of the deck. */
export function pageOf(route: Route): string | null {
  if (route.name === 'page') return route.id;
  return route.name === SETTINGS || BUILT_IN.indexOf(route.name) >= 0 ? route.name : null;
}

export function routeOf(id: string, section: SettingsSection): Route {
  if (id === SETTINGS) return { name: 'settings', section };
  return isOwn(id) ? { name: 'page', id } : ({ name: id } as Route);
}

/** The screen before (-1) or after (1) this one, or null at the end. */
export function besides(pages: string[], id: string, step: number): string | null {
  const at = pages.indexOf(id);
  return (at >= 0 && pages[at + step]) || null;
}

/** Take the whole width: alone in their row. */
const WIDE = ['launcher.row', 'launcher.grid', 'house.summary', 'scenes'];
/** What a module looks like in a grid of its own. */
const VARIANTS: Record<string, string> = {
  clock: 'large',
  weather: 'detailed',
  'ha.status': 'chips',
  'house.summary': 'grid',
  scenes: 'pills',
  'launcher.row': 'tiles',
  'launcher.grid': 'tiles',
};
/** Those that can go in a screen of modules, in the order they are offered. */
export const MODULES = Object.keys(VARIANTS);

/** The layout of a screen of modules: rows of up to `columns`, the wide ones alone, tabs last. */
export function moduleLayout({
  modules,
  columns,
}: Pick<OwnScreen, 'modules' | 'columns'>): LayoutNode {
  const rows: LayoutNode[] = [];
  let row: LayoutNode[] = [];
  const close = () => {
    if (row.length) rows.push({ type: 'grid', columns, gap: 'lg', children: row });
    row = [];
  };
  for (const name of modules) {
    if (MODULES.indexOf(name) < 0) continue;
    const node = { widget: name, variant: VARIANTS[name] };
    if (WIDE.indexOf(name) >= 0) {
      close();
      rows.push(node);
    } else {
      row.push(node);
      if (row.length >= columns) close();
    }
  }
  close();
  return {
    type: 'column',
    padding: 'safe',
    gap: 'lg',
    children: rows.concat({ type: 'spacer' }, { widget: 'keyhints', variant: 'bar' }),
  };
}

export interface DeckValue {
  pages: string[];
  current: string;
  name(id: string): string;
  go(id: string): void;
}

/** The screens around the one drawn. Null on screens that are not part of it. */
export const DeckContext = createContext<DeckValue | null>(null);
