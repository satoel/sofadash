import { init } from '@noriginmedia/norigin-spatial-navigation';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { AppContext, type AppContextValue } from '../app-context';
import { DEFAULT_SETTINGS } from '../services/settings';
import { createStore } from '../services/store';
import { SettingsScreen } from './SettingsScreen';

init({ useGetBoundingClientRect: true });

let root: HTMLElement;

beforeEach(() => {
  root = document.createElement('div');
  document.body.appendChild(root);
});

afterEach(() => {
  render(null, root);
  root.remove();
});

function app(): AppContextValue {
  return {
    settings: Object.assign(createStore(DEFAULT_SETTINGS), { update: vi.fn() }),
    apps: { store: createStore([]) },
    hdmi: { store: createStore({ liveId: null, fresh: false }) },
    goTo: vi.fn(),
  } as unknown as AppContextValue;
}

test('the layouts of the home, last in Appearance, are inside the part that scrolls', async () => {
  await act(async () => {
    render(
      <AppContext.Provider value={app()}>
        <SettingsScreen section="appearance" />
      </AppContext.Provider>,
      root,
    );
  });
  const scrolled = root.querySelector('.settings__content > .scroll > .scroll__content');
  expect(scrolled).not.toBeNull();
  const layouts = root.querySelectorAll('.layout-card');
  expect(layouts.length).toBeGreaterThan(1);
  layouts.forEach((card) => expect(scrolled!.contains(card)).toBe(true));
});
