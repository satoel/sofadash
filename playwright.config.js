import { defineConfig } from '@playwright/test';

const page = (path) => new URL(path, import.meta.url).href;

// `npm run e2e` builds both bundles first.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // A test that only passes on a retry is reported as flaky, not as fine.
  retries: process.env.CI ? 2 : 0,
  use: { viewport: { width: 1920, height: 1080 }, locale: 'es-AR', trace: 'retain-on-failure' },
  projects: [
    {
      name: 'browser',
      testMatch: ['browser.spec.ts', 'setup.spec.ts', 'house.spec.ts', 'texts.spec.ts'],
      use: { baseURL: page('.dev/static/index.html') },
    },
    {
      name: 'tv',
      testMatch: ['tv.spec.ts', 'home-assistant.spec.ts'],
      use: { baseURL: page('dist/app/index.html') },
    },
  ],
});
