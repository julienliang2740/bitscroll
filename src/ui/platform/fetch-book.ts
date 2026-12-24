import { Book } from '../../core/book.ts';

/** Fetches one of the books the app serves, or null when it cannot be had. */
export async function fetchBook(id: string, signal: AbortSignal): Promise<Book | null> {
  try {
    const response = await fetch(new URL(`books/${encodeURIComponent(id)}.json`, document.baseURI), { signal });
    return response.ok ? Book.read(await response.text()).book : null;
  } catch {
    return null;
  }
}
