import { defineConfig } from '@playwright/test';

const SERVER = 'http://127.0.0.1:4173';

// `npm run e2e` builds both bundles first.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  // A test that only passes on a retry is reported as flaky, not as fine.
  retries: process.env.CI ? 2 : 0,
  use: { viewport: { width: 1920, height: 1080 }, locale: 'es-AR', trace: 'retain-on-failure' },
  webServer: {
    command: 'node scripts/serve.mjs',
    url: `${SERVER}/app/`,
    reuseExistingServer: !process.env.CI,
  },
  projects: [
    {
      name: 'browser',
      testMatch: [
        'browser.spec.ts',
        'setup.spec.ts',
        'house.spec.ts',
        'notifications.spec.ts',
        'texts.spec.ts',
      ],
      use: { baseURL: `${SERVER}/dev/` },
    },
    {
      name: 'tv',
      testMatch: ['tv.spec.ts', 'home-assistant.spec.ts'],
      use: { baseURL: `${SERVER}/app/` },
    },
  ],
});
