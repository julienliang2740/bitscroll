import type { Reader } from '../core/reader.ts';
import { Card } from './card.tsx';
import type { Dispatch } from './dispatch.ts';
import { useBriefLabel } from './effects/use-brief-label.ts';

/** The current chapter as a book file. */
export function FormatView({ reader, dispatch }: { readonly reader: Reader; readonly dispatch: Dispatch }) {
  const entry = reader.shelf[reader.place.book];
  const file = reader.card === 'format' && entry?.status === 'open' ? entry.book.chapterFile(reader.place.chapter) : undefined;
  return (
    <Card
      title="This chapter as data"
      isOpen={file !== undefined}
      onClose={() => dispatch({ type: 'cardClosed', card: 'format' })}
      actions={<CopyButton text={file ?? ''} />}
    >
      <p class="small-print">
        One book is one JSON file. Notes point at text with <code>at</code> (the characters themselves), so nobody counts positions by
        hand.
      </p>
      <pre class="file" tabIndex={0}>
        {file}
      </pre>
    </Card>
  );
}

function CopyButton({ text }: { readonly text: string }) {
  const [label, showLabel] = useBriefLabel('Copy');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      showLabel('Copied');
    } catch {
      showLabel('Select the text to copy');
    }
  };
  return (
    <button class="action" type="button" onClick={() => void copy()}>
      {label}
    </button>
  );
}
