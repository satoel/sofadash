/**
 * The few lodash functions the spatial navigation imports, so that the whole of lodash-es (about
 * 23 KB minified) stays out of the bundle. The build points `lodash-es` here (ADR-016). Each one
 * does what lodash does for the way the navigation calls it, no more.
 */

type Collection<T> = T[] | Record<string, T> | null | undefined;
type Iteratee<T, R> = (value: T, key: string, collection: unknown) => R;

function entries<T>(collection: Collection<T>): Array<[string, T]> {
  if (!collection) return [];
  if (Array.isArray(collection)) return collection.map((value, index) => [String(index), value]);
  return Object.keys(collection).map((key) => [key, collection[key]!]);
}

export const assign = Object.assign;

export function noop(): void {}

let lastId = 0;
export function uniqueId(prefix = ''): string {
  lastId += 1;
  return `${prefix}${lastId}`;
}

export function first<T>(array: T[] | null | undefined): T | undefined {
  return array && array.length ? array[0] : undefined;
}

export function filter<T>(collection: Collection<T>, predicate: Iteratee<T, unknown>): T[] {
  return entries(collection)
    .filter(([key, value]) => predicate(value, key, collection))
    .map(([, value]) => value);
}

/** Stops when the callback returns false, as lodash does. */
export function forEach<T>(collection: Collection<T>, iteratee: Iteratee<T, unknown>) {
  for (const [key, value] of entries(collection)) {
    if (iteratee(value, key, collection) === false) break;
  }
  return collection;
}

export const forOwn = forEach;

export function findKey<T>(
  object: Record<string, T> | null | undefined,
  predicate: Iteratee<T, unknown>,
): string | undefined {
  const found = entries(object).filter(([key, value]) => predicate(value, key, object))[0];
  return found && found[0];
}

export function difference<T>(array: T[] | null | undefined, values: T[]): T[] {
  return (array || []).filter((value) => values.indexOf(value) < 0);
}

/** Stable, also in Chromium 69, whose sort is not for more than 10 items. */
export function sortBy<T>(collection: Collection<T>, iteratee: (value: T) => number): T[] {
  return entries(collection)
    .map(([, value], index) => ({ value, index, rank: iteratee(value) }))
    .sort((a, b) => (a.rank < b.rank ? -1 : a.rank > b.rank ? 1 : a.index - b.index))
    .map(({ value }) => value);
}

interface Delayed<A extends unknown[]> {
  (...args: A): void;
  cancel(): void;
}

/** Trailing edge only, which is how the navigation asks for it. */
export function debounce<A extends unknown[]>(fn: (...args: A) => unknown, wait: number) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const debounced = function (this: unknown, ...args: A) {
    clearTimeout(timer);
    timer = setTimeout(() => fn.apply(this, args), wait);
  } as Delayed<A>;
  debounced.cancel = () => clearTimeout(timer);
  return debounced;
}

/** Leading edge only, which is how the navigation asks for it. */
export function throttle<A extends unknown[]>(fn: (...args: A) => unknown, wait: number) {
  let lastAt = -Infinity;
  const throttled = function (this: unknown, ...args: A) {
    const now = Date.now();
    if (now - lastAt < wait) return;
    lastAt = now;
    fn.apply(this, args);
  } as Delayed<A>;
  throttled.cancel = () => {
    lastAt = -Infinity;
  };
  return throttled;
}
