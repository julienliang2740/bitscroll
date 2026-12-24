import { useEffect } from 'preact/hooks';
import type { Here } from '../../core/reader.ts';
import type { Dispatch } from '../dispatch.ts';
import { fetchBook } from '../platform/fetch-book.ts';

/** Fetches the book being read, unless it is open already. */
export function useCurrentBook({ book: { id }, status }: Here, dispatch: Dispatch): void {
  const waiting = status === 'waiting';
  useEffect(() => {
    if (!waiting) return undefined;
    const leaving = new AbortController();
    void fetchBook(id, leaving.signal).then((book) => {
      if (leaving.signal.aborted) return;
      dispatch(book === null ? { type: 'bookFailed', id } : { type: 'bookLoaded', id, book });
    });
    return () => leaving.abort();
  }, [id, waiting, dispatch]);
}
