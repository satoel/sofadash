import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { root } from './bundle.mjs';

// The end-to-end tests do not open the files directly: on reload, Chromium sometimes forgets what
// a page from file:// had saved.
const PORT = 4173;
const FOLDERS = { '/app/': 'dist/app', '/dev/': '.dev/static' };
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.woff2': 'font/woff2',
};

createServer(async (request, response) => {
  const path = normalize(new URL(request.url, 'http://localhost').pathname);
  const prefix = Object.keys(FOLDERS).find((one) => path.startsWith(one));
  try {
    if (!prefix) throw new Error('Not served');
    const name = path.slice(prefix.length) || 'index.html';
    const body = await readFile(join(root, FOLDERS[prefix], name));
    response.writeHead(200, { 'Content-Type': TYPES[extname(name)] || 'text/plain' });
    response.end(body);
  } catch {
    response.writeHead(404).end();
  }
}).listen(PORT, '127.0.0.1');
