import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { buildDevBundle } from './dev-bundle.mjs';
import { root } from './bundle.mjs';

const page = await buildDevBundle();
await mkdir(`${root}shots`, { recursive: true });

// The mock needs a few seconds to list apps, like the TV does.
const SETTLE_MS = 5000;
const SHOTS = [
  {
    name: 'link',
    url: page,
    keys: ['4', 'ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowDown', 'Enter'],
  },
  { name: 'settings-house', url: page, keys: ['4', 'ArrowDown', 'ArrowDown'] },
  { name: 'grid-with-house', url: page, layout: 'grid' },
  { name: 'home', url: `${page}?no-house` },
  { name: 'home-with-house', url: page },
  { name: 'home-no-signal', url: `${page}?no-house&no-signal` },
  { name: 'apps', url: page, keys: ['3'] },
  { name: 'settings-themes', url: page, keys: ['4'] },
  { name: 'settings-hdmi', url: page, keys: ['4', 'ArrowDown'] },
  { name: 'settings-clock', url: page, keys: ['4', 'ArrowDown', 'ArrowDown', 'ArrowDown'] },
  { name: 'grid', url: `${page}?no-house`, layout: 'grid' },
  { name: 'grid-no-signal', url: `${page}?no-house&no-signal`, layout: 'grid' },
  { name: 'settings-modules', url: page, keys: ['4', 'ArrowDown', 'ArrowDown'] },
  {
    name: 'color-key',
    url: page,
    keys: ['4', ...Array(4).fill('ArrowDown'), 'ArrowRight', 'Enter'],
  },
  ...['midnight', 'forest', 'ember', 'plum', 'waves', 'field', 'contrast'].map((name) => ({
    name: `theme-${name}`,
    url: `${page}?no-house`,
    theme: `sofadash.${name}`,
  })),
];

/** Runs in the page: the theme, and fresh saved weather so that no shot depends on the internet. */
function seed({ theme, layout }) {
  const city = {
    name: 'Madrid',
    region: 'Madrid, España',
    latitude: 40.42,
    longitude: -3.7,
  };
  const weather = { celsius: 24, minCelsius: 18, maxCelsius: 29, code: 0 };
  localStorage.setItem(
    'sofadash:settings',
    JSON.stringify({ weather: { city }, theme: { id: theme }, layout: { id: layout } }),
  );
  localStorage.setItem('sofadash:sources-seen', JSON.stringify(['HDMI2']));
  localStorage.setItem(
    'sofadash:weather',
    JSON.stringify({ ...weather, cityKey: `${city.latitude},${city.longitude}`, at: Date.now() }),
  );
}

const browser = await chromium.launch();
await Promise.all(
  SHOTS.map(async ({ name, url, keys = [], theme, layout }) => {
    const tab = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
    await tab.addInitScript(seed, { theme, layout });
    await tab.goto(url);
    await tab.waitForTimeout(SETTLE_MS);
    for (const key of keys) {
      await tab.keyboard.press(key);
      await tab.waitForTimeout(300);
    }
    await tab.waitForTimeout(500);
    await tab.screenshot({ path: `${root}shots/${name}.png` });
  }),
);
await browser.close();
console.log('Saved in shots/');
