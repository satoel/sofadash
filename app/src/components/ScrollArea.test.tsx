import {
  getCurrentFocusKey,
  init,
  navigateByDirection,
} from '@noriginmedia/norigin-spatial-navigation';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { AppContext, type AppContextValue } from '../app-context';
import { Deck } from '../navigation/Deck';
import { Screen } from '../navigation/Screen';
import { DEFAULT_SETTINGS } from '../services/settings';
import { createStore } from '../services/store';
import { Card } from './Card';
import { ScrollArea } from './ScrollArea';

init({ useGetBoundingClientRect: true });

const ROWS = 8;
const VIEWPORT = 700;
const ROW = 150;
const CARD = 130;

const indexOf = (node: Element) => [...node.parentElement!.children].indexOf(node);
const isRow = (node: Element) => node.classList.contains('row');

/**
 * jsdom lays nothing out, so this does, like a long section of Settings: one card under the other,
 * the last ones lower than the tabs, which sit in a row at the bottom.
 */
function box(node: Element) {
  const rect = (x: number, y: number, width: number, height: number) =>
    ({ x, y, left: x, top: y, width, height, right: x + width, bottom: y + height }) as DOMRect;
  if (node.classList.contains('tab')) return rect(600 + indexOf(node) * 160, 1000, 150, 40);
  if (['tabs', 'deck__bar'].some((name) => node.classList.contains(name))) {
    return rect(0, 1000, 1920, 40);
  }
  if (isRow(node)) return rect(500, 200 + indexOf(node) * ROW, 900, CARD);
  return rect(0, 0, 1920, 1080);
}

const saved = {
  rect: Element.prototype.getBoundingClientRect,
  top: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetTop')!,
  height: Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight')!,
};

let root: HTMLElement;

beforeEach(() => {
  Element.prototype.getBoundingClientRect = function (this: Element) {
    return box(this);
  };
  Object.defineProperty(HTMLElement.prototype, 'offsetTop', {
    configurable: true,
    get(this: HTMLElement) {
      return isRow(this) ? 24 + indexOf(this) * ROW : 0;
    },
  });
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
    configurable: true,
    get(this: HTMLElement) {
      if (isRow(this)) return CARD;
      return this.classList.contains('scroll') ? VIEWPORT : 0;
    },
  });
  root = document.createElement('div');
  document.body.appendChild(root);
});

afterEach(() => {
  render(null, root);
  root.remove();
  Element.prototype.getBoundingClientRect = saved.rect;
  Object.defineProperty(HTMLElement.prototype, 'offsetTop', saved.top);
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', saved.height);
});

function app(): AppContextValue {
  return {
    settings: createStore(DEFAULT_SETTINGS),
    home: { store: createStore({ status: 'connected' }) },
    jellyfin: { store: createStore({ status: 'off' }) },
    moonlight: { store: createStore({ status: 'off' }) },
    goTo: vi.fn(),
  } as unknown as AppContextValue;
}

const settle = (ms = 350) => act(() => new Promise((done) => setTimeout(done, ms)));

const press = async (direction: string) => {
  await act(async () => {
    await navigateByDirection(direction, {});
  });
  await settle(20);
};

/** The settings screen of the deck, its tabs in the bar, and cards that never call `reveal`. */
async function showSettings() {
  await act(async () => {
    render(
      <AppContext.Provider value={app()}>
        <Deck page="settings" section="appearance">
          <Screen name="settings" key="settings" startsOver>
            <ScrollArea>
              {Array.from({ length: ROWS }, (_, index) => (
                <Card key={index} id={`row:${index}`} className="row">
                  {index}
                </Card>
              ))}
            </ScrollArea>
          </Screen>
        </Deck>
      </AppContext.Provider>,
      root,
    );
  });
  await settle();
}

const offset = () =>
  -Number(/-?\d+/.exec((root.querySelector('.scroll__content') as HTMLElement).style.transform));

test('down goes through every card of a long screen before the tabs, scrolling each into view', async () => {
  await showSettings();
  expect(getCurrentFocusKey()).toBe('settings:row:0');
  for (let index = 1; index < ROWS; index++) {
    await press('down');
    expect(getCurrentFocusKey()).toBe(`settings:row:${index}`);
    const top = 24 + index * ROW;
    // Within the viewport, with room for the focus around it.
    expect(top - 24).toBeGreaterThanOrEqual(offset());
    expect(top + CARD + 24).toBeLessThanOrEqual(offset() + VIEWPORT);
  }
  expect(offset()).toBeGreaterThan(0);
  await press('down');
  expect(getCurrentFocusKey()).toMatch(/^deck:tab:/);
});

test('up from the tabs comes back to the screen, and up again scrolls back to the top', async () => {
  await showSettings();
  for (let index = 1; index < ROWS; index++) await press('down');
  await press('down');
  expect(getCurrentFocusKey()).toMatch(/^deck:tab:/);
  await press('up');
  expect(getCurrentFocusKey()).toMatch(/^settings:row:/);
  for (let index = 0; index < ROWS; index++) await press('up');
  expect(getCurrentFocusKey()).toBe('settings:row:0');
  expect(offset() === 0).toBe(true);
});
