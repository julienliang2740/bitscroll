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
  /** The book has one script, so there is nothing to switch. */
  readonly simplifiedOnly: boolean;
  readonly dispatch: Dispatch;
}

export function DisplayToggles({ prefs, simplifiedOnly, dispatch }: Props) {
  return (
    <section class="display-toggles" aria-label="Display options">
      {TOGGLES.filter(({ display }) => display !== 'simplified' || !simplifiedOnly).map(({ display, label }) => (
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
