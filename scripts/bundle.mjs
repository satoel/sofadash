import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = fileURLToPath(new URL('..', import.meta.url));
export const { version } = JSON.parse(await readFile(`${root}package.json`, 'utf8'));

/** `import text from './file?raw'`, as Vite (and so Vitest) does it. */
export const rawFiles = {
  name: 'raw-files',
  setup(build) {
    build.onResolve({ filter: /\?raw$/ }, ({ path, resolveDir }) => ({
      path: resolve(resolveDir, path.replace(/\?raw$/, '')),
      namespace: 'raw',
    }));
    build.onLoad({ filter: /.*/, namespace: 'raw' }, async ({ path }) => ({
      contents: await readFile(path, 'utf8'),
      loader: 'text',
      watchFiles: [path],
    }));
  },
};

/** esbuild options shared by the dev server and the TV build. */
export function bundleOptions({ dev, outdir }) {
  return {
    absWorkingDir: root,
    entryPoints: { main: 'app/src/main.tsx' },
    outdir,
    bundle: true,
    plugins: [rawFiles],
    format: 'iife',
    target: 'chrome69',
    charset: 'utf8',
    loader: { '.woff2': 'file' },
    assetNames: '[name]',
    jsx: 'automatic',
    jsxImportSource: 'preact',
    alias: { react: 'preact/compat', 'lodash-es': './app/src/navigation/lodash.ts' },
    minify: !dev,
    sourcemap: dev ? 'inline' : false,
    define: {
      __DEV__: String(dev),
      __VERSION__: JSON.stringify(version),
      'process.env.NODE_ENV': dev ? '"development"' : '"production"',
    },
  };
}
