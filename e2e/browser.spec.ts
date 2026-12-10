import { test as base, expect, type Page } from '@playwright/test';
import { Remote, reopen, skipSetup } from './remote';

const test = base.extend<{ remote: Remote }>({
  remote: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await skipSetup(page);
    await page.goto('?fast&no-house');
    // The last card of the list that comes from the (mock) TV.
    await expect(page.locator('.screen--home')).toContainText('Disney+');
    await use(new Remote(page));
    expect(errors).toEqual([]);
  },
});

const tiles = (page: Page) => page.locator('.launcher .card');

async function openApps(remote: Remote) {
  await remote.moveTo('Todas las apps', 'ArrowRight');
  await remote.press('Enter');
  await remote.expectTitle('Todas las apps');
}

async function openSettings(remote: Remote) {
  await remote.moveTo('Ajustes', 'ArrowDown');
  await remote.press('Enter');
  await remote.expectTitle('Apariencia y temas');
}

/** Themes and layouts are in the same section: first the former, under them the latter. */
async function pickGrid(remote: Remote) {
  await openSettings(remote);
  await remote.press('ArrowRight');
  await remote.moveTo('Filas', 'ArrowDown');
  await remote.moveTo('Grilla', 'ArrowRight');
  await remote.press('Enter');
}

test('every screen takes the focus, and gives it back to the card that opened it', async ({
  remote,
}) => {
  for (let visit = 0; visit < 3; visit++) {
    await openApps(remote);
    await expect(remote.focused()).toHaveCount(1);
    await remote.press('ArrowDown', 'Backspace');
    await remote.expectFocus('Todas las apps');
  }
  await openSettings(remote);
  await expect(remote.focused()).toHaveCount(1);
  await remote.press('Backspace');
  await remote.expectFocus('Ajustes');
});

test('the focused card stays in view when the rest of the row shows up', async ({ remote }) => {
  await remote.expectFocus('Todas las apps');
  await expect(remote.focused()).toBeInViewport({ ratio: 1 });
});

test('reopens on the card that had the focus', async ({ remote, page }) => {
  await remote.moveTo('Jellyfin', 'ArrowLeft');
  await reopen(page);
  await remote.expectFocus('Jellyfin');
});

test('everything is within reach without color keys', async ({ remote }) => {
  await openSettings(remote);
  await remote.moveTo('Idioma y sistema', 'ArrowDown');
  await remote.expectTitle('Idioma y sistema');
  await remote.press('ArrowRight');
  await remote.expectFocus('Español');
  await remote.moveTo('Panel de diagnóstico', 'ArrowDown');
  await remote.press('ArrowLeft');
  await remote.expectFocus('Idioma y sistema');
});

test('a long Back goes up one level only', async ({ remote, page }) => {
  const logs: string[] = [];
  page.on('console', (message) => logs.push(message.text()));
  await openApps(remote);
  await remote.hold('Backspace');
  await remote.expectFocus('Todas las apps');
  expect(logs).not.toContain('[mock] exit');
});

test('OK opens an app once, on release; holding it opens its menu instead', async ({
  remote,
  page,
}) => {
  const launches: string[] = [];
  page.on('console', (message) => {
    if (message.text().indexOf('launch') >= 0) launches.push(message.text());
  });
  await remote.moveTo('Moonlight', 'ArrowLeft');
  await remote.hold('Enter');
  await remote.expectTitle('Moonlight');
  await remote.expectFocus('Abrir');
  expect(launches).toEqual([]);
  await remote.press('Backspace');
  await remote.expectFocus('Moonlight');
  await remote.press('Enter');
  await expect.poll(() => launches.length).toBe(1);
});

test('a key held into a new screen does not press anything there', async ({ remote }) => {
  await remote.moveTo('Todas las apps', 'ArrowRight');
  await remote.hold('Enter');
  await remote.expectTitle('Todas las apps');
});

test('a menu never opens on the risky option picked last time', async ({ remote }) => {
  await openApps(remote);
  await remote.hold('Enter');
  await remote.moveTo('Ocultar', 'ArrowDown');
  await remote.press('Enter');
  await remote.expectTitle('Todas las apps');
  await remote.expectFocus('App');
  await remote.hold('Enter');
  await remote.expectFocus('Abrir');
});

