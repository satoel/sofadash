import { defineConfig } from 'vitest/config';

export default defineConfig({
  // What the build writes in, from package.json.
  define: { __VERSION__: JSON.stringify('test') },
  // As in the build: the spatial navigation is written for React, and gets our own lodash.
  resolve: {
    alias: {
      react: 'preact/compat',
      'lodash-es': new URL('./app/src/navigation/lodash.ts', import.meta.url).pathname,
    },
  },
  test: {
    environment: 'jsdom',
    server: { deps: { inline: [/norigin-spatial-navigation/] } },
    include: ['app/src/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs', 'service/**/*.test.mjs'],
  },
});
