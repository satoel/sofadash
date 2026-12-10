/** Where things go on a screen (docs/themes.md). What they look like is up to the theme. */
export type Space = 'sm' | 'md' | 'lg' | 'xl' | 'safe' | number;

export interface WidgetNode {
  widget: string;
  variant?: string;
  props?: Record<string, unknown>;
}

export interface ContainerNode {
  type: 'column' | 'row' | 'grid' | 'stack' | 'spacer';
  children?: LayoutNode[];
  gap?: Space;
  padding?: Space;
  align?: 'start' | 'center' | 'end' | 'stretch';
  justify?: 'start' | 'center' | 'end' | 'between';
  columns?: number;
  grow?: number;
  width?: number;
  height?: number;
}

export type LayoutNode = WidgetNode | ContainerNode;

export interface HomeLayout {
  id: string;
  name: string;
  home: LayoutNode;
}
