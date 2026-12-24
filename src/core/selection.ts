import type { Chapter } from './book.ts';
import { ladder, parts, wholeLine, type Rung } from './ladder.ts';
import type { Line, Span } from './line.ts';

/** What the reader has selected. Lines, characters and rungs all count from 0. */
export type Selection =
  | { readonly kind: 'line'; readonly line: number }
  | { readonly kind: 'character'; readonly line: number; readonly character: number; readonly rung: number };

/** A selection looked up in its chapter: everything the page and the panel need to draw it. */
export interface Selected {
  readonly line: Line;
  /** The tapped character, or undefined when the line was selected from its number. */
  readonly anchor: number | undefined;
  readonly rungs: readonly Rung[];
  /** The rung in force. Its range is what the page highlights. */
  readonly active: Rung;
  /** Listed only in the whole-line view. */
  readonly parts: readonly Span[];
}

export function resolve(chapter: Chapter, selection: Selection | undefined): Selected | undefined {
  const line = selection === undefined ? undefined : chapter.lines[selection.line];
  if (selection === undefined || line === undefined) return undefined;
  if (selection.kind === 'line') {
    const whole = wholeLine(line);
    return { line, anchor: undefined, rungs: [whole], active: whole, parts: parts(line) };
  }
  if (selection.character >= line.characters.length) return undefined;
  const rungs = ladder(line, selection.character);
  const active = rungs[selection.rung];
  return active === undefined ? undefined : { line, anchor: selection.character, rungs, active, parts: [] };
}

export function chooseLine(line: number): Selection {
  return { kind: 'line', line };
}

function chooseCharacter(line: number, character: number): Selection {
  return { kind: 'character', line, character, rung: 0 };
}

/** The first tap selects the character. Each further tap widens one rung, and after the last starts over. */
export function tapCharacter(chapter: Chapter, selection: Selection | undefined, line: number, character: number): Selection {
  const again = selection?.kind === 'character' && selection.line === line && selection.character === character;
  if (!again) return chooseCharacter(line, character);
  const rungs = rungCount(chapter, selection);
  return { ...selection, rung: (selection.rung + 1) % rungs };
}

/** Selects the whole line, or clears it when it already is. */
export function tapLineNumber(selection: Selection | undefined, line: number): Selection | undefined {
  return selection?.kind === 'line' && selection.line === line ? undefined : chooseLine(line);
}

export function chooseRung(selection: Selection, rung: number): Selection {
  return selection.kind === 'line' ? selection : { ...selection, rung };
}

/** Selects one of the line's words or phrases, from its first character. */
export function choosePart(chapter: Chapter, selection: Selection, part: Span): Selection {
  const first = chooseCharacter(selection.line, part.start);
  const rungs = resolve(chapter, first)?.rungs ?? [];
  const rung = rungs.findIndex(({ start, end }) => start === part.start && end === part.end);
  return chooseRung(first, Math.max(rung, 0));
}

/** Moves to the previous or next character of the line, stopping at its ends. */
export function moveAlong(chapter: Chapter, selection: Selection, by: -1 | 1): Selection {
  if (selection.kind === 'line') return selection;
  const characters = chapter.lines[selection.line]?.characters.length ?? 1;
  return chooseCharacter(selection.line, within(selection.character + by, characters));
}

/** Goes one rung wider or narrower, stopping at the ends of the ladder. */
export function widen(chapter: Chapter, selection: Selection, by: -1 | 1): Selection {
  return selection.kind === 'line' ? selection : chooseRung(selection, within(selection.rung + by, rungCount(chapter, selection)));
}

function rungCount(chapter: Chapter, selection: Selection): number {
  return resolve(chapter, selection)?.rungs.length ?? 1;
}

function within(index: number, length: number): number {
  return Math.min(Math.max(index, 0), length - 1);
}
