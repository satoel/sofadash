import { t, type Text } from '../i18n';
import type { AppInfo } from '../platform';

/** Color keys are shortcuts only: some remotes bury them behind another button. */
export const COLOR_KEYS = ['red', 'green', 'yellow', 'blue'] as const;
export type ColorKey = (typeof COLOR_KEYS)[number];

/** What a color key does on the home: one of SHORTCUTS, or `app:` and the id of an app. */
export type Shortcut = string;

export const SHORTCUTS: ReadonlyArray<{ id: Shortcut; title: Text }> = [
  { id: 'none', title: 'Nada' },
  { id: 'apps', title: 'Todas las apps' },
  { id: 'settings', title: 'Ajustes' },
  { id: 'input', title: 'Abrir la entrada en vivo' },
  { id: 'house', title: 'Casa' },
];

export const DEFAULT_SHORTCUTS: Record<ColorKey, Shortcut> = {
  red: 'none',
  green: 'none',
  yellow: 'apps',
  blue: 'settings',
};

const APP_PREFIX = 'app:';

export function appShortcut(appId: string): Shortcut {
  return APP_PREFIX + appId;
}

/** The app a shortcut opens, if it is one of those. */
export function appIdOf(shortcut: Shortcut): string | null {
  return shortcut.indexOf(APP_PREFIX) === 0 ? shortcut.slice(APP_PREFIX.length) : null;
}

export function shortcutTitle(shortcut: Shortcut, apps: ReadonlyArray<AppInfo>): string {
  const appId = appIdOf(shortcut);
  const app = apps.filter(({ id }) => id === appId)[0];
  if (app) return app.name;
  const known = SHORTCUTS.filter(({ id }) => id === shortcut)[0];
  return t(known ? known.title : 'App que ya no está');
}
