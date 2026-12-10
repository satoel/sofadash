const FORBIDDEN: ReadonlyArray<[RegExp, string]> = [
  // Escapes could spell any of the others in a way these patterns would miss.
  [/\\/, 'Escapes are not allowed'],
  [/@import/i, '@import is not allowed'],
  [/(url|image|image-set)\s*\(/i, 'url() is not allowed'],
  [/position\s*:\s*fixed/i, 'position: fixed is not allowed'],
  [/!\s*important/i, '!important is not allowed'],
];

/** Why a theme's CSS cannot be used, or an empty list if it can (docs/themes.md). */
export function validateCss(css: string): string[] {
  // Comments could split a forbidden word in two.
  const code = css.replace(/\/\*[\s\S]*?\*\//g, '');
  return FORBIDDEN.filter(([pattern]) => pattern.test(code)).map(([, problem]) => problem);
}

/** Splits a selector list on its commas, but not on those inside parentheses, brackets or quotes. */
function splitSelectors(list: string): string[] {
  const parts = [''];
  let depth = 0;
  let quote = '';
  for (const char of list) {
    if (quote) {
      if (char === quote) quote = '';
    } else if (char === '"' || char === "'") quote = char;
    else if (char === '(' || char === '[') depth++;
    else if (char === ')' || char === ']') depth--;
    else if (char === ',' && depth === 0) {
      parts.push('');
      continue;
    }
    parts[parts.length - 1] += char;
  }
  return parts;
}

function scopeRule(rule: CSSRule, scope: string): string {
  if (rule instanceof CSSStyleRule) {
    const selectors = splitSelectors(rule.selectorText).map((one) => `${scope} ${one.trim()}`);
    return `${selectors.join(', ')} { ${rule.style.cssText} }`;
  }
  if (rule instanceof CSSMediaRule) {
    return `@media ${rule.media.mediaText} { ${scopeRules(rule.cssRules, scope)} }`;
  }
  // Anything else (@keyframes, @font-face…) would reach beyond the theme.
  return '';
}

function scopeRules(rules: CSSRuleList, scope: string): string {
  return Array.from(rules, (rule) => scopeRule(rule, scope)).join('\n');
}

/**
 * Makes a theme's CSS apply only inside the element with its `data-theme`. The browser's own
 * parser does the reading: a broken rule is dropped instead of leaking out.
 */
export function scopeCss(css: string, themeId: string): string {
  const style = document.createElement('style');
  style.media = 'not all';
  style.textContent = css;
  document.head.appendChild(style);
  const scoped = scopeRules(style.sheet!.cssRules, `[data-theme="${themeId}"]`);
  document.head.removeChild(style);
  return scoped;
}
