import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { expect, test } from 'vitest';

/** Vitest runs from the root of the repo. */
const SRC = join(process.cwd(), 'app/src');

test('Settings scrolls every section, and no section scrolls on its own inside it', () => {
  const screen = readFileSync(join(SRC, 'screens/SettingsScreen.tsx'), 'utf8');
  expect(screen).toMatch(/<ScrollArea>\s*<Section \/>\s*<\/ScrollArea>/);
  const dir = join(SRC, 'screens/settings');
  for (const file of readdirSync(dir).filter((name) => /Section\.tsx$/.test(name))) {
    expect(readFileSync(join(dir, file), 'utf8'), file).not.toMatch(/ScrollArea|useReveal/);
  }
});

test('in the deck, Settings ends above the tabs, with room for the focus', () => {
  const css = readFileSync(join(SRC, 'styles/deck.css'), 'utf8');
  const rule = /\.deck--bar \.screen--settings \{([^}]*)\}/.exec(css);
  expect(rule).not.toBeNull();
  const room = /padding-bottom: calc\(var\(--space-safe-y\) \+ (\d+)px\)/.exec(rule?.[1] || '');
  // The bar: 16px over its line, the line and a 46px tab, and then some room for the focus.
  expect(Number(room?.[1])).toBeGreaterThanOrEqual(16 + 1 + 46 + 16);
  // The fixed height of the other screens that scroll would put it back under the tabs.
  expect(css).toMatch(/\.deck--bar \.settings__content > \.scroll \{\s*height: auto;/);
});
