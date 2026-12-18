import { strToU8, zipSync } from 'fflate';
import { beforeEach, expect, test } from 'vitest';
import { fetchTheme, newerTag, readTheme, ThemeError, unzipTheme, type Fetch } from './install';
import {
  findInstalled,
  forgetInstalledThemes,
  installedThemes,
  removeTheme,
  saveTheme,
} from './installed';
import { validateManifest, validateTokens } from './manifest';
import { compareVersions, satisfies } from './semver';
import { parseSource } from './source';
import { allThemes, findTheme, themes } from '.';
import cineManifest from '../../../examples/tema-cine/theme.json?raw';
import cineTokens from '../../../examples/tema-cine/tokens.json?raw';
import cineCss from '../../../examples/tema-cine/theme.css?raw';
import cineTelon from '../../../examples/tema-cine/assets/telon.svg?raw';
import cineLuz from '../../../examples/tema-cine/assets/luz.svg?raw';
import cineCartelera from '../../../examples/tema-cine/layouts/cartelera.json?raw';
import { allLayouts, findLayout } from '../layouts';

/** The example theme in examples/tema-cine, as it would be published. */
const example: Record<string, string> = {
  'theme.json': cineManifest,
  'tokens.json': cineTokens,
  'theme.css': cineCss,
  'assets/telon.svg': cineTelon,
  'assets/luz.svg': cineLuz,
  'layouts/cartelera.json': cineCartelera,
};
const reader = (files: Record<string, string>) => async (path: string) =>
  path in files ? files[path]! : null;

/** A web that only has what is in `pages`, and remembers what was asked. */
function web(pages: Record<string, string | Uint8Array>) {
  const asked: string[] = [];
  const fetcher: Fetch = async (url) => {
    asked.push(url);
    const page = pages[url];
    if (page === undefined) return new Response('', { status: 404 });
    // A zip goes as bytes, the rest as text.
    return new Response(page as BodyInit);
  };
  return { fetcher, asked };
}

const withExample = (base: string, files = example) => {
  const pages: Record<string, string> = {};
  for (const path of Object.keys(files)) pages[base + path] = files[path]!;
  return pages;
};

const failure = async (promise: Promise<unknown>) => {
  try {
    await promise;
  } catch (error) {
    return error as ThemeError;
  }
  throw new Error('It did not fail');
};

beforeEach(() => {
  localStorage.clear();
  forgetInstalledThemes();
});

test.each([
  ['^1.0', '1.0.0', true],
  ['^1.0', '1.4.2', true],
  ['^1.2', '1.1.0', false],
  ['^1.0', '2.0.0', false],
  ['^0.3', '0.3.9', true],
  ['^0.3', '0.4.0', false],
  ['~1.2', '1.2.5', true],
  ['~1.2', '1.3.0', false],
  ['>=1.0', '3.0.0', true],
  ['1', '1.9.0', true],
  ['1.0.0', '1.0.1', false],
  ['^2.0 || ^1.0', '1.0.0', true],
  ['*', '1.0.0', true],
  ['cualquiera', '1.0.0', false],
])('%s takes %s: %s', (range, version, ok) => expect(satisfies(range, version)).toBe(ok));

test('sorts versions with or without v', () => {
  expect(['1.10.0', 'v1.2.0', '1.9.9', 'main'].sort(compareVersions)).toEqual([
    'main',
    'v1.2.0',
    '1.9.9',
    '1.10.0',
  ]);
});

test.each([
  ['autor/cine@1.0.0', { kind: 'github', owner: 'autor', repo: 'cine', ref: '1.0.0', path: '' }],
  [
    'autor/temas@v2/cine/',
    { kind: 'github', owner: 'autor', repo: 'temas', ref: 'v2', path: 'cine' },
  ],
  ['autor/cine', { kind: 'github', owner: 'autor', repo: 'cine', ref: null, path: '' }],
  [
    'https://github.com/autor/temas/tree/main/cine',
    { kind: 'github', owner: 'autor', repo: 'temas', ref: 'main', path: 'cine' },
  ],
  [
    'github.com/autor/cine.git',
    { kind: 'github', owner: 'autor', repo: 'cine', ref: null, path: '' },
  ],
  ['https://example.com/cine.zip?x=1', { kind: 'zip', url: 'https://example.com/cine.zip?x=1' }],
  [
    'https://example.com/temas/cine/theme.json',
    { kind: 'folder', url: 'https://example.com/temas/cine/' },
  ],
  ['http://192.168.0.5/cine', { kind: 'folder', url: 'http://192.168.0.5/cine/' }],
])('reads %s', (text, source) => expect(parseSource(text)).toEqual(source));

