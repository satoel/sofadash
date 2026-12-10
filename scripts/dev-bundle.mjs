import { cp } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { bundleOptions, root } from './bundle.mjs';

const outdir = `${root}.dev/static`;

/** Builds the app with the browser mock. Returns the URL of its page. */
export async function buildDevBundle() {
  await build(bundleOptions({ dev: true, outdir }));
  await cp(`${root}app/index.html`, `${outdir}/index.html`);
  return pathToFileURL(`${outdir}/index.html`).href;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await buildDevBundle();
}
