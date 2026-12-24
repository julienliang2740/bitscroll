import { useRef, useState } from 'preact/hooks';
import { chineseTitle, type Chapter } from '../core/book.ts';
import type { Prefs } from '../core/prefs.ts';
import type { Here } from '../core/reader.ts';
import type { Selected, Selection } from '../core/selection.ts';
import type { Dispatch } from './dispatch.ts';
import { useSwipe } from './effects/use-swipe.ts';
import { Hexagram } from './hexagram.tsx';
import { HoverPreview, type Preview } from './hover-preview.tsx';
import { LineRow } from './line-row.tsx';

interface Props {
  readonly here: Here;
  /** Undefined until the book has been fetched. */
  readonly chapter: Chapter | undefined;
  readonly selected: Selected | undefined;
  readonly selection: Selection | undefined;
  readonly prefs: Prefs;
  readonly onRetry: () => void;
  readonly dispatch: Dispatch;
}

export function ChapterPage({ here, chapter, selected, selection, prefs, onRetry, dispatch }: Props) {
  const page = useRef<HTMLElement>(null);
  const [preview, setPreview] = useState<Preview>();
  useSwipe(page, dispatch);
  const { title } = here.chapter;
  const { glossLanguage, credit } = here.book.about;

  return (
    <main class="page" ref={page} tabIndex={-1} aria-busy={here.status === 'waiting'} onScroll={() => setPreview(undefined)}>
      <div class="column">
        <header class="chapter-head">
          {chapter?.hexagram !== undefined && <Hexagram lines={chapter.hexagram} />}
          <div>
            <h1 class="chapter-title" lang="zh">
              {chineseTitle(title, prefs.simplified)}
            </h1>
            <p class="chapter-english">{title.en ?? title.pinyin}</p>
            {chapter?.summary !== undefined && <p class="chapter-summary" lang={glossLanguage}>{chapter.summary}</p>}
          </div>
        </header>
        {here.status === 'failed' && <LoadProblem onRetry={onRetry} />}
        {chapter !== undefined && (
          <>
            {!prefs.tipSeen && (
              <p class="tip">Tap a character for its meaning. Tap it again to widen to the word, the phrase, then the whole line.</p>
            )}
            <ol class="lines">
              {chapter.lines.map((line, index) => (
                <LineRow
                  key={line.number}
                  line={line}
                  glossLanguage={glossLanguage}
                  index={index}
                  selected={selected?.line === line ? selected : undefined}
                  selection={selection}
                  prefs={prefs}
                  onPreview={setPreview}
                  dispatch={dispatch}
                />
              ))}
            </ol>
            {credit === undefined ? (
              <p class="footer-note">Sample edition. Translations and notes were drafted by Claude for this demo.</p>
            ) : (
              <p class="footer-note" lang={glossLanguage}>
                {credit}
              </p>
            )}
          </>
        )}
      </div>
      {preview && <HoverPreview {...preview} />}
    </main>
  );
}

function LoadProblem({ onRetry }: { readonly onRetry: () => void }) {
  return (
    <div class="load-problem" role="alert">
      <p>This book could not be loaded. Check your connection, then try again.</p>
      <button class="action" type="button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
