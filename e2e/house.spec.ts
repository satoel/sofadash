import { test as base, expect } from '@playwright/test';
import { findOverflows } from './overflow';
import { Remote, reopen, skipSetup } from './remote';

// The made-up house of the simulator.
const test = base.extend<{ remote: Remote; calls: string[] }>({
  calls: async ({ page }, use) => {
    const calls: string[] = [];
    page.on('console', (message) => {
      const [, call] = /^\[sample home\] (.*)/.exec(message.text()) || [];
      if (call) calls.push(call);
    });
    await use(calls);
  },
  remote: async ({ page, calls }, use) => {
    void calls;
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await skipSetup(page);
    await page.goto('?fast');
    await expect(page.locator('.entity').first()).toBeVisible();
    await use(new Remote(page));
    expect(errors).toEqual([]);
  },
});

async function openEditor(remote: Remote) {
  await remote.goTo('Ajustes');
  await remote.press('Enter');
  await remote.goTo('Home Assistant');
  await remote.press('ArrowRight');
  await remote.goTo('Qué se ve en el Inicio');
  await remote.press('Enter');
  await remote.expectTitle('Qué se ve en el Inicio');
}

async function goHome(remote: Remote) {
  for (let i = 0; i < 6; i++) {
    if (await remote.page.locator('.screen--home').count()) return;
    await remote.press('Backspace');
    await remote.page.waitForTimeout(100);
  }
}

test('OK turns a light off, and holding it opens its colors', async ({ remote, calls, page }) => {
  await remote.goTo('Luces del living');
  await remote.press('Enter');
  await expect(remote.focused()).toContainText('Apagada');
  expect(calls).toEqual(['homeassistant.turn_off light.living {}']);
  await remote.press('Enter');
  await expect(remote.focused()).toContainText('Encendida');
  await remote.hold('Enter');
  await remote.expectTitle('Luces del living');
  await remote.goTo('Brillo');
  await remote.press('ArrowRight', 'ArrowRight');
  await expect.poll(() => calls.slice(-1)[0]).toContain('"brightness_pct":80');
  await remote.press('ArrowDown', 'ArrowRight', 'Enter');
  await expect.poll(() => calls.slice(-1)[0]).toContain('"rgb_color":[255,120,40]');
  await expect(page.locator('.swatch .icon')).toHaveCount(1);
  expect(await findOverflows(page)).toEqual([]);
  await remote.press('Backspace');
  await remote.expectFocus('Luces del living');
});

test('a lock asks before opening', async ({ remote, calls }) => {
  await remote.goTo('Puerta de entrada');
  await remote.press('Enter');
  await remote.expectTitle('Puerta de entrada');
  expect(calls).toEqual([]);
  await remote.expectFocus('Abrir la cerradura');
  await remote.press('Enter');
  await expect.poll(() => calls).toEqual(['lock.unlock lock.door {}']);
  await remote.expectFocus('Cerrar con llave');
});

test('groups devices in a card, names it, and puts a temperature by the weather', async ({
  remote,
  calls,
  page,
}) => {
  test.slow();
  await openEditor(remote);
  await remote.goTo('Agregar');
  await remote.press('Enter');
  await remote.expectFocus('Luces');
  await remote.press('ArrowRight');
  await remote.press('Enter');
  const first = await remote.focused().innerText();
  await remote.press('ArrowLeft', 'ArrowDown');
  await remote.expectFocus('Interruptores');
  await remote.press('ArrowRight', 'Enter', 'ArrowLeft');
  await remote.goTo('Agregar juntos');
  expect(await findOverflows(page)).toEqual([]);
  await remote.press('Enter');
  await remote.expectTitle('Qué se ve en el Inicio');
  await remote.goTo('Grupo de 2');
  await remote.press('Enter');
  await remote.goTo('Nombre');
  await remote.press('Enter');
  await remote.press('Enter', 'ArrowRight', 'Enter');
  await remote.goTo('Guardar “12”');
  await remote.press('Enter');
  await remote.expectTitle('12');
  await remote.press('Backspace');

  await remote.goTo('Agregar');
  await remote.press('Enter');
  await remote.goTo('Temperatura y humedad');
  await remote.press('ArrowRight');
  await remote.goTo('Temperatura interior');
  await remote.press('Enter', 'ArrowLeft', 'ArrowLeft');
  await remote.goTo('Agregar');
  await remote.press('Enter');
  await remote.goTo('Temperatura interior');
  await remote.press('Enter');
  await remote.goTo('Tarjeta');
  await remote.goTo('Al lado del clima');
  await remote.press('Enter');

  await goHome(remote);
  await expect(page.locator('.chips')).toContainText('Temperatura interior 23,4°C');
  const group = page.locator('.entity', { hasText: '12' });
  await expect(group).toContainText('1 de 2 encendidos');
  await reopen(page);
  await expect(group).toContainText('1 de 2 encendidos');
  await expect(page.locator('.chips')).toContainText('23,4°C');
  expect(first).not.toBe('');
  expect(calls.length).toBe(0);
});

