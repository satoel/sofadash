import { expect, test } from 'vitest';
import { sourceName } from './source-names';

const source = (editName: string) => ({
  id: 'HDMI2',
  type: 'HDMI',
  number: 2,
  editName,
  hasSignal: true,
  reported: '',
});

test.each([
  ['', 'HDMI 2'],
  ['HDMI 2', 'HDMI 2'],
  ['HDMI-1', 'HDMI 2'],
  ['Unknown device', 'HDMI 2'],
  ['Dispositivo desconocido', 'HDMI 2'],
  ['PlayStation 5', 'PlayStation 5'],
])('a TV name of "%s" shows as %s', (editName, shown) => {
  expect(sourceName(source(editName), {})).toBe(shown);
});

test('the name the user chose wins', () => {
  expect(sourceName(source('PlayStation 5'), { HDMI2: 'PS5' })).toBe('PS5');
});
