import { afterEach, expect, test } from 'vitest';
import { de } from './de';
import { en } from './en';
import { ja } from './ja';
import { ru } from './ru';
import { zh } from './zh';
import { dateText } from './dates';
import { preferredLanguage, setLanguage, t, tName, type Text, trail } from '.';

afterEach(() => setLanguage('es'));

const holes = (text: string) => (text.match(/\{\w+\}/g) || []).sort().join();

test.each(Object.entries({ en, de, ru, ja, zh }))(
  '%s says everything, with the same data',
  (_id, all) => {
    for (const text of Object.keys(all) as Text[]) {
      expect(all[text]).not.toBe('');
      expect(holes(all[text])).toBe(holes(text));
    }
  },
);

test('fills in the data', () => {
  expect(t('Paso {n} de {total}', { n: 2, total: 7 })).toBe('Paso 2 de 7');
  setLanguage('en');
  expect(t('Paso {n} de {total}', { n: 2, total: 7 })).toBe('Step 2 of 7');
  expect(trail('Inicio', 'Ajustes', 'Home Assistant')).toBe('Home / Settings / Home Assistant');
  expect(tName('Un tema de la comunidad')).toBe('Un tema de la comunidad');
});

test.each([
  ['es', 'Jueves 10 de diciembre'],
  ['en', 'Thursday, December 10'],
  ['de', 'Donnerstag, 10. Dezember'],
  ['ru', 'Четверг, 10 декабря'],
  ['ja', '12月10日(木)'],
  ['zh', '12月10日 星期四'],
] as const)('writes the date in %s', (language, text) => {
  setLanguage(language);
  expect(dateText(new Date(2026, 11, 10))).toBe(text);
});

test('picks the language of the TV, or English', () => {
  expect(preferredLanguage('es-AR')).toBe('es');
  expect(preferredLanguage('zh-TW')).toBe('zh');
  expect(preferredLanguage('fr-FR')).toBe('en');
});
