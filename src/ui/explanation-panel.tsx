import { useRef } from 'preact/hooks';
import { chineseTitle } from '../core/book.ts';
import { charactersOf } from '../core/cells.ts';
import type { Rung } from '../core/ladder.ts';
import type { Line } from '../core/line.ts';
import type { Here } from '../core/reader.ts';
import type { Selected, Selection } from '../core/selection.ts';
import { BRAND } from './brand.ts';
import type { Dispatch } from './dispatch.ts';
import { useKeepRungInView, useStartAtTop } from './effects/use-keep-in-view.ts';

interface Props {
  readonly here: Here;
  readonly selected: Selected | undefined;
  readonly selection: Selection | undefined;
  readonly simplified: boolean;
  readonly dispatch: Dispatch;
}

export function ExplanationPanel({ here, selected, selection, simplified, dispatch }: Props) {
  const panel = useRef<HTMLElement>(null);
  useStartAtTop(panel, selection);
  const { glossLanguage } = here.book.about;

  return (
    <aside class="panel" ref={panel} aria-label="Explanation" aria-live="polite">
      {selected === undefined ? (
        <HowTo />
      ) : (
        <>
          <div class="panel-head">
            <span class="panel-reference">
              {chineseTitle(here.book.title, simplified)} · {chineseTitle(here.chapter.title, simplified)} · line {selected.line.number}
            </span>
            <button class="close" type="button" onClick={() => dispatch({ type: 'clearSelection' })}>
              Close
            </button>
          </div>
          <ol class="ladder">
            {selected.rungs.map((rung, index) => (
              <LadderRung
                key={index}
                rung={rung}
                line={selected.line}
                glossLanguage={glossLanguage}
                isActive={rung === selected.active}
                selection={selection}
                simplified={simplified}
                onTap={() => dispatch({ type: 'chooseRung', rung: index })}
              />
            ))}
          </ol>
          {selected.anchor === undefined ? (
            <Parts selected={selected} glossLanguage={glossLanguage} simplified={simplified} dispatch={dispatch} />
          ) : (
            <p class="hint">{selected.rungs.length > 1 && 'Tap the same character again to step wider.'}</p>
          )}
        </>
      )}
    </aside>
  );
}

function HowTo() {
  return (
    <div class="how-to">
      <h2>{BRAND}</h2>
      <p>Tap any character to see what it means.</p>
      <p>Tap the same character again to widen: character, word, phrase, whole line.</p>
      <p>Tap a line number to start from the whole line and work down.</p>
    </div>
  );
}

const LEVELS: Readonly<Record<Rung['level'], string>> = {
  char: 'Character',
  word: 'Word',
  phrase: 'Phrase',
  sentence: 'Sentence',
  line: 'Whole line',
};

interface RungProps {
  readonly rung: Rung;
  readonly line: Line;
  readonly glossLanguage: string | undefined;
  readonly isActive: boolean;
  readonly selection: Selection | undefined;
  readonly simplified: boolean;
  readonly onTap: () => void;
}

function LadderRung({ rung, line, glossLanguage, isActive, selection, simplified, onTap }: RungProps) {
  const item = useRef<HTMLLIElement>(null);
  useKeepRungInView(item, isActive, selection);
  const nothing = rung.bare ? 'No note for this character alone. See the wider levels below.' : 'No note yet.';
  return (
    <li ref={item} class={isActive ? 'rung is-active' : 'rung'}>
      <button class="rung-card" type="button" aria-pressed={isActive} onClick={onTap}>
        <span class="rung-level">{LEVELS[rung.level]}</span>
        <span class="rung-top">
          <span class="rung-characters" lang="zh">
            {charactersOf(line, rung, simplified)}
          </span>
          <span class="rung-pinyin">{line.pinyin.slice(rung.start, rung.end).join(' ')}</span>
        </span>
        {rung.gloss === undefined ? (
          rung.note === undefined && (
            <span class="rung-gloss">
              <span class="is-missing">{nothing}</span>
            </span>
          )
        ) : (
          <span class="rung-gloss" lang={glossLanguage}>
            {rung.gloss}
          </span>
        )}
        {isActive && rung.note !== undefined && (
          <span class="rung-note" lang={glossLanguage}>
            {rung.note}
          </span>
        )}
      </button>
    </li>
  );
}

interface PartsProps extends Pick<RungProps, 'glossLanguage' | 'simplified'> {
  readonly selected: Selected;
  readonly dispatch: Dispatch;
}

function Parts({ selected: { line, parts }, glossLanguage, simplified, dispatch }: PartsProps) {
  if (parts.length === 0) return <p class="hint">Tap a character in the line for its own note.</p>;
  return (
    <div class="parts">
      <h2>Parts of this line</h2>
      {parts.map((part) => (
        <button
          key={`${part.start}-${part.end}`}
          class={part.level === 'sentence' ? 'part is-sentence' : 'part'}
          type="button"
          onClick={() => dispatch({ type: 'choosePart', part })}
        >
          <b lang="zh">{charactersOf(line, part, simplified)}</b>
          <span lang={glossLanguage}>{part.gloss}</span>
        </button>
      ))}
    </div>
  );
}
