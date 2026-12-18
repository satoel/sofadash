/** Built in themes have ids like sofadash.forest: nobody else can take them. */
export const RESERVED_AUTHOR = 'sofadash';
export const THEME_ID = /^[a-z0-9][a-z0-9-]{0,30}\.[a-z0-9][a-z0-9-]{0,30}$/;
const COLOR = /^#[0-9a-fA-F]{6}$/;
const TOKEN_PATH = /^[a-zA-Z]+(\.[a-zA-Z]+){1,3}$/;
const MOTIONS = ['none', 'scroll', 'scroll-back', 'drift', 'sway', 'twinkle'];
const MAX_TOKENS = 300;
const MAX_DEPTH = 4;
/** A token is a value for CSS: nothing that could fetch something or end the declaration. */
const UNSAFE_TOKEN = /url\s*\(|image(-set)?\s*\(|\\|[;{}<>@]|!\s*important|expression|javascript:/i;

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isText = (value: unknown, max: number, min = 1): value is string =>
  typeof value === 'string' && value.trim().length >= min && value.length <= max;

/** A file inside the theme: "assets/sky.svg", never "../x" or "/x". */
export function isThemePath(path: unknown, extension: string): path is string {
  if (typeof path !== 'string' || path.length > 120) return false;
  const parts = path.split('/');
  return (
    parts.every((part) => /^[\w.-]+$/.test(part) && part !== '.' && part !== '..') &&
    new RegExp(`\\.${extension}$`, 'i').test(path)
  );
}

const isNumber = (value: unknown, min: number, max: number): value is number =>
  typeof value === 'number' && isFinite(value) && value >= min && value <= max;

function checkSettings(settings: unknown, problems: string[]): void {
  if (settings === undefined) return;
  if (!Array.isArray(settings) || settings.length > 6) {
    problems.push('settings has to be a list of 6 or less');
    return;
  }
  settings.forEach((setting: unknown, index) => {
    const where = `settings[${index}]`;
    if (!isObject(setting)) return problems.push(`${where} is not an object`);
    if (!isText(setting.id, 32) || !/^[\w-]+$/.test(setting.id)) problems.push(`${where}.id`);
    if (!isText(setting.label, 40)) problems.push(`${where}.label`);
    if (setting.type !== 'color') problems.push(`${where}.type has to be "color"`);
    if (!isText(setting.token, 60) || !TOKEN_PATH.test(setting.token)) {
      problems.push(`${where}.token has to be a path like color.accent`);
    }
    const options = setting.options;
    if (
      !Array.isArray(options) ||
      !options.length ||
      options.length > 8 ||
      !options.every((color) => typeof color === 'string' && COLOR.test(color))
    ) {
      problems.push(`${where}.options has to be 1 to 8 colors like #F5B95B`);
    } else if (options.indexOf(setting.default) < 0) {
      problems.push(`${where}.default has to be one of its options`);
    }
  });
}

function checkBackground(background: unknown, problems: string[]): void {
  if (background === undefined) return;
  const layers = isObject(background) ? background.layers : undefined;
  if (!Array.isArray(layers) || layers.length > 12) {
    problems.push('background.layers has to be a list of 12 or less');
    return;
  }
  layers.forEach((layer: unknown, index) => {
    const where = `background.layers[${index}]`;
    if (!isObject(layer)) return problems.push(`${where} is not an object`);
    if (!isThemePath(layer.src, 'svg')) problems.push(`${where}.src has to be an SVG of the theme`);
    if (!isNumber(layer.left, -4000, 4000) || !isNumber(layer.top, -4000, 4000)) {
      problems.push(`${where}: left and top`);
    }
    if (!isNumber(layer.width, 1, 8000) || !isNumber(layer.height, 1, 8000)) {
      problems.push(`${where}: width and height`);
    }
    if (MOTIONS.indexOf(layer.motion as string) < 0) {
      problems.push(`${where}.motion has to be one of ${MOTIONS.join(', ')}`);
    }
    if (layer.seconds !== undefined && !isNumber(layer.seconds, 1, 600)) {
      problems.push(`${where}.seconds goes from 1 to 600`);
    }
  });
}

/** What is wrong with a theme.json written by someone else, or an empty list. */
export function validateManifest(manifest: unknown): string[] {
  if (!isObject(manifest)) return ['theme.json is not an object'];
  const problems: string[] = [];
  const { id } = manifest;
  if (!isText(id, 64) || !THEME_ID.test(id)) {
    problems.push('id has to be author.name, in lowercase letters, numbers and dashes');
  } else if (id.split('.')[0] === RESERVED_AUTHOR) {
    problems.push(`ids starting with ${RESERVED_AUTHOR}. are for the themes that come with it`);
  }
  if (!isText(manifest.name, 40)) problems.push('name: 1 to 40 characters');
  if (!isText(manifest.author, 40)) problems.push('author: 1 to 40 characters');
  if (!isText(manifest.version, 20) || !/^\d+\.\d+\.\d+/.test(manifest.version)) {
    problems.push('version has to be like 1.0.0');
  }
  if (manifest.description !== undefined && !isText(manifest.description, 160, 0)) {
    problems.push('description: up to 160 characters');
  }
  if (!isText(manifest.sofadashApi, 40)) problems.push('sofadashApi has to be a range like ^1.0');
  if (manifest.tokens !== undefined && !isThemePath(manifest.tokens, 'json')) {
    problems.push('tokens has to be a JSON file of the theme');
  }
  const { styles } = manifest;
  if (
    styles !== undefined &&
    (!Array.isArray(styles) || styles.length > 4 || !styles.every((s) => isThemePath(s, 'css')))
  ) {
    problems.push('styles has to be a list of up to 4 CSS files of the theme');
  }
  const { layouts } = manifest;
  if (
    layouts !== undefined &&
    (!Array.isArray(layouts) || layouts.length > 4 || !layouts.every((s) => isThemePath(s, 'json')))
  ) {
    problems.push('layouts has to be a list of up to 4 JSON files of the theme');
  }
  checkSettings(manifest.settings, problems);
  checkBackground(manifest.background, problems);
  return problems;
}

/** What is wrong with a tokens.json, or an empty list. */
export function validateTokens(tokens: unknown): string[] {
  const problems: string[] = [];
  let count = 0;
  function walk(tree: unknown, path: string, depth: number): void {
    if (!isObject(tree)) return void problems.push(`${path || 'tokens'} is not an object`);
    if (depth > MAX_DEPTH) return void problems.push(`${path} is too deep`);
    for (const name of Object.keys(tree)) {
      const value = tree[name];
      const where = path ? `${path}.${name}` : name;
      if (name[0] === '$') continue;
      if (!/^[A-Za-z][A-Za-z0-9]{0,40}$/.test(name)) {
        problems.push(`${where}: names are letters and numbers`);
        continue;
      }
      if (isObject(value)) walk(value, where, depth + 1);
      else if (typeof value === 'number' ? !isFinite(value) : !isText(value, 200)) {
        problems.push(`${where} has to be a number or a short text`);
      } else if (typeof value === 'string' && UNSAFE_TOKEN.test(value)) {
        problems.push(`${where}: url(), escapes, ;, {}, <>, @ and !important are not allowed`);
      } else if (++count > MAX_TOKENS) {
        problems.push(`More than ${MAX_TOKENS} tokens`);
        return;
      }
    }
  }
  walk(tokens, '', 0);
  return problems;
}
