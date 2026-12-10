import { expect, test } from 'vitest';
import { type Dock, movePinned, pinnedApps, setHidden, setPinned, visibleApps } from './dock';

const apps = ['Netflix', 'Otra', 'Moonlight', 'Jellyfin'].map((name) => ({
  id: name.toLowerCase(),
  name,
  show: true,
  iconPath: null,
}));
const untouched: Dock = { pinned: null, hidden: [] };
const pinned = (dock: Dock) => pinnedApps(apps, dock).map((app) => app.id);

test('suggests apps until the user pins one, keeping the suggested ones', () => {
  expect(pinned(untouched)).toEqual(['moonlight', 'jellyfin', 'netflix']);
  expect(pinned(setPinned(apps, untouched, 'otra', true))).toEqual([
    'moonlight',
    'jellyfin',
    'netflix',
    'otra',
  ]);
});

test('unpinning everything leaves the row empty, not suggested again', () => {
  let dock = untouched;
  for (const id of pinned(dock)) dock = setPinned(apps, dock, id, false);
  expect(pinned(dock)).toEqual([]);
});

test('moves within the row and stops at the ends', () => {
  const dock: Dock = { pinned: ['netflix', 'otra', 'jellyfin'], hidden: [] };
  expect(pinned(movePinned(apps, dock, 'otra', -1))).toEqual(['otra', 'netflix', 'jellyfin']);
  expect(pinned(movePinned(apps, dock, 'otra', 1))).toEqual(['netflix', 'jellyfin', 'otra']);
  expect(movePinned(apps, dock, 'netflix', -1)).toBe(dock);
  expect(movePinned(apps, dock, 'jellyfin', 1)).toBe(dock);
});

test('an uninstalled app is skipped but not forgotten', () => {
  const dock: Dock = { pinned: ['gone', 'netflix', 'otra'], hidden: [] };
  expect(pinned(dock)).toEqual(['netflix', 'otra']);
  const moved = movePinned(apps, dock, 'otra', -1);
  expect(pinned(moved)).toEqual(['otra', 'netflix']);
  expect(moved.pinned).toContain('gone');
});

test('hiding takes an app off the row, and it can come back', () => {
  const hidden = setHidden(apps, untouched, 'netflix', true);
  expect(pinned(hidden)).toEqual(['moonlight', 'jellyfin']);
  expect(visibleApps(apps, hidden)).toHaveLength(3);
  expect(visibleApps(apps, setHidden(apps, hidden, 'netflix', false))).toHaveLength(4);
});

test('of the apps with the same name, only one shows, unless the user wants more', () => {
  const twins = ['com.samsung.tv.cobalt', 'com.samsung.tv.cobalt-yt', 'x.other'].map((id) => ({
    id,
    name: 'YouTube',
    show: true,
    iconPath: '/icon.png',
  }));
  const shown = (dock: Dock) => visibleApps(twins, dock).map(({ id }) => id);
  expect(shown(untouched)).toEqual(['com.samsung.tv.cobalt-yt']);
  const kept = setHidden(twins, untouched, 'x.other', false);
  expect(shown(kept)).toEqual(['x.other']);
  expect(shown({ ...untouched, pinned: ['com.samsung.tv.cobalt-yt', 'x.other'] })).toHaveLength(2);
  expect(shown(setHidden(twins, kept, 'x.other', true))).toEqual(['com.samsung.tv.cobalt-yt']);
});
