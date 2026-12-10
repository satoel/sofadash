import { render } from 'preact';
import { expect, test } from 'vitest';
import { createWidgets } from '../widgets';
import { settingValue, themeVariables } from './apply';
import { scopeCss, validateCss } from './css';
import { isNodeVisible, Layout, type WidgetCatalog } from './Layout';
import { ThemeBoundary } from './ThemeBoundary';
import { tokensToCss } from './tokens';
import type { LayoutNode } from './types';
import { validateLayout, validateTheme } from './validate';
import { defaultTheme, findTheme, themes } from '.';

const catalog: WidgetCatalog = {
  shown: { component: () => <b>shown</b> },
  hidden: { component: () => <b>hidden</b>, isVisible: () => false },
};

const widgets = Object.keys(createWidgets(null, false));

test.each(themes.map((theme) => [theme.manifest.name, theme]))('%s is valid', (_name, theme) => {
  expect(validateTheme(theme, widgets)).toEqual([]);
});

test('a theme without a way into Settings is not valid', () => {
  const trap = { ...defaultTheme, layouts: { home: { widget: 'clock' } } };
  expect(validateTheme(trap, widgets)).toEqual(['The home needs the "keyhints" widget']);
});

test('an unknown theme is the default one', () => {
  expect(findTheme('nobody.nothing')).toBe(defaultTheme);
  expect(findTheme('sofadash.grid').manifest.name).toBe('Grilla');
});

test('a theme takes what it lacks from the default one, and its settings win', () => {
  const grid = findTheme('sofadash.grid');
  const accent = grid.manifest.settings![0]!;
  const pick = (color: string) => ({
    id: 'sofadash.grid',
    options: { 'sofadash.grid': { accent: color } },
  });
  const variables = themeVariables(grid, pick('#8FD9A8'));
  expect(variables['--color-bg']).toBe('#0D1117');
  expect(variables['--color-text']).toBe('#F3F4F6');
  expect(variables['--color-accent']).toBe('#8FD9A8');
  expect(settingValue(grid, accent, pick('red'))).toBe(accent.default);
});

test.each([
  "@import 'x.css';",
  '.a { background: url(//evil.example) }',
  '.a { position : fixed }',
  '.a { position:/**/fixed }',
  '.a { color: red ! important }',
  '.a { position: f\\69xed }',
])('rejects the CSS %s', (css) => expect(validateCss(css)).toHaveLength(1));

test('the CSS of a theme only reaches inside the theme', () => {
  const css = scopeCss(
    '.a, html .b:not([x=","]) { color: red } @media screen { .c { color: red } } @font-face { font-family: x }',
    'me.mine',
  );
  expect(css.replace(/\s+/g, ' ').replace(/; }/g, ' }').trim()).toBe(
    '[data-theme="me.mine"] .a, [data-theme="me.mine"] html .b:not([x=","]) { color: red } ' +
      '@media screen { [data-theme="me.mine"] .c { color: red } }',
  );
});

test('rejects unknown widgets, containers and oversized layouts', () => {
  expect(validateLayout({ widget: 'nope' }, [])).toEqual(['Unknown widget "nope"']);
  expect(validateLayout({ type: 'table' }, [])).toEqual(['Unknown container "table"']);
  expect(validateLayout(null, [])).toHaveLength(1);
  const many = { type: 'row', children: Array(60).fill({ type: 'spacer' }) };
  expect(validateLayout(many, [])).toEqual(['Layout has 61 nodes, over 60']);
  let deep: unknown = { type: 'row' };
  for (let i = 0; i < 8; i++) deep = { type: 'row', children: [deep] };
  expect(validateLayout(deep, [])).toEqual(['Layout is deeper than 8 levels']);
});

test('tokens become CSS variables with units', () => {
  expect(
    tokensToCss({
      $comment: 'x',
      color: { textMuted: '#fff' },
      focus: { scale: 1.06, pressedMs: 80 },
      space: { md: 16 },
    }),
  ).toEqual({
    '--color-text-muted': '#fff',
    '--focus-scale': '1.06',
    '--focus-pressed-ms': '80ms',
    '--space-md': '16px',
  });
});

test('containers without visible widgets are not drawn', () => {
  const empty: LayoutNode = {
    type: 'column',
    children: [{ type: 'row', children: [{ widget: 'hidden' }, { type: 'spacer' }] }],
  };
  expect(isNodeVisible(empty, catalog)).toBe(false);

  const root = document.createElement('div');
  const node: LayoutNode = { type: 'column', gap: 'md', children: [empty, { widget: 'shown' }] };
  render(<Layout node={node} catalog={catalog} />, root);
  expect(root.textContent).toBe('shown');
  // The first visible child gets no gap.
  expect(root.querySelector<HTMLElement>('.w-shown')!.parentElement!.style.marginTop).toBe('');
});

test('a theme that fails to draw is reported', () => {
  const errors: unknown[] = [];
  const Broken = () => {
    throw new Error('broken');
  };
  render(
    <ThemeBoundary onError={(error) => errors.push(error)}>
      <Broken />
    </ThemeBoundary>,
    document.createElement('div'),
  );
  expect(errors).toHaveLength(1);
});
