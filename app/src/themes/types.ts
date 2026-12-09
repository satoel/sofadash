/** Theme data, as documented in docs/themes.md. Themes never carry code. */
export type TokenTree = { [name: string]: string | number | TokenTree };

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

export interface ThemeManifest {
  id: string;
  name: string;
  version: string;
  author: string;
  sofadashApi: string;
}

export interface Theme {
  manifest: ThemeManifest;
  tokens: TokenTree;
  layouts: { home: LayoutNode };
}
