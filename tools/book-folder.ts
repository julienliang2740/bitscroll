import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Book } from '../src/core/book.ts';
import { listingOf, type Listing } from '../src/core/shelf.ts';

/** The one place books live. The reader, check-books and the index all read it. */
export const BOOKS = join(import.meta.dirname, '../public/books');

export interface BookFolder {
  /** The books that can be opened, in order of file name. */
  readonly listings: readonly Listing[];
  /** Everything wrong with the folder, each starting with the file's name. */
  readonly problems: readonly string[];
  readonly files: number;
}

export function readBookFolder(folder: string): BookFolder {
  const names = readdirSync(folder)
    .filter((name) => !name.startsWith('.'))
    .toSorted();
  const listings: Listing[] = [];
  const problems: string[] = [];
  const owners = new Map<string, string>();

  for (const name of names) {
    if (!name.endsWith('.json')) {
      problems.push(`${name}: this is not a book. Only .json book files belong in this folder.`);
      continue;
    }
    const checked = Book.read(new TextDecoder().decode(readFileSync(join(folder, name))));
    problems.push(...checked.problems.map((problem) => `${name}: ${problem}`));
    if (checked.book === null) continue;

    const { id } = checked.book;
    if (name !== `${id}.json`) problems.push(`${name}: the book's id is "${id}", so the file must be named ${id}.json.`);
    const owner = owners.get(id);
    if (owner !== undefined) problems.push(`${name}: ${owner} already has the id "${id}".`);
    owners.set(id, owner ?? name);
    listings.push(listingOf(checked.book));
  }
  if (names.length === 0) problems.push('There are no books here.');
  return { listings, problems, files: names.length };
}
