import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

/**
 * Serves dist/ the way the plainest static host would, from a folder deep inside a site:
 * files as they are, 404 for anything else. The end-to-end tests run against this, so they
 * prove that the build needs no server and works from any path.
 */
const DIST = join(import.meta.dirname, '../dist');
const MOUNT = '/some/folder/';
const PORT = 4179;
export const ADDRESS = `http://localhost:${PORT}${MOUNT}`;

const TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
};

export async function startServer(): Promise<{ readonly url: string; close(): void }> {
  const server = createServer((request, response) => {
    const path = new URL(request.url ?? '/', ADDRESS).pathname;
    const file = normalize(path === MOUNT ? '/index.html' : `/${path.startsWith(MOUNT) ? path.slice(MOUNT.length) : ''}`);
    readFile(join(DIST, file)).then(
      (body) => response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body),
      () => response.writeHead(404).end('Not found'),
    );
  });
  await new Promise<void>((resolve) => server.listen(PORT, resolve));
  return { url: ADDRESS, close: () => server.close() };
}

if (import.meta.main) await startServer();
