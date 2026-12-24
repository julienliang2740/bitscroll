import { useReducer } from 'preact/hooks';
import { chapterOf, here, reduce, selectedIn, type Reader } from '../core/reader.ts';
import { ChapterPage } from './chapter-page.tsx';
import { CoverBar } from './cover-bar.tsx';
import { DisplayToggles } from './display-toggles.tsx';
import { useAddress } from './effects/use-address.ts';
import { useCurrentBook } from './effects/use-current-book.ts';
import { useKeyboard } from './effects/use-keyboard.ts';
import { useSavedPrefs } from './effects/use-saved-prefs.ts';
import { ExplanationPanel } from './explanation-panel.tsx';
import { FormatView } from './format-view.tsx';
import { Library } from './library.tsx';
import { Pager } from './pager.tsx';

export function App({ start }: { readonly start: Reader }) {
  const [reader, dispatch] = useReducer(reduce, start);
  const { prefs, selection } = reader;
  const place = here(reader);
  const selected = selectedIn(reader);
  const { simplifiedOnly } = place.book.about;
  useAddress(reader, dispatch);
  useCurrentBook(place, dispatch);
  useKeyboard(reader, dispatch);
  useSavedPrefs(prefs);

  const classes = [
    'app',
    selected && 'has-selection',
    (prefs.simplified || simplifiedOnly) && 'is-simplified',
    !prefs.pinyin && 'without-pinyin',
  ].filter(Boolean);

  return (
    <div class={classes.join(' ')}>
      <CoverBar here={place} simplified={prefs.simplified} dispatch={dispatch} />
      <DisplayToggles prefs={prefs} simplifiedOnly={simplifiedOnly} dispatch={dispatch} />
      <ChapterPage
        key={reader.visit}
        here={place}
        chapter={chapterOf(reader)}
        selected={selected}
        selection={selection}
        prefs={prefs}
        onRetry={() => dispatch({ type: 'goTo', place: reader.place })}
        dispatch={dispatch}
      />
      <ExplanationPanel here={place} selected={selected} selection={selection} simplified={prefs.simplified} dispatch={dispatch} />
      <Pager reader={reader} dispatch={dispatch} />
      <Library reader={reader} dispatch={dispatch} />
      <FormatView reader={reader} dispatch={dispatch} />
    </div>
  );
}