test.each(['', 'cine', 'autor/cine@1.0/../../x', 'ftp://example.com/a.zip', 'https://a b.zip'])(
  'does not take %j',
  (text) => expect(parseSource(text)).toBeNull(),
);

test('the example theme passes, and so does every theme that comes with it', async () => {
  const theme = await readTheme(reader(example));
  expect(theme.manifest.id).toBe('ejemplo.cine');
  expect(Object.keys(theme.assets).sort()).toEqual(['assets/luz.svg', 'assets/telon.svg']);
  for (const builtIn of themes) {
    const problems = validateManifest({
      ...builtIn.manifest,
      id: `otro.${builtIn.manifest.id.split('.')[1]}`,
    });
    expect(problems).toEqual([]);
    expect(validateTokens(builtIn.tokens)).toEqual([]);
  }
});

test.each([
  ['an id of the themes that come with it', { id: 'sofadash.cine' }, /ids starting with sofadash/],
  ['an id that could break out of CSS', { id: 'ejemplo.cine"]' }, /^id/],
  ['a picture outside the theme', { background: { layers: [{ src: '../x.svg' }] } }, /src/],
  [
    'a setting whose default is not an option',
    {
      settings: [
        {
          id: 'a',
          label: 'A',
          type: 'color',
          default: '#000000',
          options: ['#FFFFFF'],
          token: 'color.accent',
        },
      ],
    },
    /default/,
  ],
])('refuses %s', (_name, change, problem) => {
  const manifest = { ...JSON.parse(example['theme.json']!), ...change };
  expect(validateManifest(manifest).join('\n')).toMatch(problem);
});

test.each([
  ['a token that fetches something', { color: { bg: 'url(https://evil.example/x)' } }],
  ['a token that ends the declaration', { font: { family: 'x; color: red' } }],
  ['a token that is not a value', { color: { bg: [1] } }],
  ['a token too deep', { a: { b: { c: { d: { e: { f: 1 } } } } } }],
])('refuses %s', (_name, tokens) => expect(validateTokens(tokens)).not.toEqual([]));

test('refuses a theme for another version of the theme API, and says which', async () => {
  const manifest = { ...JSON.parse(example['theme.json']!), sofadashApi: '^2.0' };
  const error = await failure(
    readTheme(reader({ ...example, 'theme.json': JSON.stringify(manifest) })),
  );
  expect(error.reason).toBe('api');
  expect(error.detail).toBe('^2.0');
});

test('refuses CSS that is not allowed and pictures nobody could read over', async () => {
  const error = await failure(
    readTheme(
      reader({
        ...example,
        'theme.css': '.a { background: url(//evil.example) }',
        'assets/telon.svg': '<svg><rect fill="#F4F1EA"/></svg>',
      }),
    ),
  );
  expect(error.reason).toBe('invalid');
  expect(error.problems.join('\n')).toMatch(/url\(\)/);
  expect(error.problems.join('\n')).toMatch(/assets\/telon\.svg/);
});

test('refuses a missing file and a theme over 2 MB', async () => {
  const rest = { ...example };
  delete rest['assets/luz.svg'];
  expect((await failure(readTheme(reader(rest)))).problems).toEqual(['Missing assets/luz.svg']);
  const huge = { ...example, 'assets/luz.svg': `<svg>${' '.repeat(2 * 1024 * 1024)}</svg>` };
  expect((await failure(readTheme(reader(huge)))).reason).toBe('too-big');
});

test('installs from GitHub through jsDelivr, at the newest tag when none is given', async () => {
  const { fetcher, asked } = web({
    'https://data.jsdelivr.com/v1/packages/gh/autor/temas': JSON.stringify({
      versions: [{ version: '1.0.0' }, { version: '1.2.0' }, { version: 'main' }],
    }),
    ...withExample('https://cdn.jsdelivr.net/gh/autor/temas@1.2.0/cine/'),
  });
  const installed = await fetchTheme(parseSource('autor/temas/cine')!, fetcher);
  expect(installed.theme.manifest.name).toBe('Cine');
  expect(installed.source).toEqual({
    kind: 'github',
    owner: 'autor',
    repo: 'temas',
    ref: '1.2.0',
    path: 'cine',
  });
  // Only what the theme lists: no preview, no README.
  expect(asked.filter((url) => /README|preview/.test(url))).toEqual([]);
});

test('says so when a repository has no version to install', async () => {
  const { fetcher } = web({
    'https://data.jsdelivr.com/v1/packages/gh/autor/cine': JSON.stringify({ versions: [] }),
  });
  expect((await failure(fetchTheme(parseSource('autor/cine')!, fetcher))).reason).toBe('no-tags');
});

