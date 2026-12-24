import type { About, Book, Title } from './book.ts';

/** What the library shows of a book before it is loaded. */
export interface Listing {
  readonly id: string;
  readonly title: Title;
  readonly about: About;
  readonly chapters: readonly { readonly id: string; readonly title: Title }[];
}

export function listingOf({ id, title, about, chapters }: Book): Listing {
  return { id, title, about, chapters: chapters.map((chapter) => ({ id: chapter.id, title: chapter.title })) };
}

/** One place in the library. A book is open once its file has been read. */
export type ShelfBook =
  | { readonly status: 'waiting' | 'failed'; readonly book: Listing }
  | { readonly status: 'open'; readonly book: Book };

export type Shelf = readonly ShelfBook[];

/** A chapter of the library, by position. */
export interface Place {
  readonly book: number;
  readonly chapter: number;
}

export const FIRST: Place = { book: 0, chapter: 0 };

export function samePlace(a: Place, b: Place): boolean {
  return a.book === b.book && a.chapter === b.chapter;
}

/** Every chapter in reading order. */
export function places(shelf: Shelf): readonly Place[] {
  return shelf.flatMap(({ book: { chapters } }, book) => chapters.map((_, chapter) => ({ book, chapter })));
}

/** The chapter before or after this one, going on into the next book. */
export function neighbour(shelf: Shelf, place: Place, by: -1 | 1): Place | undefined {
  const all = places(shelf);
  const here = all.findIndex((other) => samePlace(other, place));
  return all[here + by];
}

/** The part of a chapter's address after the #, such as daodejing-8. */
export function addressOf(shelf: Shelf, { book, chapter }: Place): string {
  const listing = shelf[book]?.book;
  return [listing?.id, listing?.chapters[chapter]?.id].map((id) => addressPart(id ?? '')).join('-');
}

/** The chapter an address leads to. The bare page, with no address, is the first chapter. */
export function placeAt(shelf: Shelf, address: string): Place | undefined {
  return address === '' ? FIRST : places(shelf).find((place) => addressOf(shelf, place) === address);
}

/** An id with other characters in it is a reported problem, but its book still opens and needs an address. */
function addressPart(id: string): string {
  return encodeURIComponent(id.toWellFormed()).replaceAll('-', '%2D');
}

/** Puts an opened book on the shelf, in place of one with the same id or at the end. */
export function shelve(shelf: Shelf, book: Book): { readonly shelf: Shelf; readonly index: number } {
  const same = shelf.findIndex((other) => other.book.id === book.id);
  const index = same === -1 ? shelf.length : same;
  return { shelf: shelf.toSpliced(index, 1, { status: 'open', book }), index };
}
