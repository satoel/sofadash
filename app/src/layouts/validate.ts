const MAX_DEPTH = 8;
const MAX_NODES = 60;
const CONTAINERS = ['column', 'row', 'grid', 'stack', 'spacer'];

/** Those a layout can use. The same as in widgets/index.ts, which a test checks. */
export const WIDGETS = [
  'clock',
  'weather',
  'ha.status',
  'house.summary',
  'scenes',
  'launcher.row',
  'launcher.grid',
  'keyhints',
];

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

/** The widget with the way into Settings. Without it nobody could pick another layout. */
const REQUIRED_WIDGET = 'keyhints';

/** The same, for a whole home. */
export function validateHome(home: unknown, widgets: ReadonlyArray<string>): string[] {
  const problems = validateLayout(home, widgets);
  if (JSON.stringify(home).indexOf(`"widget":"${REQUIRED_WIDGET}"`) < 0) {
    problems.push(`The home needs the "${REQUIRED_WIDGET}" widget`);
  }
  return problems;
}

/** The layouts a theme brings: what is wrong with them, or an empty list. */
export function validateThemeLayouts(list: unknown): string[] {
  if (list === undefined) return [];
  if (!Array.isArray(list)) return ['layouts is not a list'];
  const problems: string[] = [];
  list.forEach((layout, index) => {
    const { id, name, home } = (layout || {}) as { id?: unknown; name?: unknown; home?: unknown };
    const where = `layout ${typeof id === 'string' ? id : index + 1}`;
    if (typeof id !== 'string' || !/^[\w-]{1,32}$/.test(id)) problems.push(`${where}: id`);
    if (typeof name !== 'string' || !name || name.length > 40) problems.push(`${where}: name`);
    for (const problem of validateHome(home, WIDGETS)) problems.push(`${where}: ${problem}`);
  });
  return problems;
}
