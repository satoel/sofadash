import bosqueManifest from '../../../themes/bosque/theme.json';
import bosqueTokens from '../../../themes/bosque/tokens.json';
import brasaManifest from '../../../themes/brasa/theme.json';
import brasaTokens from '../../../themes/brasa/tokens.json';
import ciruelaManifest from '../../../themes/ciruela/theme.json';
import ciruelaTokens from '../../../themes/ciruela/tokens.json';
import contrasteManifest from '../../../themes/contraste/theme.json';
import contrasteCss from '../../../themes/contraste/theme.css?raw';
import contrasteTokens from '../../../themes/contraste/tokens.json';
import medianocheManifest from '../../../themes/medianoche/theme.json';
import medianocheTokens from '../../../themes/medianoche/tokens.json';
import sofadashManifest from '../../../themes/sofadash/theme.json';
import sofadashTokens from '../../../themes/sofadash/tokens.json';
import type { Theme, ThemeManifest, TokenTree } from './types';

export type { Theme } from './types';

const load = (manifest: unknown, tokens: TokenTree, css?: string): Theme => ({
  manifest: manifest as ThemeManifest,
  tokens,
  css,
});

export const defaultTheme = load(sofadashManifest, sofadashTokens);

export const themes: ReadonlyArray<Theme> = [
  defaultTheme,
  load(medianocheManifest, medianocheTokens),
  load(bosqueManifest, bosqueTokens),
  load(brasaManifest, brasaTokens),
  load(ciruelaManifest, ciruelaTokens),
  load(contrasteManifest, contrasteTokens, contrasteCss),
];

export function findTheme(id: string): Theme {
  return themes.filter((theme) => theme.manifest.id === id)[0] || defaultTheme;
}
