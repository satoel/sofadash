import homeLayout from '../../../themes/sofadash/layouts/home.json';
import manifest from '../../../themes/sofadash/theme.json';
import tokens from '../../../themes/sofadash/tokens.json';
import type { LayoutNode, Theme } from './types';

export type { Theme } from './types';

export const defaultTheme: Theme = {
  manifest,
  tokens,
  layouts: { home: homeLayout as LayoutNode },
};