test('moves and takes away cards, and goes back to automatic', async ({ remote, page }) => {
  const titles = () => page.locator('.entity b').allInnerTexts();
  const before = await titles();
  await openEditor(remote);
  await remote.goTo(before[0]!);
  await remote.press('Enter');
  await remote.goTo('Mover después');
  await remote.press('Enter');
  await remote.goTo('Quitar del Inicio');
  await remote.press('Enter');
  await remote.expectTitle('Qué se ve en el Inicio');
  await goHome(remote);
  await expect(page.locator('.entity')).toHaveCount(before.length - 1);
  expect(await titles()).not.toContain(before[0]);
  await openEditor(remote);
  await remote.goTo('Volver a lo automático');
  await remote.press('Enter');
  await goHome(remote);
  await expect.poll(titles).toEqual(before);
});

test('hides the cards and picks the scenes', async ({ remote, page }) => {
  await remote.goTo('Ajustes');
  await remote.press('Enter');
  await remote.goTo('Home Assistant');
  await remote.press('ArrowRight');
  await remote.goTo('Tarjetas de la casa');
  await remote.press('Enter');
  await remote.goTo('Qué se ve');
  await remote.goTo('Elegir escenas');
  await remote.press('Enter');
  await remote.expectTitle('Elegir escenas');
  const name = (await remote.focused().innerText()).split('\n')[0]!;
  await remote.press('Enter');
  await goHome(remote);
  await expect(page.locator('.entity')).toHaveCount(0);
  await expect(page.locator('.pill')).toHaveCount(3);
  await expect(page.locator('.pill', { hasText: name })).toHaveCount(0);
});

test('there is one YouTube, and its icon can be changed', async ({ remote, page }) => {
  await page.goto('?fast&twins');
  await expect(page.locator('.entity').first()).toBeVisible();
  await remote.press('3');
  const tiles = page.locator('.apps .card', { hasText: 'YouTube' });
  await expect(tiles).toHaveCount(1);
  await expect(tiles.locator('.app-icon')).toBeVisible();
  await remote.goTo('YouTube');
  await remote.expectFocus('YouTube');
  await remote.hold('Enter');
  await remote.goTo('Ícono');
  await remote.press('Enter');
  await remote.expectTitle('Elegí un ícono');
  await remote.press('ArrowRight', 'ArrowRight', 'ArrowRight', 'Enter', 'Backspace');
  await expect(tiles.locator('.app-icon rect').first()).toHaveAttribute('fill', '#3e63dd');
});

test('a camera shows on its card, in its panel and full screen', async ({ remote, page }) => {
  const card = page.locator('.entity--camera');
  await expect(card.locator('.camera__image')).toBeVisible();
  await remote.goTo('Cámara de entrada');
  await remote.press('Enter');
  const full = page.locator('.camera-screen .camera__image');
  await expect(full).toBeVisible();
  // Its frame: the picture itself is replaced all the time.
  expect(await page.locator('.camera-screen__picture').boundingBox()).toEqual({
    x: 0,
    y: 0,
    width: 1920,
    height: 1080,
  });
  await remote.press('Backspace');
  await remote.expectFocus('Cámara de entrada');
  await remote.hold('Enter');
  await remote.expectTitle('Cámara de entrada');
  await expect(page.locator('.cameras .camera__image')).toBeVisible();
  expect(await findOverflows(page)).toEqual([]);
  await remote.press('Enter');
  await expect(full).toBeVisible();
  await remote.press('Backspace');
  await remote.expectTitle('Cámara de entrada');
});

test('the screensaver shows only the time, the temperature and the notifications', async ({
  remote,
  calls,
  page,
}) => {
  await page.evaluate(() =>
    localStorage.setItem(
      'sofadash:settings',
      JSON.stringify({
        screensaver: { minutes: 0.05 },
        homeAssistant: {
          tiles: [
            { id: 'a', entities: ['light.living'], name: '', place: 'card' },
            { id: 'b', entities: ['sensor.temperature'], name: 'Adentro', place: 'chip' },
          ],
        },
      }),
    ),
  );
  await page.reload();
  await remote.goTo('Luces del living');
  const saver = page.locator('.saver');
  await expect(saver).toBeVisible({ timeout: 10000 });
  await expect(page.locator('.card')).toHaveCount(0);
  await expect(saver).toContainText('Adentro 23,4°C');
  await expect(saver).toContainText('Terminó el lavarropas');
  await page.waitForTimeout(1000);

  // Waking it up does not turn off the light that had the focus.
  await remote.hold('Enter');
  await expect(saver).toHaveCount(0);
  await remote.expectFocus('Luces del living');
  expect(calls).toEqual([]);
  // Nor does Back leave the app.
  await expect(saver).toBeVisible({ timeout: 10000 });
  await page.waitForTimeout(1000);
  await remote.press('Backspace');
  await expect(saver).toHaveCount(0);
  await remote.expectFocus('Luces del living');
});

