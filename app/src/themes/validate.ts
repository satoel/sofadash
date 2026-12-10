import { validateCss } from './css';
import type { Theme } from './types';
import { defaultTheme } from '.';

/** RNF-08: readable from 3 m away. */
const MIN_CONTRAST = 4.5;
const TEXTS = ['text', 'textSoft', 'textMuted', 'accent'];
const BACKGROUNDS = ['bg', 'surface', 'surfaceFocus'];

/** Relative luminance, as WCAG defines it. */
function luminance(hex: string): number {
  const [red, green, blue] = [1, 3, 5].map((at) => {
    const value = parseInt(hex.slice(at, at + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * red! + 0.7152 * green! + 0.0722 * blue!;
}

export function contrast(one: string, other: string): number {
  const [dark, light] = [luminance(one), luminance(other)].sort((a, b) => a - b);
  return (light! + 0.05) / (dark! + 0.05);
}

/** Why a theme cannot be used, or an empty list if it can. */
export function validateTheme(theme: Theme): string[] {
  const problems = validateCss(theme.css || '');
  const colors = {
    ...(defaultTheme.tokens.color as Record<string, string>),
    ...(theme.tokens.color as Record<string, string> | undefined),
  };

  function check(name: string, color: string): void {
    for (const background of BACKGROUNDS) {
      // Written so that a color that is not #RRGGBB fails too.
      if (!(contrast(color, colors[background]!) >= MIN_CONTRAST)) {
        problems.push(`${name} ${color} is hard to read on ${background}`);
      }
    }
  }

  for (const name of TEXTS) check(name, colors[name]!);
  for (const { src } of theme.manifest.background ? theme.manifest.background.layers : []) {
    const svg = theme.assets[src];
    if (svg === undefined) problems.push(`Missing ${src}`);
    // The text goes straight over the picture.
    for (const color of new Set((svg || '').match(/#[0-9a-f]{6}\b/gi) || [])) {
      for (const name of ['text', 'textSoft', 'textMuted']) {
        if (contrast(colors[name]!, color) < MIN_CONTRAST) {
          problems.push(`${name} is hard to read on the ${color} of ${src}`);
        }
      }
    }
  }
  for (const { token, options } of theme.manifest.settings || []) {
    if (token === 'color.accent') options.forEach((color) => check('accent', color));
  }
  return problems;
}
