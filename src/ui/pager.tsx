import { here, type Reader } from '../core/reader.ts';
import { neighbour } from '../core/shelf.ts';
import type { Dispatch } from './dispatch.ts';

export function Pager({ reader, dispatch }: { readonly reader: Reader; readonly dispatch: Dispatch }) {
  const { shelf, place } = reader;
  const { book } = here(reader);
  return (
    <nav class="pager" aria-label="Chapters">
      <button class="page-turn" type="button" disabled={!neighbour(shelf, place, -1)} onClick={() => dispatch({ type: 'step', by: -1 })}>
        ‹ Previous
      </button>
      <span class="position">
        {place.chapter + 1} of {book.chapters.length} in {book.title.en ?? book.id}
      </span>
      <button class="page-turn" type="button" disabled={!neighbour(shelf, place, 1)} onClick={() => dispatch({ type: 'step', by: 1 })}>
        Next ›
      </button>
    </nav>
  );
}
