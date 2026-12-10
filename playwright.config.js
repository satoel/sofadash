import { defineConfig } from '@playwright/test';

const page = (path) => new URL(path, import.meta.url).href;

// `npm run e2e` builds both bundles first.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  use: { viewport: { width: 1920, height: 1080 }, trace: 'retain-on-failure' },
  projects: [
    {
      name: 'browser',
      testMatch: 'browser.spec.ts',
      use: { baseURL: page('.dev/static/index.html') },
    },
    {
      name: 'tv',
      testMatch: ['tv.spec.ts', 'home-assistant.spec.ts'],
      use: { baseURL: page('dist/app/index.html') },
    },
  ],
});
