import { join } from 'node:path';
import { defineConfig } from 'vitest/config';
import { bookIndex } from './tools/book-index.ts';

/** `--mode kit` builds the same app around the kit's frozen books, for the end-to-end tests. */
export default defineConfig(({ mode }) => {
  const publicDir = mode === 'kit' ? 'judou-kit' : 'public';
  return {
    base: './',
    publicDir,
    build: { outDir: mode === 'kit' ? 'dist-kit' : 'dist' },
    plugins: [bookIndex(join(import.meta.dirname, publicDir, 'books'))],
    test: { include: ['tests/**/*.test.ts'] },
  };
});
