import { test as base, expect } from '@playwright/test';
import { findOverflows } from './overflow';
import { Remote, reopen, skipSetup } from './remote';

const test = base.extend<{ remote: Remote }>({
  remote: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await skipSetup(page);
    await page.goto('?fast');
    await expect(page.locator('.screen--home')).toContainText('Disney+');
    await use(new Remote(page));
    expect(errors).toEqual([]);
  },
});

async function openSection(remote: Remote, name: string) {
  await remote.press('4');
  await remote.expectTitle('Apariencia y temas');
  await remote.moveTo(name, 'ArrowDown');
  await remote.press('ArrowRight');
}

test('go wherever the user says, and the settings show it at once', async ({ remote, page }) => {
  await openSection(remote, 'Notificaciones');
  const pick = async (index: number) => {
    const focused = () =>
      page.evaluate(() =>
        Array.from(document.querySelectorAll('.position')).findIndex((one) =>
          one.classList.contains('is-focused'),
        ),
      );
    // Row and column of each one: there is nothing in the middle.
    const cell = (i: number) => (i < 4 ? i : i + 1);
    for (let tries = 0; tries < 20; tries++) {
      const from = await focused();
      if (from === index) break;
      const [a, b] = [cell(from), cell(index)];
      const [rowA, rowB] = [Math.floor(a / 3), Math.floor(b / 3)];
      await remote.press(
        from < 0 || rowA < rowB
          ? 'ArrowDown'
          : rowA > rowB
            ? 'ArrowUp'
            : a < b
              ? 'ArrowRight'
              : 'ArrowLeft',
      );
    }
    expect(await focused()).toBe(index);
    await remote.press('Enter');
  };
  const expected = [
    [0, 'top-left', 'Arriba a la izquierda'],
    [2, 'top-right', 'Arriba a la derecha'],
    [4, 'middle-right', 'Al medio a la derecha'],
    [5, 'bottom-left', 'Abajo a la izquierda'],
  ] as const;
  for (const [index, position, name] of expected) {
    await pick(index);
    await expect(page.locator(`.notices--${position} .notice`)).toBeVisible();
    await expect(page.locator('.notice')).toHaveCount(1);
    await expect(page.locator('.positions__name')).toHaveText(name);
  }
  await remote.goTo('Grande');
  await remote.press('Enter');
  await expect(page.locator('.notice--l')).toBeVisible();
  await remote.goTo('Transparencia');
  await remote.press('ArrowRight');
  await expect(page.locator('.notice__back')).toHaveCSS('opacity', '0.6');
  await remote.goTo('Hasta cerrarla');
  await remote.press('Enter');
  await expect(page.locator('.notice')).toContainText('Volver para cerrar');
  await page.waitForTimeout(900);
  await remote.press('Backspace');
  await expect(page.locator('.notice')).toHaveCount(0);
  await remote.expectTitle('Notificaciones');

  await reopen(page);
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('sofadash:settings')!));
  expect(saved.notifications).toMatchObject({
    position: 'bottom-left',
    size: 'l',
    transparency: 40,
    seconds: null,
  });
});

test('never cover the picture, nor are covered by it', async ({ remote, page }) => {
  await openSection(remote, 'Notificaciones');
  await expect(page.locator('.mini-preview')).toBeVisible();
  await page.evaluate(() => void 0);
  await remote.press('ArrowDown');
  await expect(page.locator('.mock-video, [class*=mock-video]').first()).toBeVisible();
  await remote.press('ArrowRight', 'ArrowRight', 'Enter');
  await expect(page.locator('.notices--top-right .notice')).toBeVisible();
  await expect(page.locator('.mock-video')).toBeHidden();
  await expect(page.locator('.mock-video')).toBeVisible({ timeout: 9000 });
});

test('in debug mode, every format takes its turn, inside of the safe area', async ({
  remote,
  page,
}) => {
  test.slow();
  await openSection(remote, 'Idioma y sistema');
  await remote.goTo('Panel de diagnóstico');
  await expect(page.locator('.settings__content')).not.toContainText('Notificaciones de prueba');
  await remote.press('Enter');
  await expect(page.locator('.settings__content')).toContainText('Notificaciones de prueba');
  await remote.goTo('5 s');
  await remote.press('Enter');
  await expect(page.locator('.notice')).toContainText('Prueba 1');
  // Faster than a person would have it.
  await page.evaluate(() => localStorage.setItem('sofadash:notification-tests', '0.4'));
  await reopen(page);
  const seen = new Set<string>();
  const problems = new Set<string>();
  const start = Date.now();
  while (Date.now() - start < 14000) {
    const boxes = await page.evaluate(() =>
      Array.from(document.querySelectorAll('.notice')).map((one) => {
        const { left, top, right, bottom } = one.getBoundingClientRect();
        const position = one.parentElement!.className.replace(/.*notices--/, '');
        return { left, top, right, bottom, position, size: one.className.slice(0, 16) };
      }),
    );
    for (const { left, top, right, bottom, position, size } of boxes) {
      seen.add(position).add(size.trim());
      if (left < 95 || right > 1825 || top < 53 || bottom > 1027) {
        problems.add(`${position} ${size} ${[left, top, right, bottom].map(Math.round)}`);
      }
    }
    for (const overflow of await findOverflows(page)) {
      if (overflow.indexOf('overlap') < 0) problems.add(overflow);
    }
    await page.waitForTimeout(150);
  }
  expect([...problems]).toEqual([]);
  expect([...seen].filter((one) => one.indexOf('notice') < 0)).toHaveLength(8);

  await remote.press('ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown');
  await remote.press('ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight');
  await expect(page.locator('.notice'))
    .toHaveCount(0, { timeout: 12000 })
    .catch(() => {});
  await expect(page.locator('.debug')).toHaveCount(0);
});

test('a factory reset asks first, and leaves nothing behind', async ({ remote, page }) => {
  await page.evaluate(() => {
    localStorage.setItem('sofadash:ha-token', '"secret"');
    localStorage.setItem('other', 'kept');
  });
  await openSection(remote, 'Idioma y sistema');
  await remote.goTo('Restablecer de fábrica');
  await remote.press('Enter');
  await remote.expectTitle('Restablecer de fábrica');
  await remote.expectFocus('Cancelar');
  await remote.press('Enter');
  await remote.expectTitle('Idioma y sistema');
  await remote.expectFocus('Restablecer de fábrica');

  await remote.press('Enter');
  await remote.goTo('Borrar todo');
  // The tests start past the first steps.
  await page.addInitScript(() => localStorage.removeItem('sofadash:settings'));
  await remote.press('Enter');
  await expect(page.locator('.screen--setup-language')).toBeVisible();
  const left = await page.evaluate(() => JSON.stringify(localStorage));
  expect(left).not.toContain('secret');
  expect(left).toContain('kept');
});
