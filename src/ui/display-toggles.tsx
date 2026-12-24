import type { Display, Prefs } from '../core/prefs.ts';
import type { Dispatch } from './dispatch.ts';

const TOGGLES: readonly { readonly display: keyof Display; readonly label: string }[] = [
  { display: 'pinyin', label: 'Pinyin' },
  { display: 'punctuation', label: 'Punctuation' },
  { display: 'translation', label: 'Translation' },
  { display: 'simplified', label: 'Simplified' },
];

export function DisplayToggles({ prefs, dispatch }: { readonly prefs: Prefs; readonly dispatch: Dispatch }) {
  return (
    <section class="display-toggles" aria-label="Display options">
      {TOGGLES.map(({ display, label }) => (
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
