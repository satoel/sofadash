import { expect, test } from 'vitest';
import { clockText } from './clock-text';

test('matches the design', () => {
  expect(clockText(new Date(2026, 11, 8, 22, 41))).toEqual({
    greeting: 'Buenas noches',
    time: '22:41',
    date: 'Martes 8 de diciembre',
  });
});

test.each([
  [5, 'Buenas noches'],
  [6, 'Buen día'],
  [13, 'Buenas tardes'],
  [20, 'Buenas noches'],
])('greets at %i', (hour, greeting) => {
  expect(clockText(new Date(2026, 0, 1, hour, 5)).greeting).toBe(greeting);
});
