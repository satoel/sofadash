import { expect, test } from 'vitest';
import { applyNotices, type NoticesEvent } from './notices';

const event = (
  type: NoticesEvent['type'],
  ...all: Array<[id: string, message: string, at: string]>
): NoticesEvent => ({
  type,
  notifications: Object.assign(
    {},
    ...all.map(([id, message, created_at]) => ({
      [id]: { notification_id: id, title: null, message, created_at },
    })),
  ),
});

test('keeps the notices of Home Assistant, newest first', () => {
  let notices = applyNotices(
    [],
    event('current', ['a', 'A', '2026-01-01'], ['b', 'B', '2026-01-02']),
  );
  const ids = () => notices.map(({ id }) => id).join();
  expect(ids()).toBe('b,a');
  notices = applyNotices(notices, event('added', ['c', 'C', '2026-01-03']));
  expect(ids()).toBe('c,b,a');
  notices = applyNotices(notices, event('removed', ['b', 'B', '2026-01-02']));
  expect(ids()).toBe('c,a');
  expect(applyNotices(notices, event('current'))).toEqual([]);
});

test('reads Markdown as plain text', () => {
  const [notice] = applyNotices(
    [],
    event('added', ['a', '**Hay** una [versión\nnueva](/x) `1.2`', '']),
  );
  expect(notice!.text).toBe('Hay una versión nueva 1.2');
});

test('a comment nobody sees in Home Assistant brings a camera and a duration', () => {
  const read = (message: string) => applyNotices([], event('added', ['a', message, '']))[0]!;
  expect(read('Hola <!-- sofadash camera=camera.door duration=20 -->')).toEqual({
    id: 'a',
    title: '',
    text: 'Hola',
    camera: 'camera.door',
    duration: 20,
  });
  expect(read('Hola <!-- sofadash duration=0 -->').duration).toBe(0);
  // Some notices carry words from strangers.
  expect(read('A <!-- sofadash camera=http://x.test/a.png --> B')).toEqual({
    id: 'a',
    title: '',
    text: 'A B',
  });
  expect(read('A <!-- other camera=camera.door -->').camera).toBeUndefined();
});
