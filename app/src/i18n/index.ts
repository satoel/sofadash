import { de } from './de';
import { en } from './en';
import { ja } from './ja';
import { ru } from './ru';
import { zh } from './zh';

/** Every text of the interface, in Spanish. */
export type Text = keyof typeof en;
export type Dictionary = Record<Text, string>;

/** Each one in its own words, for whoever cannot read the current one. */
export const LANGUAGES = [
  { id: 'es', name: 'Español' },
  { id: 'en', name: 'English' },
  { id: 'zh', name: '简体中文' },
  { id: 'ja', name: '日本語' },
  { id: 'de', name: 'Deutsch' },
  { id: 'ru', name: 'Русский' },
] as const;

export type Language = (typeof LANGUAGES)[number]['id'];

const DICTIONARIES: Record<Language, Dictionary | null> = { es: null, en, zh, ja, de, ru };

let language: Language = 'es';

export function currentLanguage(): Language {
  return language;
}

/** Texts are looked up while rendering, so whoever calls this has to render everything again. */
export function setLanguage(next: Language): void {
  language = next;
  // Japanese and Chinese share characters that are drawn differently.
  document.documentElement.lang = next === 'zh' ? 'zh-Hans' : next;
}

export function t(text: Text, values: Record<string, string | number> = {}): string {
  const dictionary = DICTIONARIES[language];
  const translated = dictionary ? dictionary[text] : text;
  return translated.replace(/\{(\w+)\}/g, (hole, name) =>
    name in values ? String(values[name]) : hole,
  );
}

/** For names that come as data (themes, layouts): those that are not known stay as they are. */
export function tName(name: string): string {
  return name in en ? t(name as Text) : name;
}

/** Where a screen is: "Home / Settings". */
export function trail(...steps: string[]): string {
  return steps.map(tName).join(' / ');
}

/** The TV's own language, if there is a translation. */
export function preferredLanguage(wanted: string = navigator.language || ''): Language {
  const code = wanted.slice(0, 2).toLowerCase();
  const known = LANGUAGES.filter(({ id }) => id === code)[0];
  return known ? known.id : 'en';
}
