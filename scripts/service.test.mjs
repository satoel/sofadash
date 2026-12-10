// @vitest-environment node
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { buildService } from './service.mjs';

test("the service is something the TV's Node 4.4 can run", async () => {
  await expect(buildService(readFileSync('service/index.js', 'utf8'))).resolves.toContain(
    'onStart',
  );
});

test.each([
  'const { URL } = require("url")',
  'const f = (a = 1) => a',
  'f(...list)',
  'new URL("http://a")',
  'Object.values(a)',
])('rejects %s', (code) => expect(buildService(code)).rejects.toThrow());
