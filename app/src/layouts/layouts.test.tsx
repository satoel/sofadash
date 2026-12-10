import { render } from 'preact';
import { expect, test } from 'vitest';
import { DEFAULT_SETTINGS } from '../services/settings';
import { createWidgets } from '../widgets';
import { isNodeVisible, Layout, type WidgetCatalog } from './Layout';
import type { LayoutNode } from './types';
import { validateHome, validateLayout } from './validate';
import { defaultLayout, findLayout, layouts } from '.';

const widgets = Object.keys(
  createWidgets({
    house: null,
    choices: DEFAULT_SETTINGS.homeAssistant,
    hasHome: false,
    hasWeather: false,
  }),
);

test.each(layouts.map((layout) => [layout.name, layout] as const))(
  '%s is valid',
  (_name, layout) => {
    expect(validateHome(layout.home, widgets)).toEqual([]);
  },
);

test('a home without a way into Settings is not valid', () => {
  expect(validateHome({ widget: 'clock' }, widgets)).toEqual([
    'The home needs the "keyhints" widget',
  ]);
});

test('an unknown layout is the default one', () => {
  expect(findLayout('nothing')).toBe(defaultLayout);
});

const catalog: WidgetCatalog = {
  shown: { component: () => <b>shown</b> },
  hidden: { component: () => <b>hidden</b>, isVisible: () => false },
};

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
