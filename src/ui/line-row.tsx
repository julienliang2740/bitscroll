import { useRef } from 'preact/hooks';
import { cells, type Cell, type Mark } from '../core/cells.ts';
import { preview } from '../core/ladder.ts';
import type { Line } from '../core/line.ts';
import type { Prefs } from '../core/prefs.ts';
import type { Selected, Selection } from '../core/selection.ts';
import type { Dispatch } from './dispatch.ts';
import { useKeepLineInView } from './effects/use-keep-in-view.ts';
import { previewAbove, type Preview } from './hover-preview.tsx';
import { hasMouse } from './platform/screen.ts';

interface Props {
  readonly line: Line;
  readonly glossLanguage: string | undefined;
  readonly index: number;
  /** Set when the selection is in this line. */
  readonly selected: Selected | undefined;
  readonly selection: Selection | undefined;
  readonly prefs: Prefs;
  readonly onPreview: (preview: Preview | undefined) => void;
  readonly dispatch: Dispatch;
}

export function LineRow({ line, glossLanguage, index, selected, selection, prefs, onPreview, dispatch }: Props) {
  const row = useRef<HTMLLIElement>(null);
  useKeepLineInView(row, selected !== undefined, selection, prefs);

  return (
    <li ref={row} class={selected === undefined ? 'line' : 'line is-current'}>
      {line.label !== undefined && <div class="line-label" lang={glossLanguage}>{line.label}</div>}
      <button
        class="line-number"
        type="button"
        aria-label={`Explain all of line ${line.number}`}
        onClick={() => dispatch({ type: 'tapLineNumber', line: index })}
      >
        <span>{line.number}</span>
      </button>
      <div class="line-body">
        <div class="line-text" lang="zh">
          {cells(line, prefs).map((cell) => (
            <CharacterCell
              key={cell.index}
              cell={cell}
              selected={selected}
              showPinyin={prefs.pinyin}
              onTap={() => dispatch({ type: 'tapCharacter', line: index, character: cell.index })}
              onEnter={(element) => {
                if (hasMouse()) onPreview(previewAbove(preview(line, cell.index), element));
              }}
              onLeave={() => onPreview(undefined)}
            />
          ))}
        </div>
        {prefs.translation && line.gloss !== undefined && (
          <p class="translation" lang={glossLanguage}>
            {line.gloss}
          </p>
        )}
      </div>
    </li>
  );
}

interface CellProps {
  readonly cell: Cell;
  readonly selected: Selected | undefined;
  readonly showPinyin: boolean;
  readonly onTap: () => void;
  readonly onEnter: (element: Element) => void;
  readonly onLeave: () => void;
}

function CharacterCell({ cell, selected, showPinyin, onTap, onEnter, onLeave }: CellProps) {
  const { index, character, pinyin, before, after } = cell;
  const { start, end } = selected?.active ?? { start: 0, end: 0 };
  const isLit = start <= index && index < end;
  const classes = [
    'character',
    isLit && 'is-lit',
    isLit && index === start && 'is-first',
    isLit && index === end - 1 && 'is-last',
    selected?.anchor === index && 'is-anchor',
  ].filter(Boolean);
  const mark = (each: Mark, key: number) => (
    <span key={key} class={`mark is-${each.side}${start < each.position && each.position < end ? ' is-lit' : ''}`}>
      {each.text}
    </span>
  );

  return (
    <span class="cell">
      {before.map(mark)}
      <button
        class={classes.join(' ')}
        type="button"
        onClick={onTap}
        onMouseEnter={(event) => onEnter(event.currentTarget)}
        onMouseLeave={onLeave}
      >
        {showPinyin && <span class="pinyin">{pinyin}</span>}
        <span class="glyph">{character}</span>
      </button>
      {after.map(mark)}
    </span>
  );
}
