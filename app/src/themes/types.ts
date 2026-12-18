import type { HomeLayout } from '../layouts/types';

/** A theme is only the looks (docs/themes.md): data, never code. Where things go is a layout. */
export type TokenTree = { [name: string]: string | number | TokenTree };

export interface ThemeManifest {
  id: string;
  name: string;
  version: string;
  author: string;
  description: string;
  sofadashApi: string;
  /** Files of the theme. tokens.json if missing. */
  tokens?: string;
  styles?: string[];
  /** Layouts it brings (ADR-017), each a JSON file like layouts/rows.json. */
  layouts?: string[];
  preview?: string;
  settings?: ColorSetting[];
  background?: { layers: BackgroundLayer[] };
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
  /** Text of its SVG files, by path. */
  assets: Record<string, string>;
  layouts?: HomeLayout[];
}

/** A picture of the theme, in stage pixels, and how it moves. The app does the moving. */
export interface BackgroundLayer {
  /** An SVG. `$accent` in it stands for the accent color. */
  src: string;
  left: number;
  top: number;
  width: number;
  height: number;
  motion: 'none' | 'scroll' | 'scroll-back' | 'drift' | 'sway' | 'twinkle';
  seconds?: number;
}