test('pins and moves an app for good', async ({ remote, page }) => {
  await remote.moveTo('Moonlight', 'ArrowLeft');
  await remote.hold('Enter');
  await remote.moveTo('Mover a la derecha', 'ArrowDown');
  await remote.press('Enter', 'Backspace');
  await expect(tiles(page).nth(2)).toContainText('Moonlight');
  await reopen(page);
  await expect(tiles(page).nth(2)).toContainText('Moonlight');
});

test('a hidden app can be brought back', async ({ remote, page }) => {
  await openApps(remote);
  const name = await remote.focused().innerText();
  await remote.hold('Enter');
  await remote.moveTo('Ocultar', 'ArrowDown');
  await remote.press('Enter');
  await expect(page.locator('.apps')).toContainText('Mostrar ocultas (1)');
  // For a moment, the focus waits for the card that had it: the hidden one.
  await expect(remote.focused()).toHaveCount(1);
  await expect(page.locator('.apps').getByText(name, { exact: true })).toHaveCount(0);
  await remote.press(...Array(8).fill('ArrowDown'));
  await remote.moveTo('Mostrar ocultas', 'ArrowRight');
  await remote.press('Enter');
  await expect(page.locator('.apps').getByText(name, { exact: true })).toHaveCount(1);
});

test('the row scrolls to the last card without moving the video', async ({ remote, page }) => {
  const ids = Array.from({ length: 8 }, (_, i) => `mock.app${i}`);
  await page.evaluate(
    (pinned) =>
      localStorage.setItem('sofadash:settings', JSON.stringify({ dock: { pinned, hidden: [] } })),
    ids,
  );
  await reopen(page);
  const video = page.locator('.mock-video');
  const before = await video.boundingBox();
  await remote.press(...Array(12).fill('ArrowRight'));
  await remote.expectFocus('Todas las apps');
  await expect(remote.focused()).toBeInViewport({ ratio: 1 });
  expect(await video.boundingBox()).toEqual(before);
  // Every card in the row is either in full view or not at all.
  await page.waitForTimeout(400);
  const row = (await page.locator('.launcher__apps').boundingBox())!;
  for (const card of await page.locator('.launcher__strip .card').all()) {
    const { x, width } = (await card.boundingBox())!;
    const isOut = x + width <= row.x || x >= row.x + row.width;
    const isIn = x >= row.x && x + width <= row.x + row.width;
    expect(isIn || isOut).toBe(true);
    expect(isOut || x + width <= 1840).toBe(true);
  }
});

test('the apps screen scrolls to the last row', async ({ remote }) => {
  await openApps(remote);
  await remote.press(...Array(10).fill('ArrowDown'));
  await remote.page.waitForTimeout(400);
  const card = (await remote.focused().boundingBox())!;
  const viewport = (await remote.page.locator('.apps').boundingBox())!;
  expect(card.y).toBeGreaterThanOrEqual(viewport.y);
  expect(card.y + card.height).toBeLessThanOrEqual(viewport.y + viewport.height);
});

test('no key is lost, however fast they come', async ({ remote, page }) => {
  await openApps(remote);
  const cards = page.locator('.apps .card');
  const position = () =>
    cards.evaluateAll((all) => all.findIndex((card) => card.classList.contains('is-focused')));
  expect(await position()).toBe(0);
  for (const key of ['ArrowDown', 'ArrowUp']) {
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press(key);
      await page.waitForTimeout(25);
    }
    // Rows of six.
    await expect.poll(position).toBe(key === 'ArrowDown' ? 30 : 0);
  }
});

