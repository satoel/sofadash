/**
 * The version of the theme API that this Sofadash offers (docs/themes.md). A new widget is a
 * minor change; changing or taking one away is a major one.
 */
export const THEME_API = '1.0.0';

type Version = [number, number, number];

/** "v1.2" is 1.2.0. Null for anything else. Pre-releases count as their release. */
export function parseVersion(text: string): Version | null {
  const parts = /^v?(\d{1,6})(?:\.(\d{1,6}))?(?:\.(\d{1,6}))?(?:[-+][\w.-]*)?$/.exec(
    String(text).trim(),
  );
  return parts ? [Number(parts[1]), Number(parts[2] || 0), Number(parts[3] || 0)] : null;
}

/** Negative, zero or positive, as sort() wants. Versions that cannot be read go first. */
export function compareVersions(one: string, other: string): number {
  const [a, b] = [parseVersion(one), parseVersion(other)];
  if (!a || !b) return (a ? 1 : 0) - (b ? 1 : 0);
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

/** How many numbers the range wrote: "1.2" pins the major and the minor. */
const written = (text: string) => text.replace(/^[v^~>=\s]+/, '').split('.').length;

function satisfiesOne(range: string, version: Version): boolean {
  const text = range.trim();
  if (text === '*' || text === '') return true;
  const base = parseVersion(text.replace(/^(\^|~|>=)\s*/, ''));
  if (!base) return false;
  const atLeast = version[0] - base[0] || version[1] - base[1] || version[2] - base[2] || 0;
  if (text.indexOf('>=') === 0) return atLeast >= 0;
  if (text[0] === '^') {
    if (atLeast < 0) return false;
    if (base[0] > 0) return version[0] === base[0];
    return version[0] === 0 && version[1] === base[1];
  }
  if (text[0] === '~') return atLeast >= 0 && version[0] === base[0] && version[1] === base[1];
  // "1" or "1.2" or "1.2.3": the numbers written have to match.
  return base.slice(0, written(text)).every((number, at) => number === version[at]);
}

/** Whether a version is inside a SemVer range: ^, ~, >=, exact, *, and || between them. */
export function satisfies(range: string, version: string): boolean {
  const parsed = parseVersion(version);
  return (
    !!parsed &&
    String(range)
      .split('||')
      .some((one) => satisfiesOne(one, parsed))
  );
}
