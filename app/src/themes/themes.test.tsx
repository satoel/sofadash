import { render } from 'preact';
import { expect, test } from 'vitest';
import { createWidgets } from '../widgets';
import { isNodeVisible, Layout, type WidgetCatalog } from './Layout';
import { ThemeBoundary } from './ThemeBoundary';
import { tokensToCss } from './tokens';
import type { LayoutNode } from './types';
import { validateLayout } from './validate';
import { defaultTheme } from '.';

const catalog: WidgetCatalog = {
  shown: { component: () => <b>shown</b> },
  hidden: { component: () => <b>hidden</b>, isVisible: () => false },
};

test('the default theme is valid', () => {
  expect(
    validateLayout(defaultTheme.layouts.home, Object.keys(createWidgets(null, false))),
  ).toEqual([]);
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
