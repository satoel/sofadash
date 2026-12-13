import { mkdir } from 'node:fs/promises';
import { chromium } from '@playwright/test';
import { buildDevBundle } from './dev-bundle.mjs';
import { root } from './bundle.mjs';

const page = await buildDevBundle();
await mkdir(`${root}shots`, { recursive: true });

// The mock needs a few seconds to list apps, like the TV does.
const SETTLE_MS = 5000;
const NEXT = [...Array(8).fill('ArrowDown'), 'Enter'];
/** For the README, in each of its languages. */
const README_SHOTS = ['en', 'es'].flatMap((language) =>
  [
    { name: 'home', keys: [] },
    { name: 'grid', layout: 'grid', theme: 'sofadash.midnight', keys: [] },
    { name: 'waves', theme: 'sofadash.waves', keys: [] },
    { name: 'field', theme: 'sofadash.field', keys: [] },
    { name: 'themes', keys: ['4', 'ArrowRight'] },
    { name: 'link', keys: ['4', 'ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowDown', 'Enter'] },
    { name: 'setup', setup: true, keys: [] },
  ].map((shot) => ({
    ...shot,
    language,
    url: page,
    path: `docs/images/${language}/${shot.name}.png`,
  })),
);

const SHOTS = process.argv.includes('--readme')
  ? README_SHOTS
  : [
      ...[0, 1, 2, 3, 4, 5, 6].map((step) => ({
        name: `setup-${step + 1}`,
        url: `${page}?no-house`,
        setup: true,
        keys: Array(step).fill(NEXT).flat(),
      })),
      ...['en', 'de', 'ru', 'ja', 'zh'].map((language) => ({
        name: `home-${language}`,
        url: page,
        language,
      })),
      ...['de', 'ru', 'ja'].map((language) => ({
        name: `hdmi-${language}`,
        url: page,
        language,
        keys: ['4', 'ArrowDown'],
      })),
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
      { name: 'settings-system', url: page, keys: ['4', ...Array(10).fill('ArrowDown')] },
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
function seed({ theme, layout, setup, language = 'es' }) {
  const city = {
    name: 'Madrid',
    region: 'España',
    latitude: 40.42,
    longitude: -3.7,
  };
  const weather = { celsius: 24, minCelsius: 18, maxCelsius: 29, code: 0 };
  localStorage.setItem(
    'sofadash:settings',
    JSON.stringify({
      weather: { city },
      setup: { done: !setup },
      language: { id: language },
      theme: { id: theme },
      layout: { id: layout },
    }),
  );
  localStorage.setItem('sofadash:sources-seen', JSON.stringify(['HDMI2']));
  localStorage.setItem(
    'sofadash:weather',
    JSON.stringify({ ...weather, cityKey: `${city.latitude},${city.longitude}`, at: Date.now() }),
  );
}

const browser = await chromium.launch();
const pending = SHOTS.slice();
async function shoot() {
  for (let shot = pending.shift(); shot; shot = pending.shift()) await take(shot);
}

async function take({
  name,
  path = `shots/${name}.png`,
  url,
  keys = [],
  theme,
  layout,
  setup,
  language,
}) {
  const tab = await browser.newPage({
    viewport: path.startsWith('docs')
      ? { width: 1280, height: 720 }
      : { width: 1920, height: 1080 },
    locale: language === 'es' || !language ? 'es-AR' : language,
  });
  await tab.addInitScript(seed, { theme, layout, setup, language });
  await tab.goto(url);
  await tab.waitForTimeout(SETTLE_MS);
  for (const key of keys) {
    await tab.keyboard.press(key);
    await tab.waitForTimeout(300);
  }
  await tab.waitForTimeout(500);
  await tab.screenshot({ path: `${root}${path}` });
  await tab.close();
}

// All at once would be too much for the machine.
await Promise.all([shoot(), shoot(), shoot(), shoot()]);
await browser.close();
console.log('Saved in shots/');
