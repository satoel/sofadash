import type { TokenTree } from './types';

const kebab = (name: string) => name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);

function toCssValue(name: string, value: string | number): string {
  if (typeof value === 'string') return value;
  if (/Ms$/.test(name)) return `${value}ms`;
  if (/scale$/i.test(name)) return String(value);
  return `${value}px`;
}

/** { color: { textMuted } } becomes { '--color-text-muted' }. */
export function tokensToCss(tokens: TokenTree, prefix = '-'): Record<string, string> {
  const css: Record<string, string> = {};
  for (const name of Object.keys(tokens)) {
    if (name[0] === '$') continue;
    const value = tokens[name]!;
    const key = `${prefix}-${kebab(name)}`;
    if (typeof value === 'object') Object.assign(css, tokensToCss(value, key));
    else css[key] = toCssValue(name, value);
  }
  return css;
}

/** Tokens missing from a theme fall back to the base ones. */
export function applyTokens(element: HTMLElement, base: TokenTree, tokens: TokenTree): void {
  const css = { ...tokensToCss(base), ...tokensToCss(tokens) };
  for (const name of Object.keys(css)) element.style.setProperty(name, css[name]!);
}
