import { APP_SLUG } from '../brand';

const keyFor = (name: string) => `${APP_SLUG}:${name}`;

/** Anything unreadable counts as missing: a broken entry must not stop the app from starting. */
export function readJson<T>(name: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(keyFor(name));
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch (error) {
    console.warn(`Ignoring stored "${name}"`, error);
    return fallback;
  }
}

/** As if it had just been installed. The page has to start over after this. */
export function eraseAll(): void {
  Object.keys(localStorage)
    .filter((key) => key.indexOf(keyFor('')) === 0)
    .forEach((key) => localStorage.removeItem(key));
}

export function writeJson(name: string, value: unknown): void {
  try {
    localStorage.setItem(keyFor(name), JSON.stringify(value));
  } catch (error) {
    console.warn(`Could not store "${name}"`, error);
  }
}

/** Like writeJson, but says whether it fit: the TV's storage is not endless. */
export function tryWriteJson(name: string, value: unknown): boolean {
  try {
    localStorage.setItem(keyFor(name), JSON.stringify(value));
    return true;
  } catch (error) {
    console.warn(`Could not store "${name}"`, error);
    return false;
  }
}
