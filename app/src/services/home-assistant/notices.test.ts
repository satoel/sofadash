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
