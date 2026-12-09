import { gzipSync } from 'node:zlib';
import { parse } from 'acorn';

/** RNF-04 */
export const MAX_GZIP_BYTES = 150 * 1024;

// esbuild lowers syntax but does not polyfill: these APIs landed after Chromium 69.
const JS_APIS = [
  /\bglobalThis\b/,
  /\bqueueMicrotask\b/,
  /\bstructuredClone\b/,
  /\bWeakRef\b/,
  /\bObject\.fromEntries\b/,
  /\bObject\.hasOwn\b/,
  /\bPromise\.(allSettled|any)\b/,
  /\.(replaceAll|matchAll|replaceChildren|findLast|toSorted)\(/,
  /\.at\(/,
];

const CSS_FEATURES = [
  /backdrop-filter/,
  /aspect-ratio/,
  /:focus-visible/,
  /:(is|where|has)\(/,
  /[^-\w]inset:/,
  /\b(min|max|clamp)\(/,
];

/** Lists everything in the bundle that the TU7100 (Chromium 69) cannot run. */
export function checkBundle(js, css) {
  const problems = [];
  try {
    parse(js, { ecmaVersion: 2019, sourceType: 'script' });
  } catch (error) {
    problems.push(`JS syntax too new for Chromium 69: ${error.message}`);
  }
  for (const pattern of JS_APIS) {
    if (pattern.test(js)) problems.push(`JS API missing in Chromium 69: ${pattern}`);
  }
  for (const pattern of CSS_FEATURES) {
    if (pattern.test(css)) problems.push(`CSS feature missing in Chromium 69: ${pattern}`);
  }
  for (const [rule] of css.matchAll(/[^{}]*\{[^{}]*\}/g)) {
    if (/display:\s*(inline-)?flex/.test(rule) && /[^-]gap:/.test(rule)) {
      problems.push(`CSS gap in flexbox: ${rule.trim()}`);
    }
  }
  const gzipBytes = gzipSync(js).length + gzipSync(css).length;
  if (gzipBytes > MAX_GZIP_BYTES) {
    problems.push(`Bundle is ${gzipBytes} bytes gzipped, over ${MAX_GZIP_BYTES}`);
  }
  return { problems, gzipBytes };
}