test('installs from a zip with the theme inside a folder', async () => {
  const zipped: Record<string, Uint8Array> = { 'README.md': strToU8('hola') };
  for (const path of Object.keys(example)) zipped[`cine-1.0.0/${path}`] = strToU8(example[path]!);
  const { fetcher } = web({ 'https://example.com/cine.zip': zipSync(zipped) });
  const installed = await fetchTheme(parseSource('https://example.com/cine.zip')!, fetcher);
  expect(installed.theme.manifest.id).toBe('ejemplo.cine');
  expect(unzipTheme(zipSync(zipped))['theme.json']).toBe(example['theme.json']);
});

test('says so when the address answers with something else', async () => {
  const { fetcher } = web({ 'https://example.com/cine.zip': 'not a zip' });
  const error = await failure(fetchTheme(parseSource('https://example.com/cine.zip')!, fetcher));
  expect(error.reason).toBe('invalid');
  expect(
    (await failure(fetchTheme(parseSource('https://example.com/nada/')!, fetcher))).reason,
  ).toBe('not-found');
});

test("a theme from somebody else's repo installs, is used and uninstalls without breaking anything", async () => {
  const { fetcher } = web(withExample('https://cdn.jsdelivr.net/gh/autor/cine@1.0.0/'));
  const installed = await fetchTheme(parseSource('autor/cine@1.0.0')!, fetcher);
  expect(saveTheme(installed)).toBe(true);
  expect(findTheme('ejemplo.cine').manifest.name).toBe('Cine');
  expect(allThemes()).toHaveLength(themes.length + 1);

  // It stays after a restart.
  forgetInstalledThemes();
  expect(findInstalled('ejemplo.cine')!.source).toEqual(installed.source);

  // Installing it again replaces it.
  expect(saveTheme({ ...installed, installedAt: 1 })).toBe(true);
  expect(installedThemes().get()).toHaveLength(1);

  removeTheme('ejemplo.cine');
  forgetInstalledThemes();
  expect(findTheme('ejemplo.cine')).toBe(themes[0]);
  expect(allThemes()).toEqual(themes);
});

test('a stored theme that a newer Sofadash would refuse is left out', () => {
  localStorage.setItem(
    'sofadash:themes',
    JSON.stringify([
      { theme: { manifest: { id: 'x' }, tokens: {}, assets: {} }, source: {}, installedAt: 0 },
    ]),
  );
  expect(installedThemes().get()).toEqual([]);
});

test('finds a newer tag of a theme installed from GitHub', async () => {
  const { fetcher } = web({
    'https://data.jsdelivr.com/v1/packages/gh/autor/cine': JSON.stringify({
      versions: ['1.0.0', '1.1.0'],
    }),
  });
  const theme = findTheme('sofadash.default');
  const from = (ref: string | null) => ({
    theme,
    source: { kind: 'github' as const, owner: 'autor', repo: 'cine', ref, path: '' },
    installedAt: 0,
  });
  expect(await newerTag(from('1.0.0'), fetcher)).toBe('1.1.0');
  expect(await newerTag(from('1.1.0'), fetcher)).toBeNull();
  // A branch has no newer version to compare with.
  expect(await newerTag(from('main'), fetcher)).toBeNull();
});

test('a theme brings its layouts, checked like those that come with Sofadash', async () => {
  const theme = await readTheme(reader(example));
  expect(theme.layouts!.map(({ id }) => id)).toEqual(['cartelera']);
  expect(saveTheme({ theme, source: { kind: 'folder', url: 'x' }, installedAt: 0 })).toBe(true);
  expect(allLayouts().map(({ id }) => id)).toEqual(['rows', 'grid', 'ejemplo.cine/cartelera']);
  expect(findLayout('ejemplo.cine/cartelera').name).toBe('Cartelera');
  // Without its theme, the screen that used it goes back to the usual one.
  removeTheme('ejemplo.cine');
  expect(findLayout('ejemplo.cine/cartelera').id).toBe('rows');
});

test.each([
  ['a layout without the way to the other screens', { widget: 'clock' }, /keyhints/],
  [
    'a layout with a widget nobody knows',
    { type: 'column', children: [{ widget: 'x' }, { widget: 'keyhints' }] },
    /Unknown widget/,
  ],
])('refuses %s', async (_name, home, problem) => {
  const layout = JSON.stringify({ id: 'mala', name: 'Mala', home });
  const error = await failure(readTheme(reader({ ...example, 'layouts/cartelera.json': layout })));
  expect(error.problems.join(' ')).toMatch(problem);
});

test('refuses more than 4 layouts, or one outside the theme', () => {
  const manifest = JSON.parse(example['theme.json']!);
  expect(validateManifest({ ...manifest, layouts: ['../x.json'] })).toEqual([
    'layouts has to be a list of up to 4 JSON files of the theme',
  ]);
  expect(validateManifest({ ...manifest, layouts: Array(5).fill('a.json') })).toHaveLength(1);
});
