import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

/** Vitest runs from the root of the repo. */
const SRC = join(process.cwd(), 'app/src');
/** Drawn edge to edge on purpose: the video, the home's own layout, a pop-up over anything. */
const EDGE_TO_EDGE = ['home', 'interruption', 'player', 'player-problem'];

/** @param {string} dir @returns {string[]} */
function sources(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sources(path);
    return /\.tsx$/.test(entry.name) && !/\.test\./.test(entry.name) ? [path] : [];
  });
}

/** The name of every screen: its own, or the one it gives the form or the list it is drawn with. */
/** @returns {string[]} */
function screenNames() {
  const names = new Set();
  for (const file of sources(SRC)) {
    const code = readFileSync(file, 'utf8');
    for (const [, name] of code.matchAll(/<Screen\s+name="([a-z-]+)"/g)) names.add(name);
    for (const [, name] of code.matchAll(/<(?:FormScreen|EntityPickerScreen)\s+name="([a-z-]+)"/g))
      names.add(name);
  }
  return [...names].sort();
}

/** The selectors of the rule that keeps screens clear of the edges. */
/** @returns {string[]} */
function paddedSelectors() {
  const css = readFileSync(join(SRC, 'styles/base.css'), 'utf8');
  const rule = css
    .split('}')
    .filter((block) => block.indexOf('padding: var(--space-safe-y) var(--space-safe-x)') >= 0)[0];
  return rule
    .split('{')[0]
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .split(',')
    .map((selector) => selector.trim());
}

/** @param {string} name @param {string[]} selectors */
function isPadded(name, selectors) {
  const className = `screen--${name}`;
  return selectors.some((selector) => {
    if (selector === `.${className}`) return true;
    const part = /^\[class\*='(.+)'\]$/.exec(selector);
    return !!part && className.indexOf(part[1]) >= 0;
  });
}

test('finds the screens, those of forms included', () => {
  const names = screenNames();
  expect(names).toContain('settings');
  expect(names).toContain('moonlight-setup');
  expect(names).toContain('jellyfin-sign-in');
  expect(names).toContain('moonlight-wake');
});

test('every screen but those drawn edge to edge keeps clear of the edges of the TV', () => {
  const selectors = paddedSelectors();
  const missing = screenNames().filter(
    (name) => EDGE_TO_EDGE.indexOf(name) < 0 && !isPadded(name, selectors),
  );
  expect(missing).toEqual([]);
});
