import type { Line } from './line.ts';
import { isHan } from './text.ts';

export interface Mark {
  readonly text: string;
  readonly side: 'opening' | 'closing' | 'plain';
  /** How many characters of the line come before it. */
  readonly position: number;
}

/** One character with the punctuation that must stay beside it, whatever row it lands on. */
export interface Cell {
  /** The character's place in the line. */
  readonly index: number;
  readonly character: string;
  readonly pinyin: string | undefined;
  readonly before: readonly Mark[];
  readonly after: readonly Mark[];
}

const OPENING = '「『（《〈“‘';
const CLOSING = '」』）》〉”’';

/**
 * The line as character cells. An opening quote stays with the character after it, everything else
 * with the character before it, so no row starts with punctuation or ends on an open quote.
 */
export function cells(line: Line, show: { readonly punctuation: boolean; readonly simplified: boolean }): readonly Cell[] {
  const shown = (show.simplified ? line.simplified : undefined) ?? line.text;
  const row: { character: string; before: Mark[]; after: Mark[] }[] = [];
  let waiting: Mark[] = [];

  for (const [place, original] of line.text.entries()) {
    const text = shown[place] ?? original;
    if (isHan(original)) {
      row.push({ character: text, before: waiting, after: [] });
      waiting = [];
    } else if (show.punctuation && !/\s/.test(text)) {
      const mark: Mark = { text, side: sideOf(text), position: row.length };
      const last = row.at(-1);
      if (last === undefined || mark.side === 'opening' || waiting.length > 0) waiting.push(mark);
      else last.after.push(mark);
    }
  }
  row.at(-1)?.after.push(...waiting);
  return row.map((cell, index) => ({ ...cell, index, pinyin: line.pinyin[index] }));
}

function sideOf(text: string): Mark['side'] {
  if (OPENING.includes(text)) return 'opening';
  return CLOSING.includes(text) ? 'closing' : 'plain';
}

/** The characters of part of a line, in the script being shown. */
export function charactersOf(line: Line, { start, end }: { readonly start: number; readonly end: number }, simplified: boolean): string {
  return cells(line, { punctuation: false, simplified })
    .slice(start, end)
    .map((cell) => cell.character)
    .join('');
}
