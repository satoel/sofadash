import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { listenNotificationKeys } from './notification-keys';

const OK = 13;
const BACK = 10009;
let stop = () => {};
const heard = vi.fn();
const onHeard = () => heard();

const key = (type: 'keydown' | 'keyup', keyCode: number) =>
  window.dispatchEvent(new KeyboardEvent(type, { keyCode, cancelable: true }));

function setup() {
  const action = vi.fn();
  const state = { isShown: false };
  stop = listenNotificationKeys({ [BACK]: 'back' }, (name) =>
    state.isShown ? () => action(name) : null,
  );
  window.addEventListener('keydown', onHeard);
  return { action, state };
}

beforeEach(() => {
  vi.useFakeTimers();
  heard.mockClear();
});
afterEach(() => {
  stop();
  window.removeEventListener('keydown', onHeard);
  vi.useRealTimers();
});

test('takes a whole press, however long', () => {
  const { action, state } = setup();
  state.isShown = true;
  key('keydown', OK);
  state.isShown = false;
  key('keydown', OK);
  key('keydown', OK);
  key('keyup', OK);
  expect(action.mock.calls).toEqual([['ok']]);
  expect(heard).not.toHaveBeenCalled();
  key('keydown', OK);
  expect(heard).toHaveBeenCalledTimes(1);
});

test('leaves alone a press that was going on, and the other keys', () => {
  const { action, state } = setup();
  key('keydown', BACK);
  state.isShown = true;
  key('keydown', BACK);
  key('keyup', BACK);
  key('keydown', 40);
  key('keyup', 40);
  expect(action).not.toHaveBeenCalled();
  expect(heard).toHaveBeenCalledTimes(3);
  key('keydown', BACK);
  expect(action).toHaveBeenCalledWith('back');
});
