import { init } from '@noriginmedia/norigin-spatial-navigation';
import { render } from 'preact';
import { act } from 'preact/test-utils';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { AppContext, type AppContextValue } from '../app-context';
import { createStore } from '../services/store';
import { FormScreen } from './FormScreen';

init({ useGetBoundingClientRect: true });

let root: HTMLElement;

/** Just what the screen and its header use. */
function app(): AppContextValue {
  const settings = Object.assign(createStore({ hdmi: { floating: false } }), { update: vi.fn() });
  const hdmi = { store: createStore({ liveId: null, fresh: false }) };
  return { settings, hdmi, goTo: vi.fn() } as unknown as AppContextValue;
}

const show = async (initial: string) => {
  await act(async () => {
    render(
      <AppContext.Provider value={app()}>
        <FormScreen
          name="moonlight-setup"
          path="Inicio › Ajustes › Moonlight"
          fields={[
            { id: 'address', title: 'Dirección de la PC', placeholder: '192.168.0.20', initial },
            { id: 'password', title: 'Contraseña', isSecret: true },
          ]}
          onSubmit={async () => null}
        />
      </AppContext.Provider>,
      root,
    );
  });
};

/** The leaf whose text is exactly this. */
const find = (text: string) =>
  [...root.querySelectorAll('*')].filter(
    (node) => node.children.length === 0 && node.textContent === text,
  )[0] as HTMLElement | undefined;

beforeEach(() => {
  root = document.createElement('div');
  document.body.appendChild(root);
});
afterEach(() => {
  render(null, root);
  root.remove();
});

test('draws the form clear of the edges, named for its screen', async () => {
  await show('');
  expect(root.querySelector('.screen--moonlight-setup')).toBeTruthy();
});

test('keeps what is typed on one line that can be cut at its start', async () => {
  const long = 'http://192.168.100.200:47990/una-direccion-muy-larga';
  await show(long);
  const line = root.querySelector('.typing__text > .typing__line');
  expect(line && line.textContent).toBe(long);
});

test('shows the example while nothing is typed', async () => {
  await show('');
  expect(root.querySelector('.typing__line .typing__placeholder')!.textContent).toBe(
    '192.168.0.20',
  );
});

test('puts Siguiente beside the keyboard, not under it', async () => {
  await show('192.168.0.20');
  const next = find('Siguiente');
  expect(next).toBeTruthy();
  expect(next!.closest('.typing__side')).toBeTruthy();
  expect(next!.closest('.typing__keyboard')).toBeNull();
});
