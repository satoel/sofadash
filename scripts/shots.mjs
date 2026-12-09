import { cp, mkdir } from 'node:fs/promises';
import { build } from 'esbuild';
import { chromium } from 'playwright';
import { bundleOptions, root } from './bundle.mjs';

const outdir = `${root}.dev/shots`;
const page = `file://${outdir}/index.html`;

await build(bundleOptions({ dev: true, outdir }));
await cp(`${root}app/index.html`, `${outdir}/index.html`);
await mkdir(`${root}shots`, { recursive: true });

// The mock needs a few seconds to list apps, like the TV does.
const SETTLE_MS = 5000;
const SHOTS = [
  { name: 'home', url: `${page}?no-house` },
  { name: 'home-with-house', url: page },
  { name: 'apps', url: page, key: '3' },
  { name: 'settings-hdmi', url: page, key: '4' },
];

const browser = await chromium.launch();
await Promise.all(
  SHOTS.map(async ({ name, url, key }) => {
    const tab = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await tab.goto(url);
    await tab.waitForTimeout(SETTLE_MS);
    if (key) await tab.keyboard.press(key);
    await tab.waitForTimeout(500);
    await tab.screenshot({ path: `${root}shots/${name}.png` });
  }),
);
await browser.close();
console.log('Saved in shots/');
