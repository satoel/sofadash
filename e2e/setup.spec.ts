import { expect, test } from '@playwright/test';
import { Remote, reopen } from './remote';

const START = '?fast&no-house';

test('the first start goes through every step, and only the first one', async ({ page }) => {
  const remote = new Remote(page);
  await page.goto(START);
  await remote.expectTitle('Elegí el idioma');
  await remote.press('ArrowDown');
  await remote.moveTo('Deutsch', 'ArrowRight');
  await remote.press('Enter');
  await remote.expectTitle('Wähle deine Sprache');
  await expect(remote.focused()).toContainText('Deutsch');

  const titles = [
    'Wo bist du?',
    'Wie zeigst du Uhrzeit und Temperatur an?',
    'Wähle ein Design',
    'Wie soll der Start aussehen?',
    'Deine HDMI-Eingänge',
    'Nutzt du Home Assistant?',
  ];
  for (const title of titles) {
    await remote.press(...Array(6).fill('ArrowDown'));
    await remote.moveTo('Weiter', 'ArrowRight');
    await remote.press('Enter');
    await remote.expectTitle(title);
    await expect(remote.focused()).toHaveCount(1);
    await expect(remote.focused()).toBeInViewport({ ratio: 0.99 });
    if (title === 'Wähle ein Design') {
      await remote.moveTo('Mitternacht', 'ArrowRight');
      await remote.press('Enter');
    }
  }
  await remote.press('Backspace');
  await remote.expectTitle('Deine HDMI-Eingänge');
  await remote.press(...Array(6).fill('ArrowDown'));
  await remote.moveTo('Weiter', 'ArrowRight');
  await remote.press('Enter', ...Array(6).fill('ArrowDown'));
  await remote.moveTo('Los geht’s', 'ArrowRight');
  await remote.press('Enter');

  await expect(page.locator('.screen--home')).toContainText('Alle Apps');
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(11, 16, 32)');
  await reopen(page);
  await expect(page.locator('.screen--home')).toContainText('Alle Apps');
});

test('the first steps can be skipped, and gone through again', async ({ page }) => {
  const remote = new Remote(page);
  await page.goto(START);
  await remote.press(...Array(4).fill('ArrowDown'));
  await remote.moveTo('Omitir todo', 'ArrowRight');
  await remote.press('Enter');
  await expect(page.locator('.screen--home')).toContainText('Todas las apps');
  await reopen(page);
  await expect(page.locator('.screen--home')).toContainText('Todas las apps');
  await remote.moveTo('Ajustes', 'ArrowDown');
  await remote.press('Enter');
  await remote.moveTo('Idioma y sistema', 'ArrowDown');
  await remote.press('ArrowRight');
  await remote.moveTo('Repetir la configuración', 'ArrowDown');
  await remote.press('Enter');
  await remote.expectTitle('Elegí el idioma');
});

test('Down gets to Next from every key of the keyboard', async ({ page }) => {
  test.slow();
  const remote = new Remote(page);
  await page.goto(START);
  await remote.press(...Array(6).fill('ArrowDown'), 'Enter');
  await remote.expectTitle('¿Dónde estás?');
  for (let column = 0; column < 7; column++) {
    await remote.press(...Array(column).fill('ArrowRight'), ...Array(8).fill('ArrowDown'));
    await remote.expectFocus('Siguiente');
    await remote.press('ArrowRight', 'Enter', 'ArrowDown');
    await remote.press(...Array(6).fill('ArrowDown'), 'Enter');
    await remote.expectTitle('¿Dónde estás?');
  }
});

test('linking from the first steps comes back to them', async ({ page }) => {
  const remote = new Remote(page);
  await page.goto(START);
  for (let step = 1; step < 7; step++) {
    await remote.press(...Array(6).fill('ArrowDown'));
    await remote.moveTo('Siguiente', 'ArrowRight');
    await remote.press('Enter');
  }
  await remote.expectFocus('Vincular Home Assistant');
  await remote.press('Enter');
  await remote.expectTitle('Conectá tu Home Assistant');
  await remote.press('Backspace');
  await remote.expectTitle('¿Usás Home Assistant?');
});

for (const locale of ['ru-RU', 'ja-JP', 'zh-CN', 'de-DE', 'en-US']) {
  test.describe(locale, () => {
    test.use({ locale });
    test('the menu of Settings fits', async ({ page }) => {
      const remote = new Remote(page);
      await page.goto(START);
      await page.evaluate(
        (id) => localStorage.setItem('sofadash:settings', JSON.stringify({ language: { id } })),
        locale.slice(0, 2),
      );
      await reopen(page);
      await expect(page.locator('.launcher__strip .card').nth(2)).toBeVisible();
      await remote.press('4');
      const items = page.locator('.settings__section');
      await expect(items).toHaveCount(9);
      for (const item of await items.all()) {
        // One line each.
        expect((await item.boundingBox())!.height).toBeLessThan(80);
        await remote.press('ArrowDown');
        const overflow = await page.evaluate(() => document.getElementById('app')!.scrollHeight);
        expect(overflow).toBe(1080);
      }
    });
  });
}
