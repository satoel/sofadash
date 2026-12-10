import { expect, test } from 'vitest';
import { didRing } from './doorbell';

const at = (state: string) => ({ state, attributes: {} });
const button = (before: string, after: string) => didRing('binary_sensor.a', at(before), at(after));
const event = (before: string, after: string) => didRing('event.a', at(before), at(after));

test('rings when pressed, and not when let go or when coming back', () => {
  expect(button('off', 'on')).toBe(true);
  expect(button('on', 'off')).toBe(false);
  expect(button('on', 'on')).toBe(false);
  expect(button('unavailable', 'on')).toBe(false);
  expect(event('2026-01-01', '2026-01-02')).toBe(true);
  expect(event('unknown', '2026-01-02')).toBe(true);
  expect(event('unavailable', '2026-01-02')).toBe(false);
  expect(didRing('event.a', undefined, at('2026-01-02'))).toBe(false);
});
