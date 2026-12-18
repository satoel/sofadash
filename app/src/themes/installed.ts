import { readJson, tryWriteJson } from '../services/storage';
import { createStore, type Store } from '../services/store';
import type { InstalledTheme } from './install';
import { validateManifest, validateTokens } from './manifest';
import { satisfies, THEME_API } from './semver';
import { validateThemeLayouts } from '../layouts/validate';
import { validateTheme } from './validate';

const STORAGE = 'themes';

/** Stored themes are checked again: a newer Sofadash may be stricter, or the storage broken. */
function stillValid(entry: InstalledTheme): boolean {
  try {
    const { theme } = entry;
    return (
      !validateManifest(theme.manifest).length &&
      !validateTokens(theme.tokens).length &&
      !validateTheme(theme).length &&
      !validateThemeLayouts(theme.layouts).length &&
      satisfies(theme.manifest.sofadashApi, THEME_API)
    );
  } catch (error) {
    console.warn('Ignoring a stored theme', error);
    return false;
  }
}

let store: Store<InstalledTheme[]> | null = null;

/** The themes the user installed, in the order they came. Read once, when first needed. */
export function installedThemes(): Store<InstalledTheme[]> {
  if (!store) {
    const stored = readJson<InstalledTheme[]>(STORAGE, []);
    store = createStore(Array.isArray(stored) ? stored.filter(stillValid) : []);
  }
  return store;
}

/** Adds a theme, or replaces the one with its id. False if the TV has no room left for it. */
export function saveTheme(entry: InstalledTheme): boolean {
  const id = entry.theme.manifest.id;
  const list = installedThemes().get();
  const at = list.map((one) => one.theme.manifest.id).indexOf(id);
  const next = at < 0 ? [...list, entry] : list.map((one, index) => (index === at ? entry : one));
  if (!tryWriteJson(STORAGE, next)) return false;
  installedThemes().set(next);
  return true;
}

export function removeTheme(id: string): void {
  const next = installedThemes()
    .get()
    .filter((one) => one.theme.manifest.id !== id);
  tryWriteJson(STORAGE, next);
  installedThemes().set(next);
}

export function findInstalled(id: string): InstalledTheme | undefined {
  return installedThemes()
    .get()
    .filter((one) => one.theme.manifest.id === id)[0];
}

/** For tests and for "factory reset". */
export function forgetInstalledThemes(): void {
  store = null;
}
