import { test as base, expect, type Page } from '@playwright/test';
import { installFakeTv } from './fake-tv';
import { Remote, reopen, skipSetup } from './remote';

const BACK = 10009;

// The bundle that goes into the .wgt.
const test = base.extend<{ remote: Remote }>({
  remote: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await installFakeTv(page);
    await skipSetup(page);
    await page.goto('?tv');
    await expect(page.locator('.screen--home')).toContainText('Moonlight');
    await expect(page.locator('.source')).toContainText('En vivo');
    await use(new Remote(page));
    expect(errors).toEqual([]);
  },
});

const isMuted = (page: Page) => page.evaluate(() => window.tv.muted);
const calls = (page: Page) => page.evaluate(() => window.tv.calls);

async function pressBack(page: Page) {
  await page.evaluate((keyCode) => {
    window.dispatchEvent(new KeyboardEvent('keydown', { keyCode }));
    window.dispatchEvent(new KeyboardEvent('keyup', { keyCode }));
  }, BACK);
}

async function openHdmiSettings(remote: Remote) {
  await remote.moveTo('Ajustes', 'ArrowDown');
  await remote.press('Enter');
  await expect(remote.page.locator('h1')).not.toHaveText(/:/);
  await remote.press('ArrowLeft');
  await remote.moveTo('Entradas HDMI', 'ArrowDown');
  await remote.expectTitle('Entradas HDMI');
}

test('the input is heard only while its card has the focus', async ({ remote, page }) => {
  await remote.moveTo('Moonlight', 'ArrowLeft');
  expect(await isMuted(page)).toBe(true);
  await remote.moveTo('HDMI 2', 'ArrowUp');
  await expect.poll(() => isMuted(page)).toBe(false);
  await remote.press('ArrowDown');
  expect(await isMuted(page)).toBe(true);
});

test.describe('the sound comes back when', () => {
  test.beforeEach(async ({ remote, page }) => {
    await remote.moveTo('Moonlight', 'ArrowLeft');
    expect(await isMuted(page)).toBe(true);
  });

  test('an app opens', async ({ remote, page }) => {
    await remote.press('Enter');
    await expect.poll(() => calls(page)).toContain('launch "MoonLightS.MoonlightWasm"');
    expect(await isMuted(page)).toBe(false);
  });

  test('the app goes to the background', async ({ page }) => {
    await page.evaluate(() => window.tv.setVisible(false));
    expect(await isMuted(page)).toBe(false);
  });

  test('the app closes', async ({ page }) => {
    await pressBack(page);
    expect(await isMuted(page)).toBe(false);
    expect(await calls(page)).toContain('exit');
  });
});

test('the input goes on playing, in small and silent, on the other screens', async ({
  remote,
  page,
}) => {
  await remote.moveTo('Todas las apps', 'ArrowRight');
  await page.evaluate(() => (window.tv.calls = []));
  await remote.press('Enter');
  await remote.expectTitle('Todas las apps');
  const small = 'show ["1584px","54px","240px","135px"] "MAIN"';
  await expect.poll(async () => (await calls(page)).join()).toContain(small);
  expect((await calls(page)).join()).not.toContain('hide');
  expect(await isMuted(page)).toBe(true);
});

test('the floating picture can be turned off, and that is remembered', async ({ remote, page }) => {
  await openHdmiSettings(remote);
  await remote.press('ArrowRight');
  await expect(page.locator('.mini-preview')).toHaveCount(1);
  await remote.moveTo('Imagen en vivo', 'ArrowDown');
  await remote.moveTo('Imagen flotante', 'ArrowRight');
  await page.evaluate(() => (window.tv.calls = []));
  await remote.press('Enter');
  await expect(page.locator('.mini-preview')).toHaveCount(0);
  await expect.poll(async () => (await calls(page)).join()).toContain('hide');
  expect(await isMuted(page)).toBe(false);
  await pressBack(page);
  await expect(page.locator('.source')).toContainText('En vivo');
  await expect.poll(async () => (await calls(page)).join()).toContain('"416px","234px"');
  await reopen(page);
  await expect(page.locator('.source')).toContainText('En vivo');
  await openHdmiSettings(remote);
  await expect(page.locator('.mini-preview')).toHaveCount(0);
});

test('the sound of the input can be left always on', async ({ remote, page }) => {
  await openHdmiSettings(remote);
  await remote.press('ArrowRight');
  await remote.moveTo('Al enfocar', 'ArrowDown');
  await remote.moveTo('Siempre', 'ArrowRight');
  expect(await isMuted(page)).toBe(true);
  await remote.press('Enter');
  expect(await isMuted(page)).toBe(false);
  await pressBack(page);
  await remote.expectFocus('Ajustes');
  await remote.press('ArrowUp');
  await remote.expectFocus('Todas las apps');
  expect(await isMuted(page)).toBe(false);
});

