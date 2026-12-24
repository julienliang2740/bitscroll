import type { About } from '../core/book.ts';
import type { Display, Prefs } from '../core/prefs.ts';
import type { Dispatch } from './dispatch.ts';

const TOGGLES: readonly { readonly display: keyof Display; readonly label: string }[] = [
  { display: 'pinyin', label: 'Pinyin' },
  { display: 'punctuation', label: 'Punctuation' },
  { display: 'translation', label: 'Translation' },
  { display: 'simplified', label: 'Simplified' },
];

interface Props {
  readonly prefs: Prefs;
  readonly about: About;
  readonly dispatch: Dispatch;
}

/** A switch that would do nothing in this book is not offered. */
function isUseful(display: keyof Display, { simplifiedOnly, translated }: About): boolean {
  if (display === 'simplified') return !simplifiedOnly;
  return display !== 'translation' || translated;
}

export function DisplayToggles({ prefs, about, dispatch }: Props) {
  return (
    <section class="display-toggles" aria-label="Display options">
      {TOGGLES.filter(({ display }) => isUseful(display, about)).map(({ display, label }) => (
        <button
          key={display}
          class="toggle"
          type="button"
          aria-pressed={prefs[display]}
          onClick={() => dispatch({ type: 'toggle', display })}
        >
          {label}
        </button>
      ))}
    </section>
  );
}
