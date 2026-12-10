import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { createSettings } from '../settings';
import { createNotifications, POSITIONS, SIZES } from '.';
import { notificationFrom } from './event';
import { testNotification } from './tests';

const URL = 'http://ha.test:8123';

beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers();
});
afterEach(() => {
  vi.useRealTimers();
});

function setup() {
  const settings = createSettings();
  const playSound = vi.fn();
  const service = createNotifications(settings, playSound);
  const titles = () => service.store.get().map(({ title }) => title);
  return { ...service, settings, playSound, titles };
}

test('shows up with a sound, as the user chose, and goes away by itself', () => {
  const { show, store, settings, playSound, titles } = setup();
  settings.update('notifications', { position: 'top-left', size: 'l', seconds: 5, sound: 'tv' });
  show({ title: 'A' });
  expect(store.get()[0]!.look).toEqual({ position: 'top-left', size: 'l', transparency: 30 });
  expect(playSound).toHaveBeenCalledWith('tv');
  vi.advanceTimersByTime(4900);
  expect(titles()).toEqual(['A']);
  vi.advanceTimersByTime(200);
  expect(titles()).toEqual([]);
});

test('stays until closed, and the same tag takes its place', () => {
  const { show, dismiss, titles } = setup();
  show({ tag: 'x', title: 'A', seconds: 1 });
  show({ tag: 'x', title: 'B', seconds: null });
  vi.advanceTimersByTime(1000000);
  expect(titles()).toEqual(['B']);
  dismiss('x');
  expect(titles()).toEqual([]);
});

test('no more than three, and several at once sound like one', () => {
  const { show, titles, playSound } = setup();
  ['A', 'B', 'C', 'D'].forEach((title) => show({ title }));
  expect(titles()).toEqual(['B', 'C', 'D']);
  expect(playSound).toHaveBeenCalledTimes(1);
});

test('turned off, only those being tried out', () => {
  const { show, titles, settings } = setup();
  settings.update('notifications', { enabled: false });
  show({ title: 'A' });
  show({ title: 'B', isTest: true });
  expect(titles()).toEqual(['B']);
});

test('reads what an automation sends', () => {
  expect(
    notificationFrom(
      { title: ' T ', message: 58, image: 'camera.door', duration: '15', tag: 'x' },
      URL,
    ),
  ).toEqual({
    title: 'T',
    text: '58',
    cameraId: 'camera.door',
    image: '',
    seconds: 15,
    tag: 'event:x',
  });
  expect(notificationFrom({ title: 'T', image: '/local/a.png' }, URL)!.image).toBe(
    `${URL}/local/a.png`,
  );
  expect(notificationFrom({ title: 'T', image: 'javascript:alert(1)' }, URL)!.image).toBe('');
  expect(notificationFrom({ title: 'T', duration: 0 }, URL)!.seconds).toBeNull();
  expect(notificationFrom({ title: 'T' }, URL)).not.toHaveProperty('seconds');
  for (const nothing of [null, 'text', {}, { title: '  ' }, { title: {} }]) {
    expect(notificationFrom(nothing, URL)).toBeNull();
  }
});

test('the tests go through every position, size and format', () => {
  const seen = new Set<string>();
  for (let n = 0; n < 7 * 8 * 3; n++) {
    const { look } = testNotification(n, '');
    seen.add(`${n % 7} ${look!.position} ${look!.size}`);
  }
  expect(seen.size).toBe(7 * POSITIONS.length * SIZES.length);
});
