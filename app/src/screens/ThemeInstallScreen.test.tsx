import { init } from '@noriginmedia/norigin-spatial-navigation';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { AppContext, type AppContextValue } from '../app-context';
import { createStore } from '../services/store';
import { forgetInstalledThemes, saveTheme } from '../themes/installed';
import { defaultTheme } from '../themes';
import { ThemeInstallScreen } from './ThemeInstallScreen';

init({ useGetBoundingClientRect: true });

let root: HTMLElement;
const goTo = vi.fn();

/** Just what the screen and its header use. */
/** The linker's answers are loose here: the screen only reads them. */
function app(linker: Record<string, unknown>): AppContextValue {
  const settings = Object.assign(createStore({ hdmi: { floating: false } }), { update: vi.fn() });
  const hdmi = { store: createStore({ liveId: null, fresh: false }) };
  return { settings, hdmi, linker, goTo } as unknown as AppContextValue;
}

const show = async (value: AppContextValue, update?: string) => {
  await act(async () => {
    render(
      <AppContext.Provider value={value}>
        <ThemeInstallScreen update={update} />
      </AppContext.Provider>,
      root,
    );
  });
  await act(() => new Promise((done) => setTimeout(done, 0)));
};

beforeEach(() => {
  localStorage.clear();
  forgetInstalledThemes();
  root = document.createElement('div');
  document.body.appendChild(root);
});
afterEach(() => {
  render(null, root);
  root.remove();
  vi.unstubAllGlobals();
});

test('shows the code for the phone, and asks the service for a theme', async () => {
  const start = vi.fn<(...args: unknown[]) => Promise<string>>(
    async () => 'http://192.168.0.20:8099',
  );
  const poll = vi.fn(async () => ({ status: 'waiting' as const }));
  await show(app({ start, poll, stop: vi.fn(async () => {}) }));
  expect(start.mock.calls[0]![3]).toBe('theme');
  expect(root.textContent).toContain('192.168.0.20:8099');
  expect(root.textContent).toContain('Escribir en la tele');
});

test('says why an address from the phone is not a theme', async () => {
  const poll = vi.fn(async () => ({ status: 'done' as const, result: { theme: 'no es un tema' } }));
  await show(app({ start: async () => 'http://tv:8099', poll, stop: async () => {} }));
  expect(root.textContent).toContain('Esa dirección no parece un tema.');
  expect(root.textContent).toContain('Probar de nuevo');
});

test('only looks for a new version when asked, and offers it', async () => {
  saveTheme({
    theme: { ...defaultTheme, manifest: { ...defaultTheme.manifest, id: 'otro.tema' } },
    source: { kind: 'github', owner: 'otro', repo: 'tema', ref: '1.0.0', path: '' },
    installedAt: 0,
  });
  const fetcher = vi.fn(
    async () =>
      new Response(JSON.stringify({ versions: [{ version: '1.1.0' }, { version: '1.0.0' }] })),
  );
  vi.stubGlobal('fetch', fetcher);
  await show(app({}), 'otro.tema');
  expect(fetcher).toHaveBeenCalledTimes(1);
  expect(root.textContent).toContain('Hay una versión nueva: 1.1.0.');
  expect(root.textContent).toContain('Actualizar a 1.1.0');
});
