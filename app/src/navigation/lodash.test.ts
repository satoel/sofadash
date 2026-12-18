import { afterEach, expect, test, vi } from 'vitest';
import {
  debounce,
  difference,
  filter,
  findKey,
  first,
  forEach,
  forOwn,
  sortBy,
  throttle,
  uniqueId,
} from './lodash';

afterEach(() => vi.useRealTimers());

test('filters and finds in arrays and in objects', () => {
  const focusables = { a: { on: true }, b: { on: false }, c: { on: true } };
  expect(filter(focusables, ({ on }) => on)).toEqual([{ on: true }, { on: true }]);
  expect(filter([1, 2, 3], (n) => n > 1)).toEqual([2, 3]);
  expect(filter(null, () => true)).toEqual([]);
  expect(findKey({ left: [37], right: [39] }, (codes) => codes.includes(39))).toBe('right');
  expect(findKey({ left: [37] }, (codes) => codes.includes(40))).toBeUndefined();
  expect(first([])).toBeUndefined();
  expect(first(['x', 'y'])).toBe('x');
  expect(difference(['a', 'b', 'c'], ['b'])).toEqual(['a', 'c']);
  expect(difference(null, ['b'])).toEqual([]);
  expect(uniqueId('sn:')).not.toBe(uniqueId('sn:'));
});

test('walks keys and values, and stops on false', () => {
  const seen: string[] = [];
  forOwn({ a: 1, b: 2, c: 3 }, (value, key) => {
    seen.push(`${key}${value}`);
    return key !== 'b';
  });
  forEach(['x'], (value, key) => void seen.push(`${key}${value}`));
  expect(seen).toEqual(['a1', 'b2', '0x']);
});

test('sorts without changing the order of ties, also past 10 items', () => {
  const items = Array.from({ length: 30 }, (_, index) => ({ index, rank: index % 3 }));
  const sorted = sortBy(items, ({ rank }) => rank);
  expect(sorted.map(({ rank }) => rank)).toEqual([
    ...Array(10).fill(0),
    ...Array(10).fill(1),
    ...Array(10).fill(2),
  ]);
  expect(sorted.filter(({ rank }) => rank === 1).map(({ index }) => index)).toEqual(
    items.filter(({ rank }) => rank === 1).map(({ index }) => index),
  );
});

test('debounce runs once, after the last call, as the caller; cancel stops it', () => {
  vi.useFakeTimers();
  const owner = { calls: [] as string[] };
  const later = debounce(function (this: typeof owner, key: string) {
    this.calls.push(key);
  }, 100);
  later.call(owner, 'a');
  vi.advanceTimersByTime(50);
  later.call(owner, 'b');
  vi.advanceTimersByTime(100);
  expect(owner.calls).toEqual(['b']);
  later.call(owner, 'c');
  later.cancel();
  vi.advanceTimersByTime(200);
  expect(owner.calls).toEqual(['b']);
});

test('throttle runs the first call and drops the rest until the wait is over', () => {
  vi.useFakeTimers();
  const fn = vi.fn();
  const throttled = throttle(fn, 100);
  throttled(1);
  throttled(2);
  vi.advanceTimersByTime(100);
  throttled(3);
  throttled.cancel();
  throttled(4);
  expect(fn.mock.calls).toEqual([[1], [3], [4]]);
});
