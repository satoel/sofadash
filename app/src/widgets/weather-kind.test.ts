import { expect, test } from 'vitest';
import { conditionText } from './weather-text';
import { weatherKind } from './weather-kind';

// Every code Open-Meteo documents.
test.each([
  ['clear', [0]],
  ['partly', [1, 2]],
  ['cloudy', [3]],
  ['fog', [45, 48]],
  ['drizzle', [51, 53, 55]],
  ['rain', [61, 63, 65, 80, 81, 82]],
  ['sleet', [56, 57, 66, 67]],
  ['snow', [71, 73, 75, 77, 85, 86]],
  ['storm', [95]],
  ['hail', [96, 99]],
])('%s', (kind, codes) => {
  for (const code of codes) {
    expect(weatherKind(code)).toBe(kind);
    expect(conditionText(code)).not.toBe('');
  }
});

test('an unknown code has no picture', () => {
  expect(weatherKind(42)).toBe(null);
});
