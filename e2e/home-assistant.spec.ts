import { test as base, expect, type Page, type WebSocketRoute } from '@playwright/test';
import { installFakeTv } from './fake-tv';
import { Remote, reopen, skipSetup } from './remote';

const HOUSE = 'http://ha.test:8123';
const STATES = {
  'light.living': { s: 'off', a: { friendly_name: 'Luces del living' } },
  'lock.door': { s: 'locked', a: { friendly_name: 'Puerta' } },
  'sensor.noise': { s: '1', a: {} },
};

interface FakeHouse {
  calls: string[];
  subscribed: string[];
  tokens: string[];
  drop(): void;
}

/** A Home Assistant that has two things in it, and a phone that links it right away. */
async function installFakeHouse(page: Page): Promise<FakeHouse> {
  const house: FakeHouse = { calls: [], subscribed: [], tokens: [], drop() {} };
  const cors = { 'access-control-allow-origin': '*' };

  let polls = 0;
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
  await page.route(`${HOUSE}/auth/*`, (route) =>
    route.fulfill({ headers: cors, json: { access_token: 'short', refresh_token: 'refresh' } }),
  );

  await page.routeWebSocket('ws://ha.test:8123/api/websocket', (socket: WebSocketRoute) => {
    const send = (message: object) => socket.send(JSON.stringify(message));
    house.drop = () => void socket.close();
    send({ type: 'auth_required' });
    socket.onMessage((data) => {
      const parsed = JSON.parse(String(data));
      for (const message of Array.isArray(parsed) ? parsed : [parsed]) {
        const { type, id } = message;
        const reply = (result: unknown) => send({ id, type: 'result', success: true, result });
        if (type === 'auth') {
          house.tokens.push(message.access_token);
          send({ type: 'auth_ok', ha_version: '2026.12.0' });
        } else if (type === 'auth/long_lived_access_token') reply('lasting');
        else if (type === 'get_states') {
          reply(Object.keys(STATES).map((entity_id) => ({ entity_id })));
        } else if (type === 'subscribe_entities') {
          house.subscribed = message.entity_ids;
          reply(null);
          const a = { 'light.living': STATES['light.living'], 'lock.door': STATES['lock.door'] };
          send({ id, type: 'event', event: { a } });
          house.calls.push('subscribed');
        } else if (type === 'call_service') {
          house.calls.push(`${message.domain}.${message.service} ${message.target.entity_id}`);
          reply(null);
          if (message.domain === 'light') {
            const c = { 'light.living': { '+': { s: 'on' } } };
            send({ id: id - 1, type: 'event', event: { c } });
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
  await expect.poll(() => house.subscribed).toEqual(['light.living', 'lock.door']);
  await home(remote);

  await remote.moveTo('Puerta', 'ArrowUp');
  await remote.moveTo('Luces del living', 'ArrowLeft');
  await expect(remote.focused()).toContainText('Apagada');
  await remote.press('Enter');
  await expect(remote.focused()).toContainText('Encendida');
  await expect(remote.page.locator('.chips')).toContainText('1 luz encendida');

  await remote.moveTo('Puerta', 'ArrowRight');
  await remote.press('Enter');
  await remote.hold('Enter');
  expect(house.calls).toEqual(['subscribed', 'light.toggle light.living', 'lock.unlock lock.door']);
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
  await remote.moveTo('Olvidar', 'ArrowDown');
  await remote.press('Enter', 'Enter');
  await expect(page.locator('.settings__content')).toContainText('Vincular Home Assistant');
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain('lasting');
});
