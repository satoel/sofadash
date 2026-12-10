/** A theme is only the looks (docs/themes.md): data, never code. Where things go is a layout. */
export type TokenTree = { [name: string]: string | number | TokenTree };

export interface ThemeManifest {
  id: string;
  name: string;
  version: string;
  author: string;
  description: string;
  sofadashApi: string;
  settings?: ColorSetting[];
}

/** A color the user picks in Settings, and the token it replaces. */
export interface ColorSetting {
  id: string;
  label: string;
  type: 'color';
  default: string;
  options: string[];
  /** Path, like 'color.accent'. */
  token: string;
}

export interface Theme {
  manifest: ThemeManifest;
  tokens: TokenTree;
  /** theme.css, as its author wrote it. */
  css?: string;
}
