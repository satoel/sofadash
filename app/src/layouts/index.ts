import grid from '../../../layouts/grid.json';
import rows from '../../../layouts/rows.json';
import type { HomeLayout } from './types';

export type { HomeLayout } from './types';

export const defaultLayout = rows as HomeLayout;

export const layouts: ReadonlyArray<HomeLayout> = [defaultLayout, grid as HomeLayout];

export function findLayout(id: string): HomeLayout {
  return layouts.filter((layout) => layout.id === id)[0] || defaultLayout;
}
