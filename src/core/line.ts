import { Fields } from './fields.ts';
import type { Format, Kind } from './format.ts';
import { readMeaning, wantedCharacters, type Glossary, type Meaning } from './meaning.ts';
import type { Report } from './report.ts';
import { codePoints, isHan, occurrences } from './text.ts';

/** A meaning attached to the characters from `start` up to, not including, `end`. */
export interface Span extends Meaning {
  readonly start: number;
  readonly end: number;
  readonly level: 'char' | Kind;
  readonly from: 'note' | 'glossary';
}

export interface Line {
  /** The line's place in its chapter in the file, from 1. */
  readonly number: number;
  /** Every code point of the text, punctuation included. */
  readonly text: readonly string[];
  /** The same in simplified script, position for position. */
  readonly simplified: readonly string[] | undefined;
  /** The Chinese characters of the text, at least one. All positions count these. */
  readonly characters: readonly string[];
  /** One syllable per character, or none at all. */
  readonly pinyin: readonly string[];
  readonly spans: readonly Span[];
  readonly gloss: string | undefined;
  readonly note: string | undefined;
  readonly label: string | undefined;
}

export function readLine(fields: Fields, number: number, glossary: Glossary, format: Format): Line | undefined {
  const text = readText(fields);
  if (text === undefined) return undefined;
  const characters = text.filter(isHan);
  return {
    number,
    text,
    characters,
    simplified: readSimplified(fields, text),
    pinyin: readPinyin(fields, characters),
    gloss: fields.text('gloss'),
    note: fields.text('note'),
    label: fields.text('label'),
    spans: addGlossary(readNotes(fields, characters, format), characters, glossary),
  };
}

function readText(fields: Fields): readonly string[] | undefined {
  const written = fields.requiredText('text', () => fields.report.add('"text" is missing.'));
  if (written === undefined) return undefined;
  const text = codePoints(written);
  if (text.some(isHan)) return text;
  fields.report.add('"text" has no Chinese characters in it.');
  return undefined;
}

function readSimplified(fields: Fields, text: readonly string[]): readonly string[] | undefined {
  const written = fields.text('simp');
  if (written === undefined) return undefined;
  const simplified = codePoints(written);
  if (simplified.length !== text.length) {
    fields.report.add('"simp" must be the same length as "text".');
    return undefined;
  }
  for (const [index, simple] of simplified.entries()) {
    const original = text[index] ?? '';
    if (isHan(original) ? !isHan(simple) : simple !== original) {
      fields.report.add(`"simp" has "${simple}" where "text" has "${original}".`);
      return undefined;
    }
  }
  return simplified;
}

function readPinyin(fields: Fields, characters: readonly string[]): readonly string[] {
  const syllables = (fields.text('pinyin') ?? '').split(/\s+/).filter((syllable) => syllable !== '');
  if (syllables.length === 0 || syllables.length === characters.length) return syllables;
  fields.report.add(`pinyin has ${syllables.length} syllables for ${characters.length} characters.`);
  return [];
}

function readNotes(fields: Fields, characters: readonly string[], format: Format): readonly Span[] {
  const spans: Span[] = [];
  for (const [index, value] of (fields.list('notes') ?? []).entries()) {
    const span = readNote(value, `note ${index + 1}`, characters, spans, format, fields.report);
    if (span !== undefined) spans.push(span);
  }
  return spans;
}

function readNote(
  value: unknown,
  position: string,
  characters: readonly string[],
  earlier: readonly Span[],
  format: Format,
  line: Report,
): Span | undefined {
  const note = Fields.of(value, position, line);
  const at = note?.requiredText('at', () => line.add(`${position} has no "at".`));
  if (note === undefined || at === undefined) return undefined;

  const name = `note "${at}"`;
  const meaning = readMeaning(value, name, format, line);
  if (meaning === undefined) return undefined;

  const n = note.raw('n');
  if (n !== undefined && !(typeof n === 'number' && Number.isInteger(n) && n >= 1)) {
    line.add(`${name}: "n" must be a whole number, 1 or more.`);
    return undefined;
  }
  const wanted = wantedCharacters(at, format);
  const start = occurrences(characters, wanted)[(n ?? 1) - 1];
  if (start === undefined) {
    line.add(`${name}${n === undefined ? '' : ` (n=${n})`} is not in the text.`);
    return undefined;
  }
  const end = start + wanted.length;
  if (covers(earlier, start, end)) {
    line.add(`two notes cover "${at}" at the same place.`);
    return undefined;
  }
  if (isWholeLine(wanted, characters)) {
    line.add(`${name} covers the whole line; use the line's own "gloss" and "note".`);
    return undefined;
  }
  return toSpan(meaning, start, end, 'note');
}

/** Adds each glossary entry wherever its characters occur, except where a note covers the same place. */
function addGlossary(notes: readonly Span[], characters: readonly string[], glossary: Glossary): readonly Span[] {
  const entries = glossary
    .filter(({ key }) => !isWholeLine(key, characters))
    .flatMap(({ key, meaning }) =>
      occurrences(characters, key)
        .filter((start) => !covers(notes, start, start + key.length))
        .map((start) => toSpan(meaning, start, start + key.length, 'glossary')),
    );
  return [...notes, ...entries];
}

function covers(spans: readonly Span[], start: number, end: number): boolean {
  return spans.some((span) => span.start === start && span.end === end);
}

/** The whole line has its own gloss and note. In a line of one character, a note on it is a character note. */
function isWholeLine(found: readonly string[], characters: readonly string[]): boolean {
  return found.length === characters.length && characters.length > 1;
}

function toSpan(meaning: Meaning, start: number, end: number, from: Span['from']): Span {
  const length = end - start;
  const byLength = length === 1 ? 'char' : length === 2 ? 'word' : 'phrase';
  return { ...meaning, start, end, level: meaning.kind ?? byLength, from };
}
