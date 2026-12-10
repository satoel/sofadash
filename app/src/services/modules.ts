import type { AppInfo, TizenBrewModule } from '../platform';

export const TIZENBREW_ID = 'xvvl3S1bvH.TizenBrewStandalone';

/** The one TizenBrew comes with, until the user looks for the rest. */
export const DEFAULT_MODULES: TizenBrewModule[] = [
  { type: 'npm', name: '@foxreis/tizentube', title: 'TizenTube' },
];

const PREFIX = 'module:';

export function moduleId({ type, name }: TizenBrewModule): string {
  return `${PREFIX}${type}/${name}`;
}

export function isModuleId(appId: string): boolean {
  return appId.indexOf(PREFIX) === 0;
}

/** Modules look like any other app, so they can be pinned, moved and hidden like one. */
export function moduleAsApp(module: TizenBrewModule): AppInfo {
  return { id: moduleId(module), name: module.title, show: true, iconPath: null };
}
