import { init } from '@noriginmedia/norigin-spatial-navigation';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { AppContext, type AppContextValue } from '../app-context';
import { createStore } from '../services/store';
import { LinkScreen } from './LinkScreen';

init({ useGetBoundingClientRect: true });

let root: HTMLElement;

/** Just what the screen, its header and the phone code use. */
function app(linker: Record<string, unknown>, link = vi.fn(async () => {})) {
  const settings = Object.assign(createStore({ hdmi: { floating: false } }), { update: vi.fn() });
  const hdmi = { store: createStore({ liveId: null, fresh: false }) };
  const goTo = vi.fn();
  const value = { settings, hdmi, linker, goTo, home: { link } } as unknown as AppContextValue;
  return { value, goTo, link };
}

const show = async (value: AppContextValue) => {
  await act(async () => {
    render(
      <AppContext.Provider value={value}>
        <LinkScreen from="settings" />
      </AppContext.Provider>,
      root,
    );
  });
  await act(() => new Promise((done) => setTimeout(done, 0)));
};

beforeEach(() => {
  root = document.createElement('div');
  document.body.appendChild(root);
});
afterEach(() => {
  render(null, root);
  root.remove();
});

test('links what the phone sends and goes back to Settings', async () => {
  const result = { url: 'http://ha.local:8123', token: 'secret' };
  const { value, goTo, link } = app({
    start: async () => 'http://192.168.0.20:8099',
    poll: async () => ({ status: 'done', result }),
    stop: async () => {},
  });
  await show(value);
  expect(link).toHaveBeenCalledWith(result);
  expect(goTo).toHaveBeenCalledWith(expect.objectContaining({ name: 'settings' }));
});

test('says when the code ran out, and starts over with a new one', async () => {
  const start = vi.fn(async () => 'http://192.168.0.20:8099');
  const { value } = app({ start, poll: async () => ({ status: 'gone' }), stop: async () => {} });
  await show(value);
  expect(root.textContent).toContain('El código venció.');
  expect(root.textContent).not.toContain('192.168.0.20:8099');
  const retry = [...root.querySelectorAll('*')].filter(
    (node) => node.children.length === 0 && node.textContent === 'Probar de nuevo',
  )[0] as HTMLElement;
  expect(retry).toBeTruthy();
  expect(start).toHaveBeenCalledTimes(1);
});
