import type { ComponentChildren, ComponentType, JSX } from 'preact';
import type { ContainerNode, LayoutNode, Space } from './types';

export interface WidgetProps {
  variant: string;
  props: Record<string, unknown>;
}

export interface WidgetCatalog {
  [name: string]: {
    component: ComponentType<WidgetProps>;
    /** False when its feature is off or it has nothing to show. Defaults to true. */
    isVisible?: () => boolean;
  };
}

const ALIGN = { start: 'flex-start', center: 'center', end: 'flex-end', stretch: 'stretch' };
const JUSTIFY = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  between: 'space-between',
};

function space(value: Space): string {
  if (typeof value === 'number') return `${value}px`;
  return value === 'safe' ? 'var(--space-safe-y) var(--space-safe-x)' : `var(--space-${value})`;
}

/** Containers with no visible widget inside are dropped, so a theme never leaves holes. */
export function isNodeVisible(node: LayoutNode, catalog: WidgetCatalog): boolean {
  if ('widget' in node) {
    const widget = catalog[node.widget];
    return !!widget && (!widget.isVisible || widget.isVisible());
  }
  return (node.children || []).some((child) => isNodeVisible(child, catalog));
}

function containerStyle(node: ContainerNode): JSX.CSSProperties {
  const style: JSX.CSSProperties = { boxSizing: 'border-box' };
  if (node.padding !== undefined) style.padding = space(node.padding);
  if (node.width !== undefined) style.width = `${node.width}px`;
  if (node.height !== undefined) style.height = `${node.height}px`;
  if (node.type === 'grid') {
    style.display = 'grid';
    style.gridTemplateColumns = `repeat(${node.columns || 1}, 1fr)`;
    if (node.gap !== undefined) style.gap = space(node.gap);
  } else if (node.type === 'stack') {
    style.display = 'grid';
  } else {
    style.display = 'flex';
    style.flexDirection = node.type === 'row' ? 'row' : 'column';
    if (node.align) style.alignItems = ALIGN[node.align];
    if (node.justify) style.justifyContent = JUSTIFY[node.justify];
  }
  return style;
}

/** Chromium 69 has no flexbox gap, so it becomes a margin on every child but the first. */
function childStyle(parent: ContainerNode, child: LayoutNode, index: number): JSX.CSSProperties {
  const style: JSX.CSSProperties = {};
  if ('type' in child) {
    if (child.type === 'spacer') style.flexGrow = 1;
    if (child.grow !== undefined) {
      style.flexGrow = child.grow;
      style.minWidth = 0;
    }
  }
  if (parent.type === 'stack') style.gridArea = '1 / 1';
  if (parent.gap !== undefined && index > 0) {
    if (parent.type === 'row') style.marginLeft = space(parent.gap);
    if (parent.type === 'column') style.marginTop = space(parent.gap);
  }
  return style;
}

export function Layout({
  node,
  catalog,
  fill,
}: {
  node: LayoutNode;
  catalog: WidgetCatalog;
  fill?: boolean;
}): JSX.Element | null {
  if ('widget' in node) {
    const widget = catalog[node.widget];
    if (!widget) return null;
    const Widget = widget.component;
    const variant = node.variant || '';
    return (
      <div class={`w-${node.widget.replace('.', '-')}${variant && ` v-${variant}`}`}>
        <Widget variant={variant} props={node.props || {}} />
      </div>
    );
  }
  const children = (node.children || []).filter(
    (child) => ('type' in child && child.type === 'spacer') || isNodeVisible(child, catalog),
  );
  const style = containerStyle(node);
  if (fill) style.height = '100%';
  return (
    <div style={style}>
      {children.map((child, index): ComponentChildren => (
        <div style={childStyle(node, child, index)} key={'widget' in child ? child.widget : index}>
          <Layout node={child} catalog={catalog} />
        </div>
      ))}
    </div>
  );
}