test('an input opens full screen behind a see-through page, and Back returns', async ({
  remote,
  page,
}) => {
  await remote.moveTo('HDMI 2', 'ArrowUp');
  await remote.press('Enter');
  const fullScreen = 'show ["0px","0px","1920px","1080px"] "MAIN" "BEHIND"';
  await expect.poll(() => calls(page)).toContain(fullScreen);
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  expect(await isMuted(page)).toBe(false);

  await page.evaluate(() => (window.tv.calls = []));
  await pressBack(page);
  await remote.expectFocus('HDMI 2');
  await expect(page.locator('body')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await expect.poll(async () => (await calls(page)).join('\n')).toContain('"416px","234px"');
});

test('an input that loses its signal shrinks, and grows back', async ({ remote, page }) => {
  await remote.moveTo('HDMI 2', 'ArrowUp');
  // Not its bounding box, which the focus scales.
  const width = () =>
    page
      .locator('.launcher .card')
      .first()
      .evaluate((card) => (card as HTMLElement).offsetWidth);
  expect(await width()).toBe(436);
  const refresh = (signal: boolean) =>
    page.evaluate((value) => {
      window.tv.signal = value;
      window.tv.setVisible(false);
      window.tv.setVisible(true);
    }, signal);
  await refresh(false);
  await expect.poll(width).toBe(264);
  await expect(page.locator('.screen--home')).toContainText('Sin señal');
  expect(await isMuted(page)).toBe(false);
  await refresh(true);
  await expect.poll(width).toBe(436);
});

test('the next start draws the saved apps and inputs before asking the TV', async ({
  remote,
  page,
}) => {
  await remote.moveTo('Moonlight', 'ArrowLeft');
  await page.addInitScript(() => {
    const { tizen } = window as unknown as { tizen: Record<string, Record<string, unknown>> };
    tizen.application!.getAppsInfo = () => {};
    tizen.systeminfo!.getPropertyValue = () => {};
  });
  await reopen(page);
  await remote.expectFocus('Moonlight');
  await expect(page.locator('.screen--home')).toContainText('HDMI 2');
});

test('the grid shows the picture at its own size', async ({ remote, page }) => {
  await page.evaluate(() =>
    localStorage.setItem('sofadash:settings', JSON.stringify({ layout: { id: 'grid' } })),
  );
  await reopen(page);
  await expect(page.locator('.launcher-grid .source')).toContainText('En vivo');
  await expect.poll(async () => (await calls(page)).join()).toContain('"624px","351px"');
  await remote.moveTo('HDMI 2', 'ArrowLeft');
  await expect.poll(() => isMuted(page)).toBe(false);
});

test('a module opens through TizenBrew, with the sound back on', async ({ remote, page }) => {
  await remote.moveTo('TizenTube', 'ArrowLeft');
  await remote.press('Enter');
  const request = JSON.stringify({ moduleName: '@foxreis/tizentube', moduleType: 'npm', args: '' });
  await expect
    .poll(async () => (await calls(page)).join())
    .toContain(
      `launchAppControl ${JSON.stringify({ data: [{ key: 'module', value: [request] }] })}`,
    );
  expect(await isMuted(page)).toBe(false);
});

test('the moving picture gets out of the way of a full-screen input', async ({ remote, page }) => {
  await page.evaluate(() =>
    localStorage.setItem('sofadash:settings', JSON.stringify({ theme: { id: 'sofadash.waves' } })),
  );
  await reopen(page);
  await expect(page.locator('.backdrop')).toBeVisible();
  await remote.moveTo('HDMI 2', 'ArrowUp');
  await remote.press('Enter');
  await expect(page.locator('.backdrop')).toBeHidden();
  await pressBack(page);
  await expect(page.locator('.backdrop')).toBeVisible();
});

test('an input can be the background of the screensaver, without sound', async ({
  remote,
  page,
}) => {
  await page.evaluate(() =>
    localStorage.setItem(
      'sofadash:settings',
      JSON.stringify({ screensaver: { minutes: 0.05, background: 'HDMI2' } }),
    ),
  );
  await reopen(page);
  await expect(page.locator('.source')).toContainText('En vivo');
  await remote.moveTo('HDMI 2', 'ArrowUp');
  await expect.poll(() => isMuted(page)).toBe(false);
  await expect(page.locator('.saver--video')).toBeVisible({ timeout: 10000 });
  const fullScreen = 'show ["0px","0px","1920px","1080px"] "MAIN" "BEHIND"';
  await expect.poll(() => calls(page)).toContain(fullScreen);
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  expect(await isMuted(page)).toBe(true);

  // Leaving for another app gives the sound back.
  await page.evaluate(() => window.tv.setVisible(false));
  expect(await isMuted(page)).toBe(false);
  await page.evaluate(() => window.tv.setVisible(true));
  await expect(page.locator('.saver')).toHaveCount(0);
  await remote.expectFocus('HDMI 2');
  await expect(page.locator('body')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
});

test('the screensaver stays away while an input is being watched', async ({ remote, page }) => {
  await page.evaluate(() =>
    localStorage.setItem('sofadash:settings', JSON.stringify({ screensaver: { minutes: 0.05 } })),
  );
  await reopen(page);
  await expect(page.locator('.source')).toContainText('En vivo');
  await remote.moveTo('HDMI 2', 'ArrowUp');
  await remote.press('Enter');
  await expect(page.locator('body')).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)');
  await page.waitForTimeout(6000);
  await expect(page.locator('.saver')).toHaveCount(0);
});

test('an input without signal leaves the screensaver with the theme', async ({ remote, page }) => {
  void remote;
  await page.addInitScript(() => (window.tv.signal = false));
  await page.evaluate(() =>
    localStorage.setItem(
      'sofadash:settings',
      JSON.stringify({ screensaver: { minutes: 0.05, background: 'HDMI2' } }),
    ),
  );
  await reopen(page);
  await expect(page.locator('.saver')).toBeVisible({ timeout: 10000 });
  await expect(page.locator('.saver--video')).toHaveCount(0);
});
