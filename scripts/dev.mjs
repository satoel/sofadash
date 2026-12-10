import { cp } from 'node:fs/promises';
import { context } from 'esbuild';
import { bundleOptions, root } from './bundle.mjs';

const outdir = `${root}.dev`;

const options = bundleOptions({ dev: true, outdir });
const ctx = await context({
  ...options,
  banner: {
    js: "new EventSource('/esbuild').addEventListener('change', () => location.reload());",
  },
  plugins: [
    ...options.plugins,
    {
      name: 'copy-html',
      setup: (build) => build.onEnd(() => cp(`${root}app/index.html`, `${outdir}/index.html`)),
    },
  ],
});
await ctx.watch();
const { port } = await ctx.serve({ servedir: outdir, host: '127.0.0.1' });
console.log(`http://127.0.0.1:${port}  (arrows, Enter, Backspace, 1-4 = color keys, ?debug)`);
