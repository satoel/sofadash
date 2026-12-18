import { defineConfig } from 'vitest/config';

export default defineConfig({
  // What the build writes in, from package.json.
  define: { __VERSION__: JSON.stringify('test') },
  test: {
    environment: 'jsdom',
    include: ['app/src/**/*.test.{ts,tsx}', 'scripts/**/*.test.mjs', 'service/**/*.test.mjs'],
  },
});
