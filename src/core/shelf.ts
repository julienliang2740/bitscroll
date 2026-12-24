import type { Book, Title } from './book.ts';

/** What the library shows of a book before it is loaded. */
export interface Listing {
  readonly id: string;
  readonly title: Title;
  readonly chapters: readonly { readonly id: string; readonly title: Title }[];
}

export function listingOf({ id, title, chapters }: Book): Listing {
  return { id, title, chapters: chapters.map((chapter) => ({ id: chapter.id, title: chapter.title })) };
}
