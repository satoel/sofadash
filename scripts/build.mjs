import { cp, readFile, rm } from 'node:fs/promises';
import { build } from 'esbuild';
import { bundleOptions, root } from './bundle.mjs';
import { checkBundle } from './check-bundle.mjs';

const outdir = `${root}dist/app`;

await rm(`${root}dist`, { recursive: true, force: true });
await build(bundleOptions({ dev: false, outdir }));
await cp(`${root}app/index.html`, `${outdir}/index.html`);
await cp(`${root}node_modules/@fontsource/inter/LICENSE`, `${outdir}/Inter-LICENSE.txt`);

const { problems, gzipBytes } = checkBundle(
  await readFile(`${outdir}/main.js`, 'utf8'),
  await readFile(`${outdir}/main.css`, 'utf8'),
);
console.log(`JS + CSS: ${(gzipBytes / 1024).toFixed(1)} KB gzip`);
if (problems.length) {
  console.error(problems.join('\n'));
  process.exit(1);
}
