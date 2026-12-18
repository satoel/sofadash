// Checks a community theme folder with the same rules the TV uses before installing it.
// Usage: npm run validate-theme -- ./my-theme
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'esbuild';
import { JSDOM } from 'jsdom';
import { rawFiles, root } from './bundle.mjs';

let checker = null;

/** The TV's own readTheme, bundled for Node, with a DOM for the CSS parser. */
async function loadChecker() {
  if (checker) return checker;
  const { window } = new JSDOM('<!doctype html><html><head></head><body></body></html>');
  globalThis.document = window.document;
  globalThis.CSSStyleRule = window.CSSStyleRule;
  globalThis.CSSMediaRule = window.CSSMediaRule;
  const { outputFiles } = await build({
    entryPoints: [join(root, 'app/src/themes/install.ts')],
    bundle: true,
    write: false,
    format: 'esm',
    platform: 'neutral',
    plugins: [rawFiles],
    logLevel: 'silent',
  });
  const code = outputFiles[0].text;
  checker = await import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
  return checker;
}

/** Problems found in the theme in `folder`, or none. */
export async function validateFolder(folder) {
  const { readTheme, ThemeError } = await loadChecker();
  const read = async (path) => {
    const file = join(folder, path);
    return existsSync(file) && statSync(file).isFile() ? readFileSync(file, 'utf8') : null;
  };
  try {
    const theme = await readTheme(read);
    return { theme, problems: [] };
  } catch (error) {
    if (!(error instanceof ThemeError)) throw error;
    const problems = error.problems.length ? error.problems : [error.message];
    return { theme: null, problems };
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const folder = resolve(process.argv[2] || '.');
  const { theme, problems } = await validateFolder(folder);
  if (theme) {
    const { id, name, version, sofadashApi } = theme.manifest;
    console.log(`OK: ${name} (${id}) ${version}, for Sofadash themes ${sofadashApi}`);
  } else {
    console.error(`${folder} is not a theme Sofadash would install:`);
    for (const problem of problems) console.error(`- ${problem}`);
    process.exitCode = 1;
  }
}
