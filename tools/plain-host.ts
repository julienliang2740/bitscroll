import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';

/**
 * Serves the builds the way the plainest static host would, each from a folder deep inside a site:
 * files as they are, 404 for anything else. The end-to-end tests run against this, so they prove
 * that a build needs no server and works from any path.
 */
const PORT = 4179;
const ROOT = join(import.meta.dirname, '..');
const MOUNTS: Readonly<Record<string, string>> = { '/shipped/here/': 'dist', '/some/folder/': 'dist-kit' };

const address = (mount: string) => `http://localhost:${PORT}${mount}`;

/** The real build, with the books in public/books. */
export const SHIPPED = address('/shipped/here/');
/** The same app with the kit's three frozen books, for tests that say what is on the page. */
export const WITH_KIT_BOOKS = address('/some/folder/');

const TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
};

function fileFor(url: string): string | undefined {
  const { pathname } = new URL(url, 'http://localhost');
  const [mount, folder] = Object.entries(MOUNTS).find(([prefix]) => pathname.startsWith(prefix)) ?? [];
  if (mount === undefined || folder === undefined) return undefined;
  const inside = pathname === mount ? 'index.html' : pathname.slice(mount.length);
  return join(ROOT, folder, normalize(`/${inside}`));
}

export async function startHost(): Promise<{ close(): void }> {
  const server = createServer((request, response) => {
    const file = fileFor(request.url ?? '/') ?? '';
    readFile(file).then(
      (body) => response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body),
      () => response.writeHead(404).end('Not found'),
    );
  });
  await new Promise<void>((resolve) => server.listen(PORT, resolve));
  return { close: () => server.close() };
}

if (import.meta.main) await startHost();
