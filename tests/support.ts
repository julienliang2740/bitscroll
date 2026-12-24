import { readFileSync } from 'node:fs';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { Book } from '../src/core/book.ts';
import { isObject } from '../src/core/json.ts';

export function readText(path: string): string {
  return readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
}

export function readJson(path: string): unknown {
  return JSON.parse(readText(path));
}

/** The book in a file that is expected to be good. */
export function goodBook(path: string): Book {
  const { book, problems } = Book.read(readText(path));
  if (book === null || problems.length > 0) throw new Error(`${path} should be a good book: ${problems.join(' ')}`);
  return book;
}

/** The value, or a failed test: for lookups the test relies on. */
export function present<T>(value: T): NonNullable<T> {
  if (value === null || value === undefined) throw new Error('The test expected a value here.');
  return value;
}

const schema = readJson('judou-kit/format/judou-1.schema.json');
if (!isObject(schema)) throw new Error('The schema is not an object.');

/** Does the kit's JSON Schema accept this? It covers the shape of a book, not the rules between fields. */
export const fitsSchema = new Ajv2020().compile(schema);
