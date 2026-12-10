import { expect, test } from 'vitest';
import { clockText } from './clock-text';

test('matches the design', () => {
  expect(clockText(new Date(2026, 11, 8, 22, 41), '24h')).toEqual({
    greeting: 'Buenas noches',
    time: '22:41',
    period: '',
    date: 'Martes 8 de diciembre',
  });
});

test.each([
  [5, 'Buenas noches'],
  [6, 'Buen día'],
  [13, 'Buenas tardes'],
  [20, 'Buenas noches'],
])('greets at %i', (hour, greeting) => {
  expect(clockText(new Date(2026, 0, 1, hour, 5), '24h').greeting).toBe(greeting);
});

test.each([
  [0, '12:05', 'AM'],
  [9, '9:05', 'AM'],
  [12, '12:05', 'PM'],
  [22, '10:05', 'PM'],
])('hour %i on a 12-hour clock', (hour, time, period) => {
  expect(clockText(new Date(2026, 0, 1, hour, 5), '12h')).toMatchObject({ time, period });
});
