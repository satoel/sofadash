import { test as base, expect, type Page, type WebSocketRoute } from '@playwright/test';
import { installFakeTv } from './fake-tv';
import { Remote, reopen, skipSetup } from './remote';

const HOUSE = 'http://ha.test:8123';
const STATES = {
  'light.living': { s: 'off', a: { friendly_name: 'Luces del living' } },
  'lock.door': { s: 'locked', a: { friendly_name: 'Puerta' } },
  'camera.door': {
    s: 'idle',
    a: { friendly_name: 'Portero', entity_picture: '/api/camera_proxy/camera.door?token=key' },
  },
  'binary_sensor.bell': { s: 'off', a: { friendly_name: 'Portón' } },
  'sensor.noise': { s: '1', a: {} },
};

interface FakeHouse {
  calls: string[];
  subscribed: string[];
  tokens: string[];
  drop(): void;
  /** Tells whoever subscribed to something. */
  tell(type: string, event: object): void;
}

/** A Home Assistant that has two things in it, and a phone that links it right away. */
async function installFakeHouse(page: Page): Promise<FakeHouse> {
  const house: FakeHouse = { calls: [], subscribed: [], tokens: [], drop() {}, tell() {} };
  const subscriptions: Record<string, number> = {};
  const cors = { 'access-control-allow-origin': '*' };

  let polls = 0;
  let subscription = 0;
  await page.route('http://127.0.0.1:8099/app/*', (route) => {
    const path = new URL(route.request().url()).pathname;
    const done = {
      status: 'done',
      result: { url: HOUSE, code: 'a-code', clientId: 'http://192.168.0.24:8099/' },
    };
    const replies: Record<string, object> = {
      '/app/start': { origin: 'http://192.168.0.24:8099' },
      '/app/poll': ++polls < 3 ? { status: 'waiting' } : done,
    };
    return route.fulfill({ headers: cors, json: replies[path] || {} });
  });
  await page.route(`${HOUSE}/auth/login_flow**`, (route) => {
    const { password } = route.request().postDataJSON() || {};
    const form = { type: 'form', flow_id: 'f1', step_id: 'init', errors: {} };
    const json =
      password === undefined
        ? form
        : password === 'Ab1'
          ? { type: 'create_entry', flow_id: 'f1', result: 'a-code' }
          : { ...form, errors: { base: 'invalid_auth' } };
    return route.fulfill({ headers: cors, json });
  });
  await page.route(`${HOUSE}/auth/token`, (route) =>
    route.fulfill({ headers: cors, json: { access_token: 'short', refresh_token: 'refresh' } }),
  );

  await page.routeWebSocket('ws://ha.test:8123/api/websocket', (socket: WebSocketRoute) => {
    const send = (message: object) => socket.send(JSON.stringify(message));
    house.drop = () => void socket.close();
    house.tell = (type, event) => send({ id: subscriptions[type], type: 'event', event });
    send({ type: 'auth_required' });
    socket.onMessage((data) => {
      const parsed = JSON.parse(String(data));
      for (const message of Array.isArray(parsed) ? parsed : [parsed]) {
        const { type, id } = message;
        subscriptions[type] = id;
        const reply = (result: unknown) => send({ id, type: 'result', success: true, result });
        if (type === 'auth') {
          house.tokens.push(message.access_token);
          send({ type: 'auth_ok', ha_version: '2026.12.0' });
        } else if (type === 'auth/long_lived_access_token') reply('lasting');
        else if (type === 'get_states') {
          reply(
            Object.entries(STATES).map(([entity_id, { s, a }]) => ({
              entity_id,
              state: s,
              attributes: a,
            })),
          );
        } else if (/area_registry|device_registry/.test(type)) reply([]);
        else if (/entity_registry/.test(type)) reply({ entities: [] });
        else if (type === 'subscribe_entities') {
          house.subscribed = message.entity_ids;
          subscription = id;
          reply(null);
          const { 'sensor.noise': noise, ...a } = STATES;
          void noise;
          send({ id, type: 'event', event: { a } });
          house.calls.push('subscribed');
        } else if (type === 'call_service') {
          house.calls.push(`${message.domain}.${message.service} ${message.target.entity_id}`);
          reply(null);
          if (message.domain === 'homeassistant') {
            const c = { 'light.living': { '+': { s: 'on' } } };
            send({ id: subscription, type: 'event', event: { c } });
          }
        } else reply(null);
      }
    });
  });
  return house;
}

const test = base.extend<{ house: FakeHouse; remote: Remote }>({
  house: async ({ page }, use) => use(await installFakeHouse(page)),
  remote: async ({ page, house }, use) => {
    void house;
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await installFakeTv(page);
    await skipSetup(page);
    await page.goto('?tv');
    await expect(page.locator('.screen--home')).toContainText('Moonlight');
    await use(new Remote(page));
    expect(errors).toEqual([]);
  },
});

async function openSection(remote: Remote) {
  await remote.moveTo('Ajustes', 'ArrowDown');
  await remote.press('Enter');
  await remote.moveTo('Home Assistant', 'ArrowDown');
  await remote.press('ArrowRight');
}

