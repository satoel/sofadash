// @vitest-environment node
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, expect, test } from 'vitest';
import { validateFolder } from './validate-theme.mjs';

const copy = mkdtempSync(join(tmpdir(), 'sofadash-theme-'));
afterAll(() => rmSync(copy, { recursive: true, force: true }));

test('the example theme is one the TV would install', async () => {
  const { theme, problems } = await validateFolder('examples/tema-cine');
  expect(problems).toEqual([]);
  expect(theme.manifest.id).toBe('ejemplo.cine');
  expect(theme.css).toContain('.label');
}, 30000);

test('says what is wrong with a theme it would not install', async () => {
  cpSync('examples/tema-cine', copy, { recursive: true });
  writeFileSync(join(copy, 'theme.css'), '.label { background: url(https://example.com/x.png); }');
  const { theme, problems } = await validateFolder(copy);
  expect(theme).toBeNull();
  expect(problems.join(' ')).toMatch(/url/i);
}, 30000);
