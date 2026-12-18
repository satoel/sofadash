import { unzipSync } from 'fflate';
import { type Fetch, fetchWithin } from '../services/async';
import { validateManifest, validateTokens } from './manifest';
import { compareVersions, parseVersion, satisfies, THEME_API } from './semver';
import { githubFolder, type ThemeSource, VERSIONS_API } from './source';
import type { HomeLayout } from '../layouts/types';
import type { Theme, ThemeManifest, TokenTree } from './types';
import { validateThemeLayouts } from '../layouts/validate';
import { validateTheme } from './validate';

/** docs/themes.md: everything a theme brings, together. */
export const MAX_THEME_BYTES = 2 * 1024 * 1024;
/** A zip compresses: it may weigh a little more than what is kept of it. */
const MAX_ZIP_BYTES = 4 * 1024 * 1024;
const FETCH_MS = 20000;

/** A theme the user installed, with where it came from to look for a newer one. */
export interface InstalledTheme {
  theme: Theme;
  source: ThemeSource;
  installedAt: number;
}

/** Why a theme cannot be installed. `problems` are the validator's, for its author. */
export class ThemeError extends Error {
  constructor(
    readonly reason: 'unreachable' | 'not-found' | 'no-tags' | 'too-big' | 'invalid' | 'api',
    readonly problems: string[] = [],
    readonly detail = '',
  ) {
    super(
      `${reason}${problems.length ? `: ${problems.join('; ')}` : ''}${detail ? ` (${detail})` : ''}`,
    );
  }
}

export type { Fetch };

const utf8Bytes = (text: string) => new TextEncoder().encode(text).length;

async function download(
  fetcher: Fetch,
  url: string,
  maxBytes: number,
): Promise<ArrayBuffer | null> {
  const read = async (response: Response) => {
    if (response.status === 404) return null;
    if (!response.ok) throw new ThemeError('unreachable', [], `${url}: ${response.status}`);
    if (Number(response.headers.get('content-length')) > maxBytes) throw new ThemeError('too-big');
    const body = await response.arrayBuffer();
    if (body.byteLength > maxBytes) throw new ThemeError('too-big');
    return body;
  };
  return fetchWithin(FETCH_MS, url, {}, read, fetcher).catch((error) => {
    if (error instanceof ThemeError) throw error;
    throw new ThemeError('unreachable', [], `${url}: ${String(error)}`);
  });
}

const decode = (bytes: ArrayBuffer | Uint8Array) => new TextDecoder('utf-8').decode(bytes);

/** Reads a file of the theme by its path in it, or resolves null if it is not there. */
type Reader = (path: string) => Promise<string | null>;

function parseJson(text: string, name: string): unknown {
  try {
    return JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new ThemeError('invalid', [`${name} is not valid JSON`]);
  }
}

/**
 * Turns the files of a theme into one that Sofadash can use, or says why not. The same checks
 * on the TV and in `npm run validate-theme`.
 */
export async function readTheme(read: Reader): Promise<Theme> {
  const text = await read('theme.json');
  if (text === null) throw new ThemeError('not-found', ['There is no theme.json']);
  let bytes = utf8Bytes(text);
  const manifest = parseJson(text, 'theme.json');
  const problems = validateManifest(manifest);
  if (problems.length) throw new ThemeError('invalid', problems);
  const theme = manifest as ThemeManifest;

  async function file(path: string): Promise<string> {
    const content = await read(path);
    if (content === null) throw new ThemeError('invalid', [`Missing ${path}`]);
    bytes += utf8Bytes(content);
    if (bytes > MAX_THEME_BYTES) throw new ThemeError('too-big');
    return content;
  }

  const tokensPath = theme.tokens || 'tokens.json';
  const tokens = parseJson(await file(tokensPath), tokensPath);
  const tokenProblems = validateTokens(tokens);
  if (tokenProblems.length) throw new ThemeError('invalid', tokenProblems);
  const styles: string[] = [];
  for (const path of theme.styles || []) styles.push(await file(path));
  const assets: Record<string, string> = {};
  for (const { src } of theme.background ? theme.background.layers : []) {
    if (!(src in assets)) assets[src] = await file(src);
  }
  const layouts: HomeLayout[] = [];
  for (const path of theme.layouts || [])
    layouts.push(parseJson(await file(path), path) as HomeLayout);
  const layoutProblems = validateThemeLayouts(layouts);
  if (layoutProblems.length) throw new ThemeError('invalid', layoutProblems);
  const built: Theme = {
    manifest: theme,
    tokens: tokens as TokenTree,
    css: styles.length ? styles.join('\n') : undefined,
    assets,
    ...(layouts.length && { layouts }),
  };
  const looks = validateTheme(built);
  if (looks.length) throw new ThemeError('invalid', looks);
  if (!satisfies(theme.sofadashApi, THEME_API)) {
    throw new ThemeError('api', [], theme.sofadashApi);
  }
  return built;
}

