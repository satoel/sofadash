import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { AppContext, type AppContextValue } from '../app-context';
import { entityFrom } from '../services/home-assistant/entities';
import type { Room } from '../services/home-assistant/rooms';
import { createStore } from '../services/store';
import { ScreensaverScreen } from './ScreensaverScreen';

let root: HTMLElement;

const ROOMS: Room[] = [
  {
    id: 'living',
    name: 'Living',
    entities: [
      entityFrom('light.a', { state: 'on', attributes: {} }),
      entityFrom('light.b', { state: 'on', attributes: {} }),
    ],
  },
  {
    id: 'hall',
    name: 'Entrada',
    entities: [
      entityFrom('lock.front', { state: 'unlocked', attributes: { friendly_name: 'Puerta' } }),
    ],
  },
];

/** Just what the screensaver reads. */
function app(showAmbient: boolean, status = 'connected') {
  const settings = createStore({
    screensaver: { background: 'theme', showNotices: false },
    clock: { format: '24h' },
    weather: { unit: 'celsius', city: '' },
    homeAssistant: { showAmbient },
  });
  const openRooms = vi.fn(async () => {});
  const home = {
    store: createStore({ status, rooms: ROOMS, house: null, notices: [] }),
    openRooms,
  };
  const hdmi = { store: createStore({ sources: [], fresh: false }) };
  const weather = { store: createStore(null) };
  const value = { settings, home, hdmi, weather } as unknown as AppContextValue;
  return { value, openRooms };
}

const show = async (value: AppContextValue) => {
  await act(async () => {
    render(
      <AppContext.Provider value={value}>
        <ScreensaverScreen />
      </AppContext.Provider>,
      root,
    );
  });
};

beforeEach(() => {
  root = document.createElement('div');
  document.body.appendChild(root);
});
afterEach(() => {
  render(null, root);
  root.remove();
});

test('shows the lights on by room and what was left open', async () => {
  const { value, openRooms } = app(true);
  await show(value);
  expect(openRooms).toHaveBeenCalled();
  const lines = Array.from(root.querySelectorAll('.saver__line')).map((li) => li.textContent);
  expect(lines).toEqual(['2 luces encendidas en Living', 'Puerta sin llave']);
  expect(root.textContent).toContain('Cualquier tecla para volver');
});

test('leaves the house out when the user turned it off', async () => {
  const { value, openRooms } = app(false);
  await show(value);
  expect(openRooms).not.toHaveBeenCalled();
  expect(root.querySelector('.saver__lines')).toBeNull();
});