async function link(remote: Remote) {
  await openSection(remote);
  await remote.expectFocus('Vincular Home Assistant');
  await remote.press('Enter');
  await remote.expectTitle('Conectá tu Home Assistant');
  await expect(remote.page.locator('.qr')).toBeVisible();
  await expect(remote.page.locator('.link__pin')).toHaveText(/^\d{4}$/);
  await expect(remote.page.locator('.settings__content')).toContainText('Conectado · ha.test:8123');
}

const home = async (remote: Remote) => {
  await remote.page.evaluate(() => {
    window.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 10009 }));
    window.dispatchEvent(new KeyboardEvent('keyup', { keyCode: 10009 }));
  });
  await remote.expectFocus('Ajustes');
};

test('links from the phone, and controls the house from the home', async ({ remote, house }) => {
  await link(remote);
  expect(house.tokens).toEqual(['short', 'lasting']);
  await expect.poll(() => house.subscribed).toEqual(['camera.door', 'light.living', 'lock.door']);
  await home(remote);

  await remote.moveTo('Puerta', 'ArrowUp');
  await remote.moveTo('Luces del living', 'ArrowLeft');
  await expect(remote.focused()).toContainText('Apagada');
  await remote.press('Enter');
  await expect(remote.focused()).toContainText('Encendida');
  await expect(remote.page.locator('.chips')).toContainText('1 luz encendida');

  await remote.moveTo('Puerta', 'ArrowRight');
  await remote.press('Enter');
  await remote.expectTitle('Puerta');
  await remote.press('Enter');
  expect(house.calls).toEqual([
    'subscribed',
    'homeassistant.turn_on light.living',
    'lock.unlock lock.door',
  ]);
});

test('reconnects by itself, and stays linked', async ({ remote, house, page }) => {
  await link(remote);
  await home(remote);
  await expect(page.locator('.chips')).toContainText('Home Assistant');
  await reopen(page);
  // Saved from the last time: before Home Assistant answers.
  await expect(page.locator('.entity').first()).toContainText('Luces del living');
  await expect.poll(() => house.calls.length).toBe(2);
  house.drop();
  await expect.poll(() => house.calls.length, { timeout: 10000 }).toBe(3);
  await expect(page.locator('.chips')).not.toContainText('sin conexión');
});

test('can be turned off and forgotten, leaving no holes', async ({ remote, page }) => {
  await link(remote);
  await remote.moveTo('Usar Home Assistant', 'ArrowUp');
  await remote.press('Enter');
  await expect(page.locator('.settings__content')).toContainText('Apagado');
  await home(remote);
  await expect(page.locator('.entity')).toHaveCount(0);
  await expect(page.locator('.chips')).toHaveCount(0);

  await openSection(remote);
  await remote.goTo('Olvidar');
  await remote.press('Enter', 'Enter');
  await expect(page.locator('.settings__content')).toContainText('Vincular Home Assistant');
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('lasting');
});

test('links from the TV, with a password', async ({ remote, house, page }) => {
  // Typing key by key takes a while.
  test.slow();
  const type = async (text: string) => {
    for (const character of text) {
      // By name, as arrows have their own tests.
      const keys = await page.locator('.keyboard--full .keyboard__key').allInnerTexts();
      const to = keys.indexOf(character);
      expect(to).toBeGreaterThanOrEqual(0);
      for (let tries = 0; tries < 30; tries++) {
        const from = await page
          .locator('.keyboard--full .keyboard__key')
          .evaluateAll((all) => all.findIndex((key) => key.classList.contains('is-focused')));
        if (from === to) break;
        const [row, wanted] = [Math.floor(from / 10), Math.floor(to / 10)];
        if (from < 0 || row > wanted || from >= 40) await remote.press('ArrowUp');
        else if (row < wanted) await remote.press('ArrowDown');
        else await remote.press(from < to ? 'ArrowRight' : 'ArrowLeft');
      }
      await remote.press('Enter');
    }
  };
  const next = async (text: string) => {
    await remote.press(...Array(6).fill('ArrowUp'));
    await remote.moveTo(text, 'ArrowRight');
    await remote.press('Enter');
    await remote.press('ArrowLeft');
  };
  await openSection(remote);
  await remote.moveTo('Vincular desde la tele', 'ArrowDown');
  await remote.press('Enter');
  await remote.expectTitle('Dirección de Home Assistant');
  await type('ha.test');
  await next('Siguiente');
  await remote.expectTitle('Usuario');
  await type('ana');
  await next('Siguiente');
  await remote.expectTitle('Contraseña');
  await type('a');
  await next('Entrar');
  await expect(page.locator('.sign-in__problem')).toContainText('No es correcto');
  await remote.moveTo('Borrar', 'ArrowDown');
  await remote.press('Enter');
  await remote.moveTo('ABC', 'ArrowLeft');
  await remote.press('Enter');
  await type('A');
  await expect(page.locator('.typing__text')).toHaveText('A');
  await remote.moveTo('abc', 'ArrowDown');
  await remote.press('Enter');
  await type('b1');
  await expect(page.locator('.typing__text')).toHaveText('••1');
  await next('Entrar');
  await expect(page.locator('.settings__content')).toContainText('Conectado · ha.test:8123');
  expect(house.tokens).toEqual(['short', 'lasting']);
  const saved = await page.evaluate(() => JSON.stringify(localStorage));
  expect(saved).not.toContain('Ab1');
});

