import { chineseTitle } from '../core/book.ts';
import type { Here } from '../core/reader.ts';
import { BRAND } from './brand.ts';
import type { Dispatch } from './dispatch.ts';

interface Props {
  readonly here: Here;
  readonly simplified: boolean;
  readonly dispatch: Dispatch;
}

function PlainPlace({ chapter: { id, title } }: Pick<Here, 'chapter'>) {
  return title.short === undefined ? id : <span lang="zh-Hans">{title.short}</span>;
}

export function CoverBar({ here: { book, chapter }, simplified, dispatch }: Props) {
  return (
    <header class="cover-bar">
      <button
        class="title-slip"
        type="button"
        onClick={() => dispatch({ type: 'openCard', card: 'library' })}
      >
        <span class="for-screen-readers">Choose a book and chapter</span>
        <span class="title-slip-book" lang="zh">
          {chineseTitle(book.title, simplified)}
        </span>
        <span class="title-slip-place">
          {book.title.en} · {chapter.title.en ?? <PlainPlace chapter={chapter} />}
        </span>
        <span class="title-slip-arrow" aria-hidden="true">
          ▾
        </span>
      </button>
      <span class="brand">{BRAND}</span>
    </header>
  );
}