test('the screensaver can be tried, and turned off', async ({ remote, page }) => {
  await remote.moveTo('Ajustes', 'ArrowDown');
  await remote.press('Enter');
  await remote.moveTo('Protector de pantalla', 'ArrowDown');
  await remote.press('ArrowRight');
  await remote.goTo('Probar ahora');
  await remote.press('Enter');
  await expect(page.locator('.saver')).toBeVisible();
  await page.waitForTimeout(1000);
  await remote.press('ArrowDown');
  await remote.expectFocus('Probar ahora');
  await remote.goTo('Usar protector de pantalla');
  await remote.press('Enter');
  await expect(page.locator('.settings__content')).not.toContainText('Probar ahora');
});

test('the House screen goes room by room', async ({ remote, calls, page }) => {
  await remote.goTo('Casa');
  await remote.press('Enter');
  await remote.expectTitle('Casa');
  await remote.expectFocus('Cocina');
  // Inside the safe area, and clear of the live picture, which would cover it.
  const outside = await page.evaluate(() => {
    const live = document.querySelector('.mini-preview')!.getBoundingClientRect();
    return Array.from(document.querySelectorAll('h1, .card'))
      .map((one) => one.getBoundingClientRect())
      .filter((one) => {
        const isCovered = one.right > live.left && one.top < live.bottom;
        return one.left < 90 || one.right > 1830 || isCovered;
      }).length;
  });
  expect(outside).toBe(0);
  await remote.moveTo('Living', 'ArrowDown');
  await expect(page.locator('.room.is-focused')).toContainText('encendidos');
  await expect(page.locator('.entity', { hasText: 'Tira LED' })).toBeVisible();
  expect(await findOverflows(page)).toEqual([]);
  await remote.press('ArrowRight');
  await remote.goTo('Tira LED');
  await remote.press('Enter');
  await expect(remote.focused()).toContainText('Apagada');
  expect(calls).toEqual(['homeassistant.turn_off light.strip {}']);

  // Its panel, and back to where it was.
  await remote.hold('Enter');
  await remote.expectTitle('Tira LED');
  await expect(page.locator('.screen')).not.toContainText('Editar esta tarjeta');
  await remote.press('Backspace');
  await remote.expectTitle('Casa');
  await remote.expectFocus('Tira LED');

  await remote.goTo('Apagar luces y clima');
  await remote.press('Enter');
  await expect(page.locator('.room.is-current')).not.toContainText('3');
  expect(calls.slice(-1)[0]).toContain('homeassistant.turn_off');
  expect(calls.slice(-1)[0]).not.toContain('switch.fan');
  await remote.press('Backspace');
  await expect(page.locator('.screen--home')).toBeVisible();
  await remote.expectFocus('Casa');
});

test('a camera of a room opens, and Back returns to the room', async ({ remote, page }) => {
  await remote.goTo('Casa');
  await remote.press('Enter');
  await remote.moveTo('Entrada', 'ArrowDown');
  await remote.press('ArrowRight');
  await remote.goTo('Cámara de entrada');
  await remote.press('Enter');
  await expect(page.locator('.camera-screen .camera__image')).toBeVisible();
  await remote.press('Backspace');
  await remote.expectTitle('Casa');
  await remote.expectFocus('Cámara de entrada');
});

test('chooses the rooms, and can do without the House screen', async ({ remote, page }) => {
  await remote.press('4');
  await remote.moveTo('Home Assistant', 'ArrowDown');
  await remote.press('ArrowRight');
  await remote.goTo('Elegir ambientes');
  await remote.press('Enter');
  await remote.expectTitle('Elegir ambientes');
  await remote.goTo('Cocina');
  await remote.press('Enter', 'Backspace');
  await goHome(remote);
  await remote.goTo('Casa');
  await remote.press('Enter');
  await expect(page.locator('.room').first()).toBeVisible();
  await expect(page.locator('.rooms')).not.toContainText('Cocina');
  await goHome(remote);
  await remote.press('4');
  await remote.moveTo('Home Assistant', 'ArrowDown');
  await remote.press('ArrowRight');
  await remote.goTo('Usar la pantalla Casa');
  await remote.press('Enter');
  expect(await findOverflows(page)).toEqual([]);
  await goHome(remote);
  await expect(page.locator('.footer')).not.toContainText('Casa');
});
