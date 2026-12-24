import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

/**
 * Serves dist/ the way the plainest static host would, from a folder deep inside a site:
 * files as they are, 404 for anything else. The end-to-end tests run against this, so they
 * prove that the build needs no server and works from any path.
 */
export const MOUNT = '/some/folder/';
export const PORT = 4179;

const TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.svg': 'image/svg+xml',
};

if (import.meta.main) {
  createServer((request, response) => {
    const path = new URL(request.url ?? '/', 'http://localhost').pathname;
    const inside = path.startsWith(MOUNT) ? path.slice(MOUNT.length) : '';
    const file = normalize(`/${path === MOUNT ? 'index.html' : inside}`);
    readFile(join('dist', file)).then(
      (body) => response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body),
      () => response.writeHead(404).end('Not found'),
    );
  }).listen(PORT);
}
