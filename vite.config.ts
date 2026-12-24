import { defineConfig } from 'vitest/config';
import { bookIndex } from './tools/book-index.ts';

export default defineConfig({
  base: './',
  plugins: [bookIndex()],
  test: { include: ['tests/**/*.test.ts'] },
});
