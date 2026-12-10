import gridLayout from '../../../themes/grilla/layouts/home.json';
import gridManifest from '../../../themes/grilla/theme.json';
import gridCss from '../../../themes/grilla/theme.css?raw';
import gridTokens from '../../../themes/grilla/tokens.json';
import homeLayout from '../../../themes/sofadash/layouts/home.json';
import manifest from '../../../themes/sofadash/theme.json';
import tokens from '../../../themes/sofadash/tokens.json';
import type { LayoutNode, Theme, ThemeManifest } from './types';

export type { Theme } from './types';

export const defaultTheme: Theme = {
  manifest: manifest as ThemeManifest,
  tokens,
  layouts: { home: homeLayout as LayoutNode },
};

const grid: Theme = {
  manifest: gridManifest as ThemeManifest,
  tokens: gridTokens,
  layouts: { home: gridLayout as LayoutNode },
  css: gridCss,
};

export const themes: ReadonlyArray<Theme> = [defaultTheme, grid];

export function findTheme(id: string): Theme {
  return themes.filter((theme) => theme.manifest.id === id)[0] || defaultTheme;
}