test('picking a city goes back to its setting and puts the weather on the home', async ({
  remote,
  page,
}) => {
  const reply = (body: object) => ({
    contentType: 'application/json',
    headers: { 'access-control-allow-origin': '*' },
    body: JSON.stringify(body),
  });
  const city = { name: 'Córdoba', country: 'Argentina', latitude: -31.4, longitude: -64.2 };
  const daily = { temperature_2m_max: [29], temperature_2m_min: [18] };
  await page.route(/geocoding-api\.open-meteo\.com/, (r) => r.fulfill(reply({ results: [city] })));
  await page.route(/\/\/api\.open-meteo\.com/, (r) =>
    r.fulfill(reply({ current: { temperature_2m: 24, weather_code: 0 }, daily })),
  );

  await openSettings(remote);
  await remote.moveTo('Reloj y clima', 'ArrowDown');
  await remote.press('ArrowRight');
  await remote.moveTo('Ciudad', 'ArrowDown');
  await remote.press('Enter');
  await remote.expectTitle('Elegí tu ciudad');
  await remote.press('Enter', 'ArrowRight', 'Enter');
  await expect(page.locator('.typing__side')).toContainText('Córdoba');
  await remote.moveTo('Córdoba', 'ArrowRight');
  await remote.press('Enter');
  await remote.expectTitle('Reloj y clima');
  await remote.expectFocus('Córdoba');
  await remote.press('Backspace');
  await expect(page.locator('.weather')).toContainText('24°C');
  await expect(page.locator('.sky--clear .sky__sun')).toBeVisible();
});

test('names an input', async ({ remote, page }) => {
  await remote.moveTo('HDMI 2', 'ArrowUp');
  await remote.hold('Enter');
  await remote.expectFocus('PlayStation');
  await remote.press('Enter', 'Backspace');
  await expect(tiles(page).first()).toContainText('PlayStation');
});

test('the arrow combo toggles the debug panel', async ({ remote, page }) => {
  const combo = ['Up', 'Up', 'Down', 'Down', 'Left', 'Right', 'Left', 'Right'].map(
    (arrow) => `Arrow${arrow}`,
  );
  await remote.press(...combo);
  await expect(page.locator('.debug')).toContainText('Versión');
  await remote.press(...combo);
  await expect(page.locator('.debug')).toHaveCount(0);
});

test('going into a section of Settings lands on its first card', async ({ remote }) => {
  await openSettings(remote);
  await remote.press('ArrowRight');
  await remote.expectFocus('Sofadash');
  await remote.press('ArrowLeft');
  await remote.expectFocus('Apariencia y temas');
});

test('changes theme on the spot, for good, and without touching the layout', async ({
  remote,
  page,
}) => {
  await openSettings(remote);
  await remote.press('ArrowRight');
  await remote.press('ArrowDown');
  await remote.moveTo('Contraste', 'ArrowRight');
  await remote.press('Enter');
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
  await remote.expectFocus('Contraste');
  await remote.press('Backspace');
  await expect(page.locator('.launcher__strip')).toBeVisible();
  await expect(page.locator('.clock__date')).toHaveCSS('font-weight', '600');
  await reopen(page);
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(0, 0, 0)');
});

test('changes layout without touching the theme', async ({ remote, page }) => {
  await pickGrid(remote);
  await remote.expectFocus('Grilla');
  await remote.press('Backspace');
  await remote.expectFocus('Ajustes');
  await expect(page.locator('.launcher-grid')).toBeVisible();
  await expect(page.locator('html')).toHaveCSS('background-color', 'rgb(11, 12, 14)');
  await reopen(page);
  await expect(page.locator('.launcher-grid')).toBeVisible();
});

test('every card of the grid is within reach and in full view', async ({ remote, page }) => {
  const ids = Array.from({ length: 15 }, (_, i) => `mock.app${i}`);
  await page.evaluate(
    (pinned) =>
      localStorage.setItem(
        'sofadash:settings',
        JSON.stringify({ dock: { pinned, hidden: [] }, layout: { id: 'grid' } }),
      ),
    ids,
  );
  await reopen(page);
  await expect(page.locator('.launcher-grid')).toBeVisible();
  await remote.expectFocus('Todas las apps');
  const video = page.locator('.mock-video');
  const before = await video.boundingBox();
  for (let i = 0; i < 8; i++) {
    await page.waitForTimeout(300);
    await expect(remote.focused()).toBeInViewport({ ratio: 1 });
    await remote.press('ArrowUp');
  }
  await remote.moveTo('HDMI 2', 'ArrowLeft');
  expect(await video.boundingBox()).toEqual(before);
  await remote.press('ArrowRight');
  await expect(remote.focused()).not.toContainText('HDMI 2');
  await remote.moveTo('Todas las apps', 'ArrowDown');
  await page.waitForTimeout(1000);
  await remote.press('ArrowDown');
  await remote.expectFocus('Ajustes');
});

