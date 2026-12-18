import type { SettingsService, ThemeChoices } from '../services/settings';
import { scopeCss, validateCss } from './css';
import { tokensToCss } from './tokens';
import type { ColorSetting, Theme, TokenTree } from './types';
import { installedThemes } from './installed';
import { defaultTheme, findTheme } from '.';

/** What the user picked for a theme's setting, if the theme still offers it. */
export function settingValue(theme: Theme, setting: ColorSetting, choices: ThemeChoices): string {
  const chosen = (choices.options[theme.manifest.id] || {})[setting.id];
  return chosen && setting.options.indexOf(chosen) >= 0 ? chosen : setting.default;
}

/** The accent in use, which the theme's pictures can be drawn with. */
export function accentOf(theme: Theme, choices: ThemeChoices): string {
  return themeVariables(theme, choices)['--color-accent']!;
}

/** 'color.accent' becomes { color: { accent: value } }. */
function tokenAt(path: string, value: string): TokenTree {
  return path
    .split('.')
    .reduceRight<string | TokenTree>((tree, name) => ({ [name]: tree }), value) as TokenTree;
}

/** Every CSS variable of a theme. Tokens it does not define come from the default one. */
export function themeVariables(theme: Theme, choices: ThemeChoices): Record<string, string> {
  const variables = { ...tokensToCss(defaultTheme.tokens), ...tokensToCss(theme.tokens) };
  for (const setting of theme.manifest.settings || []) {
    Object.assign(
      variables,
      tokensToCss(tokenAt(setting.token, settingValue(theme, setting, choices))),
    );
  }
  return variables;
}

/** Keeps the page dressed in the chosen theme. */
export function watchTheme(settings: SettingsService): void {
  const style = document.createElement('style');
  document.head.appendChild(style);
  let applied: ThemeChoices | null = null;
  let appliedTheme: Theme | null = null;

  function apply(): void {
    const choices = settings.get().theme;
    const theme = findTheme(choices.id);
    // An update of an installed theme brings a new object with the same id.
    if (choices === applied && theme === appliedTheme) return;
    applied = choices;
    appliedTheme = theme;
    const variables = themeVariables(theme, choices);
    for (const name of Object.keys(variables)) {
      document.documentElement.style.setProperty(name, variables[name]!);
    }
    const { css = '' } = theme;
    style.textContent = validateCss(css).length ? '' : scopeCss(css, theme.manifest.id);
  }

  apply();
  settings.subscribe(apply);
  installedThemes().subscribe(apply);
}
