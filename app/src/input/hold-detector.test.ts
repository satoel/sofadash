import { expect, test } from 'vitest';
import { createHoldDetector } from './hold-detector';

test('a short press is only a press', () => {
  const keys = createHoldDetector();
  expect(keys.down('blue', 0)).toBe('press');
  keys.up();
  expect(keys.down('blue', 100)).toBe('press');
});

test('repeats turn into a single hold', () => {
  const keys = createHoldDetector();
  keys.down('blue', 0);
  expect(keys.down('blue', 500)).toBe(null);
  expect(keys.down('blue', 900)).toBe('hold');
  expect(keys.down('blue', 1000)).toBe(null);
});

test('another key, or a long gap without keyup, starts over', () => {
  const keys = createHoldDetector();
  keys.down('blue', 0);
  expect(keys.down('red', 100)).toBe('press');
  expect(keys.down('red', 2000)).toBe('press');
});