test('the accent picked for a theme is remembered', async ({ remote, page }) => {
  await openSettings(remote);
  const accent = () =>
    page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--color-accent').trim(),
    );
  await remote.press('ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowRight');
  await remote.press('Enter');
  const chosen = await accent();
  expect(chosen).not.toBe('#F5B95B');
  await reopen(page);
  expect(await accent()).toBe(chosen);
});

test('the other combo goes back to the default looks', async ({ remote, page }) => {
  await pickGrid(remote);
  await remote.press('Backspace');
  await expect(page.locator('.launcher-grid')).toBeVisible();
  const combo = ['Down', 'Down', 'Up', 'Up', 'Right', 'Left', 'Right', 'Left'];
  await remote.press(...combo.map((arrow) => `Arrow${arrow}`));
  await expect(page.locator('.launcher-grid')).toHaveCount(0);
  await expect(page.locator('.launcher__strip')).toBeVisible();
  await expect(remote.focused()).toHaveCount(1);
});

test('a TizenBrew module opens and can be pinned like an app', async ({ remote, page }) => {
  const logs: string[] = [];
  page.on('console', (message) => logs.push(message.text()));
  await openSettings(remote);
  await remote.moveTo('Módulos de TizenBrew', 'ArrowDown');
  await remote.press('ArrowRight');
  await remote.expectFocus('TizenTube');
  await remote.moveTo('Buscar módulos', 'ArrowDown');
  await remote.press('Enter');
  await expect(page.locator('.settings__content')).toContainText('Módulo de ejemplo');
  await remote.press('Backspace');
  await remote.press('ArrowUp');
  await remote.moveTo('TizenTube', 'ArrowLeft');
  await remote.press('Enter');
  await expect.poll(() => logs.join()).toContain('[mock] launch module @foxreis/tizentube');
});

test('a color key does what the user picked', async ({ remote, page }) => {
  const logs: string[] = [];
  page.on('console', (message) => logs.push(message.text()));
  await openSettings(remote);
  await remote.moveTo('Teclas de colores', 'ArrowDown');
  await remote.press('ArrowRight');
  await remote.expectFocus('Roja');
  await remote.press('Enter');
  await remote.expectTitle('Tecla roja');
  await remote.moveTo('Abrir la entrada', 'ArrowDown');
  await remote.press('ArrowDown', 'ArrowDown', 'ArrowDown');
  await page.waitForTimeout(300);
  await expect(remote.focused()).toBeInViewport({ ratio: 0.99 });
  const app = (await remote.focused().innerText()).trim();
  await remote.press('Enter');
  await remote.expectTitle('Teclas de colores');
  await remote.expectFocus(app);
  await remote.press('Backspace', '1');
  await expect.poll(() => logs.join()).toContain('[mock] launch mock.app');
});

test('a theme with a moving picture can be stopped, or left plain', async ({ remote, page }) => {
  await openSettings(remote);
  await expect(page.locator('.backdrop')).toHaveCount(0);
  await remote.press('ArrowRight', 'ArrowDown');
  await remote.moveTo('Campo', 'ArrowRight');
  await remote.press('Enter');
  const layers = page.locator('.backdrop__layer');
  await expect(layers).toHaveCount(8);
  const broken = await layers.evaluateAll(
    (all) => all.filter((img) => !(img as HTMLImageElement).naturalWidth).length,
  );
  expect(broken).toBe(0);
  const animations = () =>
    layers.evaluateAll(
      (all) => all.filter((l) => getComputedStyle(l).animationName !== 'none').length,
    );
  expect(await animations()).toBe(7);
  await remote.press('ArrowDown');
  await remote.moveTo('Quieto', 'ArrowLeft');
  await remote.press('Enter');
  expect(await animations()).toBe(0);
  await remote.moveTo('Liso', 'ArrowRight');
  await remote.press('Enter');
  await expect(layers).toHaveCount(0);
});
