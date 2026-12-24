import type { Plugin } from 'vite';
import { readBookFolder } from './book-folder.ts';

const NAME = 'virtual:book-index';
const RESOLVED = `\0${NAME}`;

/**
 * Gives the app its library as `virtual:book-index`, made from the book files in a folder each time
 * the app is built. A build stops at the first folder that check-books would refuse. While
 * developing, problems are printed instead and the page reloads when a book changes.
 */
export function bookIndex(folder: string): Plugin {
  let building = false;
  return {
    name: 'book-index',
    configResolved(config) {
      building = config.command === 'build';
    },
    resolveId(id) {
      return id === NAME ? RESOLVED : undefined;
    },
    load(id) {
      if (id !== RESOLVED) return undefined;
      const { listings, problems } = readBookFolder(folder);
      if (problems.length > 0) {
        const report = `Problems in ${folder}:\n${problems.join('\n')}`;
        if (building) this.error(report);
        this.warn(report);
      }
      return `export default ${JSON.stringify(listings)};`;
    },
    configureServer(server) {
      server.watcher.on('all', (_event, path) => {
        if (!path.startsWith(folder)) return;
        const index = server.moduleGraph.getModuleById(RESOLVED);
        if (index !== undefined) server.moduleGraph.invalidateModule(index);
        server.ws.send({ type: 'full-reload' });
      });
    },
  };
}
