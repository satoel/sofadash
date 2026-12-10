import { validateCss } from './css';
import type { Theme } from './types';

const MAX_DEPTH = 8;
const MAX_NODES = 60;
const CONTAINERS = ['column', 'row', 'grid', 'stack', 'spacer'];

/** Why a layout cannot be used, or an empty list if it can (docs/themes.md). */
export function validateLayout(layout: unknown, widgets: ReadonlyArray<string>): string[] {
  const problems: string[] = [];
  let nodes = 0;

  function visit(node: unknown, depth: number): void {
    nodes++;
    if (depth > MAX_DEPTH) {
      problems.push(`Layout is deeper than ${MAX_DEPTH} levels`);
      return;
    }
    if (typeof node !== 'object' || node === null) {
      problems.push('Layout node is not an object');
      return;
    }
    const { widget, type, children } = node as {
      widget?: unknown;
      type?: unknown;
      children?: unknown;
    };
    if (widget !== undefined) {
      if (widgets.indexOf(widget as string) < 0) problems.push(`Unknown widget "${widget}"`);
      return;
    }
    if (CONTAINERS.indexOf(type as string) < 0) problems.push(`Unknown container "${type}"`);
    if (children === undefined) return;
    if (Array.isArray(children)) children.forEach((child) => visit(child, depth + 1));
    else problems.push('Layout children must be a list');
  }

  visit(layout, 1);
  if (nodes > MAX_NODES) problems.push(`Layout has ${nodes} nodes, over ${MAX_NODES}`);
  return problems;
}

/** The widget with the way into Settings. Without it nobody could pick another theme. */
const REQUIRED_WIDGET = 'keyhints';

/** Why a theme cannot be used, or an empty list if it can. */
export function validateTheme(theme: Theme, widgets: ReadonlyArray<string>): string[] {
  const { home } = theme.layouts;
  const problems = validateLayout(home, widgets).concat(validateCss(theme.css || ''));
  if (JSON.stringify(home).indexOf(`"widget":"${REQUIRED_WIDGET}"`) < 0) {
    problems.push(`The home needs the "${REQUIRED_WIDGET}" widget`);
  }
  return problems;
}
