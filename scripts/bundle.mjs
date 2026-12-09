import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const { version } = JSON.parse(await readFile(`${root}package.json`, 'utf8'));

/** esbuild options shared by the dev server and the TV build. */
export function bundleOptions({ dev, outdir }) {
  return {
    absWorkingDir: root,
    entryPoints: { main: 'app/src/main.tsx' },
    outdir,
    bundle: true,
    format: 'iife',
    target: 'chrome69',
    charset: 'utf8',
    loader: { '.woff2': 'file' },
    assetNames: '[name]',
    jsx: 'automatic',
    jsxImportSource: 'preact',
    alias: { react: 'preact/compat' },
    minify: !dev,
    sourcemap: dev ? 'inline' : false,
    define: {
      __DEV__: String(dev),
      __VERSION__: JSON.stringify(version),
      'process.env.NODE_ENV': dev ? '"development"' : '"production"',
    },
  };
}
