import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { DEBUG_COMBO, listenCombo } from './combos';
import { listenRemoteKeys } from './remote-keys';

const BACK = 10009;
const COMBO = [38, 38, 40, 40, 37, 39, 37, 39];
const key = (type: 'keydown' | 'keyup', keyCode: number) =>
  window.dispatchEvent(new KeyboardEvent(type, { keyCode }));

let stop = () => {};

beforeEach(() => {
  vi.useFakeTimers();
});
afterEach(() => {
  stop();
  vi.useRealTimers();
});

function remote() {
  const onPress = vi.fn();
  stop = listenRemoteKeys({ [BACK]: 'back' }, onPress);
  return onPress;
}

test('a held key counts once', () => {
  const onPress = remote();
  for (let i = 0; i < 20; i++) {
    key('keydown', BACK);
    vi.advanceTimersByTime(100);
  }
  expect(onPress).toHaveBeenCalledTimes(1);
});

test('two quick presses count twice', () => {
  const onPress = remote();
  key('keydown', BACK);
  key('keyup', BACK);
  key('keydown', BACK);
  expect(onPress).toHaveBeenCalledTimes(2);
});

test('a lost key up does not block the key forever', () => {
  const onPress = remote();
  key('keydown', BACK);
  vi.advanceTimersByTime(1000);
  key('keydown', BACK);
  expect(onPress).toHaveBeenCalledTimes(2);
});

function combo(codes: number[], pauseMs = 100) {
  const onCombo = vi.fn();
  stop = listenCombo(DEBUG_COMBO, onCombo);
  for (const code of codes) {
    key('keydown', code);
    vi.advanceTimersByTime(pauseMs);
  }
  return onCombo;
}

test('the debug combo works, even after other keys', () => {
  expect(combo(COMBO)).toHaveBeenCalledTimes(1);
  expect(combo([39, 38, ...COMBO])).toHaveBeenCalledTimes(1);
});

test('a wrong or slow combo does nothing', () => {
  expect(combo(COMBO.slice().reverse())).not.toHaveBeenCalled();
  expect(combo(COMBO, 3000)).not.toHaveBeenCalled();
});
