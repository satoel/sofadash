import { render } from 'preact';
import { expect, test } from 'vitest';
import { settingValue, themeVariables } from './apply';
import { scopeCss, validateCss } from './css';
import { ThemeBoundary } from './ThemeBoundary';
import { tokensToCss } from './tokens';
import { contrast, validateTheme } from './validate';
import { defaultTheme, findTheme, themes } from '.';

test.each(themes.map((theme) => [theme.manifest.name, theme]))('%s is valid', (_name, theme) => {
  expect(validateTheme(theme)).toEqual([]);
});

test('an unknown theme is the default one', () => {
  expect(findTheme('nobody.nothing')).toBe(defaultTheme);
  expect(findTheme('sofadash.midnight').manifest.name).toBe('Medianoche');
});

test('a theme takes what it lacks from the default one, and its settings win', () => {
  const midnight = findTheme('sofadash.midnight');
  const accent = midnight.manifest.settings![0]!;
  const pick = (color: string) => ({
    id: 'sofadash.midnight',
    options: { 'sofadash.midnight': { accent: color } },
  });
  const variables = themeVariables(midnight, pick('#5EEAD4'));
  expect(variables['--color-bg']).toBe('#0B1020');
  expect(variables['--color-ok']).toBe('#5CD18B');
  expect(variables['--color-accent']).toBe('#5EEAD4');
  expect(settingValue(midnight, accent, pick('red'))).toBe(accent.default);
});

test.each([
  "@import 'x.css';",
  '.a { background: url(//evil.example) }',
  '.a { position : fixed }',
  '.a { position:/**/fixed }',
  '.a { color: red ! important }',
  '.a { position: f\\69xed }',
])('rejects the CSS %s', (css) => expect(validateCss(css)).toHaveLength(1));

test('the CSS of a theme only reaches inside the theme', () => {
  const css = scopeCss(
    '.a, html .b:not([x=","]) { color: red } @media screen { .c { color: red } } @font-face { font-family: x }',
    'me.mine',
  );
  expect(css.replace(/\s+/g, ' ').replace(/; }/g, ' }').trim()).toBe(
    '[data-theme="me.mine"] .a, [data-theme="me.mine"] html .b:not([x=","]) { color: red } ' +
      '@media screen { [data-theme="me.mine"] .c { color: red } }',
  );
});

test('tokens become CSS variables with units', () => {
  expect(
    tokensToCss({
      $comment: 'x',
      color: { textMuted: '#fff' },
      focus: { scale: 1.06, pressedMs: 80 },
      space: { md: 16 },
    }),
  ).toEqual({
    '--color-text-muted': '#fff',
    '--focus-scale': '1.06',
    '--focus-pressed-ms': '80ms',
    '--space-md': '16px',
  });
});

test('a theme that fails to draw is reported', () => {
  const errors: unknown[] = [];
  const Broken = () => {
    throw new Error('broken');
  };
  render(
    <ThemeBoundary onError={(error) => errors.push(error)}>
      <Broken />
    </ThemeBoundary>,
    document.createElement('div'),
  );
  expect(errors).toHaveLength(1);
});

test('a theme nobody could read is not valid', () => {
  expect(contrast('#000000', '#FFFFFF')).toBeCloseTo(21);
  const tokens = { color: { textMuted: '#333333' } };
  expect(validateTheme({ ...defaultTheme, tokens })).toHaveLength(3);
});
