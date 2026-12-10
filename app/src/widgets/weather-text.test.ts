import { expect, test } from 'vitest';
import { conditionText, degrees } from './weather-text';

test.each([
  [24.4, '24°', '76°'],
  [0, '0°', '32°'],
  [-0.4, '0°', '31°'],
  [-18, '-18°', '0°'],
])('%f celsius', (celsius, inCelsius, inFahrenheit) => {
  expect(degrees(celsius, 'celsius')).toBe(inCelsius);
  expect(degrees(celsius, 'fahrenheit')).toBe(inFahrenheit);
});

test('names the conditions', () => {
  expect([0, 3, 63, 95].map(conditionText)).toEqual(['Despejado', 'Nublado', 'Lluvia', 'Tormenta']);
  expect(conditionText(42)).toBe('');
});
