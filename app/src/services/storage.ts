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

export function writeJson(name: string, value: unknown): void {
  try {
    localStorage.setItem(keyFor(name), JSON.stringify(value));
  } catch (error) {
    console.warn(`Could not store "${name}"`, error);
  }
}
