import { Book, chineseTitle } from '../core/book.ts';
import { chapterOf, type Reader } from '../core/reader.ts';
import { samePlace } from '../core/shelf.ts';
import { Card } from './card.tsx';
import type { Dispatch } from './dispatch.ts';

const PROBLEMS_SHOWN = 8;

export function Library({ reader, dispatch }: { readonly reader: Reader; readonly dispatch: Dispatch }) {
  const { shelf, place, prefs, fileProblems } = reader;

  const openFile = async (input: HTMLInputElement) => {
    const file = input.files?.[0];
    if (file === undefined) return;
    const text = await file.text();
    input.value = '';
    dispatch({ type: 'fileOpened', checked: Book.read(text) });
  };

  return (
    <Card title="Library" isOpen={reader.card === 'library'} onClose={() => dispatch({ type: 'cardClosed', card: 'library' })}>
      {shelf.map(({ book: { id, title, about, chapters } }, book) => (
        <div key={id} class="library-book">
          <div class="library-title">
            <b lang={about.simplifiedOnly ? 'zh-Hans' : 'zh'}>{chineseTitle(title, prefs.simplified)}</b>
            <span>{[title.pinyin, title.en].filter(Boolean).join(' · ')}</span>
          </div>
          <div class="library-chapters">
            {chapters.map((chapter, index) => {
              const there = { book, chapter: index };
              return (
                <button
                  key={chapter.id}
                  class="library-chapter"
                  type="button"
                  aria-current={samePlace(there, place)}
                  onClick={() => dispatch({ type: 'goTo', place: there })}
                >
                  <i lang={about.simplifiedOnly ? 'zh-Hans' : 'zh'}>{chineseTitle(chapter.title, prefs.simplified)}</i>
                  {chapter.title.en}
                </button>
              );
            })}
          </div>
        </div>
      ))}
      <div class="library-actions">
        <button
          class="action"
          type="button"
          disabled={chapterOf(reader) === undefined}
          onClick={() => dispatch({ type: 'openCard', card: 'format' })}
        >
          Show this chapter's file format
        </button>
        <label class="action">
          Open a book file (.json)
          <input type="file" accept=".json,application/json" onChange={(event) => void openFile(event.currentTarget)} />
        </label>
        {fileProblems.length > 0 && (
          <ul class="file-problems">
            {fileProblems.slice(0, PROBLEMS_SHOWN).map((problem, index) => (
              <li key={index}>{problem}</li>
            ))}
          </ul>
        )}
        <p class="small-print">
          {shelf.some(({ book: { about } }) => about.credit === undefined) &&
            'Sample edition with three short excerpts. Translations and notes were drafted by Claude for this demo; check them against a scholarly edition. '}
          A file you open stays in this browser tab only.
        </p>
      </div>
    </Card>
  );
}
