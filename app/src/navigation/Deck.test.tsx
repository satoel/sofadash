import {
  getCurrentFocusKey,
  init,
  navigateByDirection,
} from '@noriginmedia/norigin-spatial-navigation';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { AppContext, type AppContextValue } from '../app-context';
import { Card } from '../components/Card';
import type { Route } from '../routes';
import { DEFAULT_SETTINGS } from '../services/settings';
import { createStore } from '../services/store';
import { KeyHints } from '../widgets/KeyHints';
import { Deck } from './Deck';
import { Screen } from './Screen';

init({ useGetBoundingClientRect: true });

/** jsdom lays nothing out, so this does: the card up top, the tabs in a row at the bottom. */
function box(node: Element) {
  const rect = (x: number, y: number, width: number, height: number) =>
    ({ x, y, left: x, top: y, width, height, right: x + width, bottom: y + height }) as DOMRect;
  if (node.classList.contains('tab')) {
    const index = [...node.parentElement!.children].indexOf(node);
    return rect(600 + index * 160, 1000, 150, 40);
  }
  if (['tabs', 'footer', 'deck__bar'].some((name) => node.classList.contains(name))) {
    return rect(0, 1000, 1920, 40);
  }
  if (node.classList.contains('card')) return rect(200, 300, 300, 200);
  return rect(0, 0, 1920, 1080);
}
Element.prototype.getBoundingClientRect = function (this: Element) {
  return box(this);
};

let root: HTMLElement;
let goTo: ReturnType<typeof vi.fn>;

function app(): AppContextValue {
  goTo = vi.fn();
  return {
    settings: createStore(DEFAULT_SETTINGS),
    home: { store: createStore({ status: 'connected' }) },
    jellyfin: { store: createStore({ status: 'off' }) },
    moonlight: { store: createStore({ status: 'ready' }) },
    goTo,
  } as unknown as AppContextValue;
}

/** One screen of the deck with a single card, and its tabs inside it or in the bar. */
const show = async (page: string, value = app()) => {
  await act(async () => {
    render(
      <AppContext.Provider value={value}>
        <Deck page={page} section="clock">
          <Screen name={page} key={page}>
            <Card id="only">{page}</Card>
            {page === 'home' && <KeyHints />}
          </Screen>
        </Deck>
      </AppContext.Provider>,
      root,
    );
  });
  await settle();
};

const settle = () => act(() => new Promise((done) => setTimeout(done, 350)));

const press = async (direction: string) => {
  await act(async () => {
    await navigateByDirection(direction, {});
  });
  await settle();
};

const routes = () => goTo.mock.calls.map(([route]) => route as Route);

beforeEach(() => {
  localStorage.clear();
  root = document.createElement('div');
  document.body.appendChild(root);
});
afterEach(() => {
  render(null, root);
  root.remove();
});

test('an arrow at the edge goes to the screen beside, and the arrows say which', async () => {
  await show('home');
  expect(getCurrentFocusKey()).toBe('home:only');
  const arrows = [...root.querySelectorAll('.deck__arrow')].map((node) => node.textContent);
  expect(arrows).toEqual(['‹Apps', '›Casa']);
  await press('right');
  await press('left');
  expect(routes()).toEqual([{ name: 'house' }, { name: 'apps' }]);
});

test('Settings goes back to the section it was on, and there is nothing after it', async () => {
  await show('settings');
  expect(root.querySelectorAll('.deck__arrow--right')).toHaveLength(0);
  await press('right');
  await press('left');
  expect(routes()).toEqual([{ name: 'games' }]);
});

test('the bar has a tab for each screen that can be shown, with the current one marked', async () => {
  await show('apps');
  const tabs = [...root.querySelectorAll('.deck__bar .tab')].map((node) => node.textContent);
  // Jellyfin is off.
  expect(tabs).toEqual(['Apps', 'Inicio', 'Casa', 'Juegos de la PC', 'Ajustes']);
  expect(root.querySelector('.tab.is-current')!.textContent).toBe('Apps');
  await press('down');
  expect(getCurrentFocusKey()).toBe('deck:tab:apps');
  await press('up');
  expect(getCurrentFocusKey()).toBe('apps:only');
});

test('OK on a tab goes there and leaves the focus on the tabs', async () => {
  const value = app();
  await show('apps', value);
  await press('down');
  await press('right');
  expect(getCurrentFocusKey()).toBe('deck:tab:home');
  await act(async () => {
    (root.querySelector('.tab.is-focused') as HTMLElement).dispatchEvent(
      new KeyboardEvent('keydown', { keyCode: 13, bubbles: true }),
    );
  });
  expect(routes()).toEqual([{ name: 'home' }]);
});

test('Inicio has its tabs in its own layout, reached with ↓ only', async () => {
  await show('home');
  expect(root.querySelector('.deck__bar')).toBeNull();
  expect(root.querySelectorAll('.footer .tab')).toHaveLength(5);
  await press('down');
  expect(getCurrentFocusKey()).toBe('home:tab:home');
  await press('right');
  expect(getCurrentFocusKey()).toBe('home:tab:house');
});
