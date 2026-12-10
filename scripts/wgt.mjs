import './build.mjs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { zipSync } from 'fflate';
import { buildService } from './service.mjs';
import { root, version } from './bundle.mjs';

const files = {};
for (const name of await readdir(`${root}dist/app`)) {
  files[name] = await readFile(`${root}dist/app/${name}`);
}
files['service/index.js'] = Buffer.from(
  await buildService(await readFile(`${root}service/index.js`, 'utf8')),
);
files['icon.png'] = await readFile(`${root}tizen/icon.png`);
const config = await readFile(`${root}tizen/config.xml`, 'utf8');
files['config.xml'] = Buffer.from(config.replace('version="{{version}}"', `version="${version}"`));

// Unsigned on purpose: Apps2Samsung signs it while installing.
const wgt = zipSync(files);
await writeFile(`${root}dist/sofadash.wgt`, wgt);
console.log(`dist/sofadash.wgt ${version}: ${(wgt.length / 1024).toFixed(1)} KB`);
