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
import ondasManifest from '../../../themes/ondas/theme.json';
import ondasTokens from '../../../themes/ondas/tokens.json';
import ondasGlow from '../../../themes/ondas/assets/glow.svg?raw';
import ondasWave1 from '../../../themes/ondas/assets/wave-1.svg?raw';
import ondasWave2 from '../../../themes/ondas/assets/wave-2.svg?raw';
import ondasWave3 from '../../../themes/ondas/assets/wave-3.svg?raw';
import campoManifest from '../../../themes/campo/theme.json';
import campoTokens from '../../../themes/campo/tokens.json';
import campoSky from '../../../themes/campo/assets/sky.svg?raw';
import campoClouds from '../../../themes/campo/assets/clouds.svg?raw';
import campoGrassBack from '../../../themes/campo/assets/grass-back.svg?raw';
import campoGrassFront from '../../../themes/campo/assets/grass-front.svg?raw';
import campoFireflies1 from '../../../themes/campo/assets/fireflies-1.svg?raw';
import campoFireflies2 from '../../../themes/campo/assets/fireflies-2.svg?raw';
import campoPlantsLeft from '../../../themes/campo/assets/plants-left.svg?raw';
import campoPlantsRight from '../../../themes/campo/assets/plants-right.svg?raw';
import { installedThemes } from './installed';
import type { Theme, ThemeManifest, TokenTree } from './types';

export type { Theme } from './types';

const ondasAssets = {
  'assets/glow.svg': ondasGlow,
  'assets/wave-1.svg': ondasWave1,
  'assets/wave-2.svg': ondasWave2,
  'assets/wave-3.svg': ondasWave3,
};
const campoAssets = {
  'assets/sky.svg': campoSky,
  'assets/clouds.svg': campoClouds,
  'assets/grass-back.svg': campoGrassBack,
  'assets/grass-front.svg': campoGrassFront,
  'assets/fireflies-1.svg': campoFireflies1,
  'assets/fireflies-2.svg': campoFireflies2,
  'assets/plants-left.svg': campoPlantsLeft,
  'assets/plants-right.svg': campoPlantsRight,
};

const load = (
  manifest: unknown,
  tokens: TokenTree,
  { css, assets = {} }: { css?: string; assets?: Record<string, string> } = {},
): Theme => ({
  manifest: manifest as ThemeManifest,
  tokens,
  css,
  assets,
});

export const defaultTheme = load(sofadashManifest, sofadashTokens);

/** The themes that come with Sofadash. */
export const themes: ReadonlyArray<Theme> = [
  defaultTheme,
  load(medianocheManifest, medianocheTokens),
  load(bosqueManifest, bosqueTokens),
  load(brasaManifest, brasaTokens),
  load(ciruelaManifest, ciruelaTokens),
  load(ondasManifest, ondasTokens, { assets: ondasAssets }),
  load(campoManifest, campoTokens, { assets: campoAssets }),
  load(contrasteManifest, contrasteTokens, { css: contrasteCss }),
];

/** Those that come with it, then those the user installed. */
export function allThemes(): Theme[] {
  return themes.concat(
    installedThemes()
      .get()
      .map(({ theme }) => theme),
  );
}

export function findTheme(id: string): Theme {
  return allThemes().filter((theme) => theme.manifest.id === id)[0] || defaultTheme;
}
