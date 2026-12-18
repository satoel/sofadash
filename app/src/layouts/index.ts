import grid from '../../../layouts/grid.json';
import rows from '../../../layouts/rows.json';
import { installedThemes } from '../themes/installed';
import type { HomeLayout } from './types';

export type { HomeLayout } from './types';

export const defaultLayout = rows as HomeLayout;

export const layouts: ReadonlyArray<HomeLayout> = [defaultLayout, grid as HomeLayout];

/** Those that come with Sofadash, then those of the installed themes, as `theme id/layout id`. */
export function allLayouts(): HomeLayout[] {
  const extra: HomeLayout[] = [];
  for (const { theme } of installedThemes().get()) {
    for (const layout of theme.layouts || []) {
      extra.push({ ...layout, id: `${theme.manifest.id}/${layout.id}` });
    }
  }
  return layouts.concat(extra);
}

/** Null when it is gone, like the theme that brought it. */
export function layoutById(id: string): HomeLayout | null {
  return allLayouts().filter((layout) => layout.id === id)[0] || null;
}

export function findLayout(id: string): HomeLayout {
  return layoutById(id) || defaultLayout;
}