test('when there is no QR, the TV offers the other way', async ({ remote, page }) => {
  await page.route('http://127.0.0.1:8099/app/*', (route) => route.abort());
  await openSection(remote);
  await remote.press('Enter');
  await expect(page.locator('.link__problem')).toContainText('Failed to fetch', { timeout: 20000 });
  await remote.moveTo('Vincular desde la tele', 'ArrowLeft');
  await remote.press('Enter');
  await remote.expectTitle('Dirección de Home Assistant');
});

test('a camera that fails is tried again, and its picture renewed', async ({ remote, page }) => {
  const asked: string[] = [];
  await page.route('http://ha.test:8123/api/camera_proxy/**', (route) => {
    asked.push(route.request().url());
    return asked.length === 1
      ? route.abort()
      : route.fulfill({
          contentType: 'image/svg+xml',
          body: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="9"><rect width="16" height="9" fill="red"/></svg>',
        });
  });
  await link(remote);
  await home(remote);
  const card = page.locator('.entity--camera');
  await expect(card).toContainText('No disponible');
  await expect(card.locator('.camera__image')).toBeVisible({ timeout: 10000 });
  expect(asked[1]).toMatch(/camera\.door\?token=key&width=320&height=180&time=\d+$/);
  // Full screen, a picture after another.
  await remote.goTo('Portero');
  await remote.press('Enter');
  const before = asked.length;
  await expect.poll(() => asked.length).toBeGreaterThan(before + 2);
  await expect(page.locator('.camera-screen .camera__image')).toHaveCount(1);
});

const NOTIFY = 'subscribe_events';
const notice = (page: Page) => page.locator('.notice');

test('an automation shows a notification, over everything and with a sound', async ({
  remote,
  house,
  page,
}) => {
  await link(remote);
  await home(remote);
  // The preview keeps the TV muted.
  await expect.poll(() => page.evaluate(() => window.tv.muted)).toBe(true);
  house.tell(NOTIFY, { data: { title: 'Lavarropas', message: 'Listo <b>ya</b>', duration: 3 } });
  await expect(notice(page)).toContainText('Listo <b>ya</b>');
  await expect.poll(() => page.evaluate(() => window.tv.muted)).toBe(false);
  await expect.poll(() => page.evaluate(() => window.tv.muted)).toBe(true);
  await expect(notice(page)).toHaveCount(0, { timeout: 5000 });
});

test('the bell of Home Assistant shows up, and leaves when it is read', async ({
  remote,
  house,
  page,
}) => {
  await link(remote);
  const bell = (type: string) => ({
    type,
    notifications: { a: { notification_id: 'a', title: 'Hola', message: 'M', created_at: '1' } },
  });
  house.tell('persistent_notification/subscribe', bell('current'));
  await page.waitForTimeout(200);
  await expect(notice(page)).toHaveCount(0);
  house.tell('persistent_notification/subscribe', bell('updated'));
  await expect(notice(page)).toContainText('Hola');
  house.tell('persistent_notification/subscribe', bell('removed'));
  await expect(notice(page)).toHaveCount(0);
});

test('the doorbell shows its camera, full screen with OK', async ({ remote, house, page }) => {
  await page.route('http://ha.test:8123/api/camera_proxy/**', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="9"/>',
    }),
  );
  await link(remote);
  await remote.goTo('Notificaciones');
  await remote.press('ArrowRight');
  await remote.goTo('Timbre');
  await remote.press('Enter');
  await remote.expectTitle('Timbre');
  await remote.goTo('Portón');
  await remote.press('Enter');
  await remote.goTo('Cámara del timbre');
  await remote.press('Enter');
  await remote.goTo('Portero');
  await remote.press('Enter');
  await expect.poll(() => house.subscribed).toContain('binary_sensor.bell');
  await home(remote);

  const ring = () => {
    for (const s of ['off', 'on']) {
      house.tell('subscribe_entities', { c: { 'binary_sensor.bell': { '+': { s } } } });
    }
  };
  ring();
  await expect(notice(page)).toContainText('Tocaron el timbre');
  await expect(notice(page).locator('.camera__image')).toBeVisible();
  await page.waitForTimeout(900);
  await remote.press('Enter');
  await expect(page.locator('.camera-screen .camera__image')).toBeVisible();
  await expect(notice(page)).toHaveCount(0);
  await remote.page.evaluate(() =>
    window.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 10009 })),
  );
  await remote.expectFocus('Ajustes');

  // Back closes it, and goes nowhere.
  ring();
  await expect(notice(page)).toHaveCount(1);
  await page.waitForTimeout(900);
  await remote.page.evaluate(() =>
    window.dispatchEvent(new KeyboardEvent('keydown', { keyCode: 10009 })),
  );
  await expect(notice(page)).toHaveCount(0);
  await remote.expectFocus('Ajustes');
});
