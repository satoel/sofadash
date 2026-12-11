import { expect, test } from '@playwright/test';
import { findOverflows } from './overflow';
import { SETUP_STEPS } from '../app/src/routes';

const LANGUAGES = ['es', 'en', 'de', 'ru', 'ja', 'zh'];
const SECTIONS = 10;

const LONG = 'Luces empotradas del living comedor y la galería';
const tile = (id: string, entities: string[], place = 'card', name = '') => ({
  id,
  entities,
  name,
  place,
});
/** A house full of things, with long names. */
const FULL = [
  tile('a', ['light.living', 'light.wall', 'switch.fan'], 'card', LONG),
  tile('b', ['climate.living']),
  tile('c', ['lock.door']),
  tile('d', ['sensor.temperature', 'sensor.humidity'], 'card', LONG),
  tile('e', ['cover.living']),
  tile('f', ['camera.door']),
  tile('g', ['sensor.temperature'], 'chip'),
  tile('h', ['binary_sensor.window'], 'chip', LONG),
];

for (const language of LANGUAGES) {
  test.describe(`every text fits in ${language}`, () => {
    test.use({ locale: language === 'es' ? 'es-AR' : language });

    const open = async (page: import('@playwright/test').Page, settings: object) => {
      await page.addInitScript(
        ([value]) => localStorage.setItem('sofadash:settings', JSON.stringify(value)),
        [{ language: { id: language }, ...settings }],
      );
      await page.goto('?fast');
    };

    for (const layout of ['rows', 'grid']) {
      test(`home, ${layout}`, async ({ page }) => {
        await open(page, {
          layout: { id: layout },
          weather: {
            city: {
              name: 'San Lorenzo de El Escorial, Madrid',
              region: '',
              latitude: 1,
              longitude: 1,
            },
          },
          homeAssistant: { tiles: FULL },
          hdmi: { names: { HDMI2: 'La consola del living' } },
        });
        await page.evaluate(() =>
          localStorage.setItem(
            'sofadash:weather',
            JSON.stringify({
              celsius: -12,
              minCelsius: -18,
              maxCelsius: -9,
              code: 96,
              cityKey: '1,1',
              at: Date.now(),
            }),
          ),
        );
        await page.reload();
        await expect(page.locator('.entity')).toHaveCount(layout === 'rows' ? 6 : 4);
        await expect(page.locator('.weather')).toBeVisible();
        await page.waitForTimeout(800);
        expect(await findOverflows(page)).toEqual([]);
      });
    }

    test('the house', async ({ page }) => {
      await open(page, { homeAssistant: { tiles: FULL }, keys: { blue: 'house' } });
      await expect(page.locator('.entity')).toHaveCount(6);
      await page.keyboard.press('4');
      await expect(page.locator('.room').first()).toBeVisible();
      const rooms = await page.locator('.room').count();
      for (let i = 0; i < rooms; i++) {
        await page.waitForTimeout(250);
        expect(await findOverflows(page)).toEqual([]);
        await page.keyboard.press('ArrowDown');
      }
    });

    test('settings', async ({ page }) => {
      test.slow();
      await open(page, { theme: { id: 'sofadash.waves' }, homeAssistant: { tiles: FULL } });
      await expect(page.locator('.entity')).toHaveCount(6);
      await page.keyboard.press('4');
      for (let i = 0; i < SECTIONS; i++) {
        await page.waitForTimeout(250);
        expect(await findOverflows(page)).toEqual([]);
        await page.keyboard.press('ArrowDown');
      }
    });

    test('first steps', async ({ page }) => {
      test.slow();
      await open(page, { setup: { done: false } });
      for (const step of SETUP_STEPS) {
        await expect(page.locator(`.screen--setup-${step}`)).toBeVisible();
        await page.waitForTimeout(250);
        expect(await findOverflows(page)).toEqual([]);
        for (let i = 0; i < 9; i++) await page.keyboard.press('ArrowDown');
        await page.keyboard.press('Enter');
        await page.waitForTimeout(200);
      }
    });
  });
}
