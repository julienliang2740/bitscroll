import type { Line, Span } from './line.ts';

/** One step of a ladder: how wide the explanation is, and what it says. */
export interface Rung {
  readonly level: Span['level'] | 'line';
  readonly start: number;
  readonly end: number;
  readonly gloss: string | undefined;
  readonly note: string | undefined;
  /** A character that has no note of its own. */
  readonly bare: boolean;
}

/** What the reader steps through by tapping one character again and again, narrowest first. */
export function ladder(line: Line, character: number): readonly Rung[] {
  const whole = wholeLine(line);
  if (line.characters.length === 1) return [whole];
  const around = line.spans.filter(({ start, end }) => start <= character && character < end);
  const alone = around.find((span) => width(span) === 1);
  const wider = around
    .filter((span) => width(span) > 1)
    .toSorted((a, b) => width(a) - width(b) || a.start - b.start);
  return [alone === undefined ? bareCharacter(character) : toRung(alone), ...wider.map(toRung), whole];
}

export function wholeLine({ characters, gloss, note }: Line): Rung {
  return { level: 'line', start: 0, end: characters.length, gloss, note, bare: false };
}

/** The words and phrases of a line in reading order, the longer first where two start together. */
export function parts(line: Line): readonly Span[] {
  return line.spans
    .filter((span) => width(span) > 1)
    .toSorted((a, b) => a.start - b.start || width(b) - width(a));
}

function bareCharacter(character: number): Rung {
  return { level: 'char', start: character, end: character + 1, gloss: undefined, note: undefined, bare: true };
}

function toRung({ level, start, end, gloss, note }: Span): Rung {
  return { level, start, end, gloss, note, bare: false };
}

function width({ start, end }: { readonly start: number; readonly end: number }): number {
  return end - start;
}

/** The short label for a character under the pointer: its pinyin and its own gloss, or failing that a word's or phrase's. */
export function preview(line: Line, character: number): string {
  const [first, second] = ladder(line, character);
  const wider = second?.level === 'line' ? undefined : second?.gloss;
  return [line.pinyin[character], first?.gloss ?? wider].filter((part) => part !== undefined).join(' · ');
}
