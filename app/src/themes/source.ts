/** Where a community theme comes from (docs/themes.md). */
export type ThemeSource =
  /** usuario/repo@tag, served by jsDelivr. No ref: the newest tag. */
  | { kind: 'github'; owner: string; repo: string; ref: string | null; path: string }
  /** A .zip with the theme, maybe inside a folder. */
  | { kind: 'zip'; url: string }
  /** The folder where theme.json is, ending in /. */
  | { kind: 'folder'; url: string };

const OWNER = '[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})';
const REPO = '[\\w.-]{1,100}';
const REF = '[\\w.-]{1,100}';
const PATH = '(?:/[\\w.-]+)*';

const SHORT = new RegExp(`^(${OWNER})/(${REPO}?)(?:@(${REF}))?(${PATH})/?$`);
const GITHUB = new RegExp(
  `^(?:https?://)?(?:www\\.)?github\\.com/(${OWNER})/(${REPO}?)(?:/tree/(${REF})(${PATH}))?/?$`,
  'i',
);

const cleanPath = (path: string | undefined) => (path || '').replace(/^\/+|\/+$/g, '');
/** Only folders down from the repository. */
const isSafePath = (path: string) => path.split('/').every((part) => part !== '.' && part !== '..');
const noGit = (repo: string) => repo.replace(/\.git$/, '');

/** What the user typed or sent from the phone. Null if it is none of the known shapes. */
export function parseSource(typed: string): ThemeSource | null {
  const text = String(typed || '').trim();
  if (!text || text.length > 500) return null;
  const github = GITHUB.exec(text);
  if (github) {
    const [, owner, repo, ref, path] = github;
    if (!isSafePath(cleanPath(path))) return null;
    return {
      kind: 'github',
      owner: owner!,
      repo: noGit(repo!),
      ref: ref || null,
      path: cleanPath(path),
    };
  }
  if (/^https?:\/\//i.test(text)) {
    if (/\s/.test(text)) return null;
    const plain = text.split(/[?#]/)[0]!;
    if (/\.zip$/i.test(plain)) return { kind: 'zip', url: text };
    const folder = plain.replace(/theme\.json$/i, '');
    return { kind: 'folder', url: /\/$/.test(folder) ? folder : `${folder}/` };
  }
  const short = SHORT.exec(text);
  if (short && short[2]) {
    const [, owner, repo, ref, path] = short;
    if (!isSafePath(cleanPath(path))) return null;
    return {
      kind: 'github',
      owner: owner!,
      repo: noGit(repo!),
      ref: ref || null,
      path: cleanPath(path),
    };
  }
  return null;
}

/** How to show where it came from, and type it again to update it. */
export function describeSource(source: ThemeSource): string {
  if (source.kind !== 'github') return source.url;
  const { owner, repo, ref, path } = source;
  return `${owner}/${repo}${ref ? `@${ref}` : ''}${path ? `/${path}` : ''}`;
}

export const CDN = 'https://cdn.jsdelivr.net/gh/';
export const VERSIONS_API = 'https://data.jsdelivr.com/v1/packages/gh/';

/** The folder of a theme on GitHub, through jsDelivr. */
export function githubFolder(
  source: Extract<ThemeSource, { kind: 'github' }>,
  ref: string,
): string {
  const { owner, repo, path } = source;
  return `${CDN}${owner}/${repo}@${ref}/${path ? `${path}/` : ''}`;
}