/** The files of a zip, by their path inside the folder that holds theme.json. */
export function unzipTheme(zip: Uint8Array): Record<string, string> {
  let total = 0;
  const files = unzipSync(zip, {
    filter: ({ name, originalSize }) => {
      if (!/\.(json|css|svg)$/i.test(name) || /(^|\/)__MACOSX\//.test(name)) return false;
      total += originalSize;
      if (total > MAX_THEME_BYTES) throw new ThemeError('too-big');
      return true;
    },
  });
  // GitHub and most tools put everything in a folder: the shallowest theme.json wins.
  const roots = Object.keys(files)
    .filter((name) => /(^|\/)theme\.json$/.test(name))
    .sort((a, b) => a.split('/').length - b.split('/').length);
  if (!roots.length) throw new ThemeError('not-found', ['There is no theme.json in the zip']);
  const prefix = roots[0]!.slice(0, -'theme.json'.length);
  const inside: Record<string, string> = {};
  for (const name of Object.keys(files)) {
    if (name.indexOf(prefix) === 0) inside[name.slice(prefix.length)] = decode(files[name]!);
  }
  return inside;
}

/** The tags of a GitHub repository that look like versions, newest first. */
export async function listTags(fetcher: Fetch, owner: string, repo: string): Promise<string[]> {
  const body = await download(fetcher, `${VERSIONS_API}${owner}/${repo}`, 512 * 1024);
  if (!body) throw new ThemeError('not-found', [], `${owner}/${repo}`);
  const answer = parseJson(decode(body), 'jsDelivr') as { versions?: unknown[] };
  // Each one is { version } in /v1/packages, and a plain string in the older /v1/package.
  return (answer.versions || [])
    .map((one) => (typeof one === 'string' ? one : String((one as { version?: unknown }).version)))
    .filter((tag) => parseVersion(tag))
    .sort((a, b) => compareVersions(b, a));
}

/** Downloads a theme and checks it. Its source comes back with the tag it was installed from. */
export async function fetchTheme(
  source: ThemeSource,
  fetcher: Fetch = (url, init) => fetch(url, init),
): Promise<InstalledTheme> {
  let pinned = source;
  let read: Reader;
  if (source.kind === 'zip') {
    const body = await download(fetcher, source.url, MAX_ZIP_BYTES);
    if (!body) throw new ThemeError('not-found', [], source.url);
    let files: Record<string, string>;
    try {
      files = unzipTheme(new Uint8Array(body));
    } catch (error) {
      if (error instanceof ThemeError) throw error;
      throw new ThemeError('invalid', ['The file is not a zip that can be opened']);
    }
    read = async (path) => (path in files ? files[path]! : null);
  } else {
    let folder: string;
    if (source.kind === 'github') {
      const ref = source.ref || (await listTags(fetcher, source.owner, source.repo))[0];
      if (!ref) throw new ThemeError('no-tags', [], `${source.owner}/${source.repo}`);
      pinned = { ...source, ref };
      folder = githubFolder(source, ref);
    } else {
      folder = source.url;
    }
    read = async (path) => {
      const body = await download(fetcher, folder + path, MAX_THEME_BYTES);
      return body ? decode(body) : null;
    };
  }
  return { theme: await readTheme(read), source: pinned, installedAt: Date.now() };
}

/** A newer tag of a theme installed from GitHub with a version tag, or null. */
export async function newerTag(
  installed: InstalledTheme,
  fetcher: Fetch = (url, init) => fetch(url, init),
): Promise<string | null> {
  const { source } = installed;
  if (source.kind !== 'github' || !source.ref || !parseVersion(source.ref)) return null;
  const [newest] = await listTags(fetcher, source.owner, source.repo);
  return newest && compareVersions(newest, source.ref) > 0 ? newest : null;
}
