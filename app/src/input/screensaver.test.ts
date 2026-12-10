import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createScreensaver } from './screensaver';

const MINUTE = 60000;
let stop = () => {};
let timeout: number | null = MINUTE;
let isAllowed = true;

const key = (type: 'keydown' | 'keyup', keyCode = 13) =>
  window.dispatchEvent(new KeyboardEvent(type, { keyCode, cancelable: true }));

function setup() {
  const saver = createScreensaver({ timeoutMs: () => timeout, isAllowed: () => isAllowed });
  stop = saver.start();
  const heard = vi.fn();
  window.addEventListener('keydown', heard);
  return { saver, heard, isShown: () => saver.store.get() };
}

beforeEach(() => {
  vi.useFakeTimers();
  timeout = MINUTE;
  isAllowed = true;
});
afterEach(() => {
  stop();
  vi.useRealTimers();
});

test('shows up after a while without keys', () => {
  const { isShown } = setup();
  vi.advanceTimersByTime(MINUTE - 2000);
  key('keydown');
  vi.advanceTimersByTime(MINUTE - 2000);
  expect(isShown()).toBe(false);
  vi.advanceTimersByTime(3000);
  expect(isShown()).toBe(true);
});

test('never by itself if it is off, or somebody is watching', () => {
  const { isShown } = setup();
  timeout = null;
  vi.advanceTimersByTime(10 * MINUTE);
  expect(isShown()).toBe(false);
  timeout = MINUTE;
  isAllowed = false;
  vi.advanceTimersByTime(10 * MINUTE);
  expect(isShown()).toBe(false);
  // Having stopped watching, the wait starts over.
  isAllowed = true;
  vi.advanceTimersByTime(MINUTE / 2);
  expect(isShown()).toBe(false);
});

test('any key ends it and does nothing else, even held', () => {
  const { saver, heard, isShown } = setup();
  saver.show();
  vi.advanceTimersByTime(5000);
  for (let i = 0; i < 10; i++) {
    key('keydown');
    vi.advanceTimersByTime(100);
  }
  expect(isShown()).toBe(false);
  expect(heard).not.toHaveBeenCalled();
  key('keyup');
  key('keydown');
  expect(heard).toHaveBeenCalledTimes(1);
});

test('the key that starts it does not end it', () => {
  const { saver, isShown } = setup();
  key('keydown');
  saver.show();
  for (let i = 0; i < 5; i++) {
    vi.advanceTimersByTime(100);
    key('keydown');
  }
  key('keyup');
  expect(isShown()).toBe(true);
});

test('a key up that gets lost does not leave the remote deaf', () => {
  const { saver, heard } = setup();
  saver.show();
  vi.advanceTimersByTime(5000);
  key('keydown');
  vi.advanceTimersByTime(2000);
  key('keydown');
  expect(heard).toHaveBeenCalledTimes(1);
});
