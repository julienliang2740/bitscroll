import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { isList, isObject } from '../src/core/json.ts';

/**
 * Makes the edition of a judou/2 book that may be published: the original without the wording of the
 * printed translation. It only ever leaves things out. Nothing is added, reordered or reworded.
 *
 * Left out:
 * - a line's `gloss`, its translation in the printed book, and its `caution`, which corrects that translation;
 * - a chapter's `summary`, also from the printed book;
 * - in a `note`, each passage that quotes the translation; a note with nothing else in it goes as a whole;
 * - `gloss_credit`, and the words of `scope`, `credit` and `sources.book.use` that promise a translation.
 *
 * The rule for notes was read through by hand. Where it cut too much, or left a loose end, the note as it
 * should be is in public-edition.corrections.json, under its place in the book. That too only leaves things out.
 */

type Json = Readonly<Record<string, unknown>>;

/** A quotation this long, counted in characters, is the translation's wording. Shorter ones are single words. */
const SHORTEST_QUOTATION = 4;

const NAMES_THE_BOOK = /诵读本|本书|译文|译作|译为/;
const PROMISES: Readonly<Record<string, string>> = {
  scope: '及其译文、各卦提要',
  credit: '及每段译文',
  use: '，以及每段【译文】',
};

export function publicEdition(original: Json, corrections: Json = {}): Json {
  const unused = new Set(Object.keys(corrections));
  const at: Correct = (path, note, kept) => {
    const better = corrections[path];
    if (typeof better !== 'string') return kept;
    if (!isLeftOf(better, note)) throw new Error(`The correction of ${path} says something the note does not.`);
    unused.delete(path);
    return better;
  };
  const chapters = objects(original['chapters']);
  const classics = chapters.flatMap((chapter) => objects(chapter['lines']).map((line) => han(line['text']))).join('|');
  const quotes = (translation: string) => (words: string) => {
    return words.split('……').map(han).some(
      (wanted) => Array.from(wanted).length >= SHORTEST_QUOTATION && translation.includes(wanted) && !classics.includes(wanted),
    );
  };
  const everything = quotes(chapters.map(translationOf).join('|'));

  const book = omit(original, ['gloss_credit']);
  const edition = {
    ...without(without(book, 'scope'), 'credit'),
    sources: mapObject(book['sources'], (source, name) => (name === 'book' && isObject(source) ? without(source, 'use') : source)),
    glossary: mapObject(book['glossary'], (entry, key) => trimmed(entry, everything, at, `glossary/${key}`)),
    chapters: chapters.map((chapter, index) => publicChapter(chapter, quotes(translationOf(chapter)), at, `chapters/${index}`)),
  };
  if (unused.size > 0) throw new Error(`No such note: ${[...unused].join(', ')}`);
  return edition;
}

type Quotes = (words: string) => boolean;
/** The note at a place in the book: as the rule left it, or as it was corrected. */
type Correct = (path: string, note: string, kept: string) => string;

/** Is `part` what remains of `whole` after leaving characters out? */
function isLeftOf(part: string, whole: string): boolean {
  const rest = whole[Symbol.iterator]();
  return Array.from(part).every((character) => {
    for (let next = rest.next(); next.done !== true; next = rest.next()) if (next.value === character) return true;
    return false;
  });
}

function publicChapter(original: Json, quotes: Quotes, at: Correct, path: string): Json {
  const chapter = omit(original, ['summary']);
  const glossary =
    chapter['glossary'] === undefined ? {} : { glossary: mapObject(chapter['glossary'], (entry, key) => trimmed(entry, quotes, at, `${path}/glossary/${key}`)) };
  return { ...chapter, ...glossary, lines: objects(chapter['lines']).map((line, index) => publicLine(line, quotes, at, `${path}/lines/${index}`)) };
}

function publicLine(original: Json, quotes: Quotes, at: Correct, path: string): Json {
  const line = omit(original, ['gloss', 'caution']);
  const notes = line['notes'] === undefined ? {} : { notes: objects(line['notes']).map((note, index) => trimmed(note, quotes, at, `${path}/notes/${index}`)) };
  return { ...withTrimmedNote(line, quotes, at, path), ...notes };
}

function trimmed(entry: unknown, quotes: Quotes, at: Correct, path: string): unknown {
  return isObject(entry) ? withTrimmedNote(entry, quotes, at, path) : entry;
}

function withTrimmedNote(entry: Json, quotes: Quotes, at: Correct, path: string): Json {
  const { note } = entry;
  if (typeof note !== 'string') return entry;
  const kept = at(`${path}/note`, note, withoutQuotations(note, quotes));
  return kept === '' ? omit(entry, ['note']) : { ...entry, note: kept };
}

/**
 * Leaves out what quotes the translation: a remark in brackets, or the part of a sentence from the clause
 * that names the book up to the sentence's end.
 */
export function withoutQuotations(note: string, quotes: Quotes): string {
  const isQuoting = (words: string) =>
    NAMES_THE_BOOK.test(words) && Array.from(words.matchAll(/“([^“”]*)”/g)).some(([, quoted]) => quotes(quoted ?? ''));

  const bare = note.replaceAll(/（[^（）]*）/g, (remark) => (isQuoting(remark) ? '' : remark));
  let kept = '';
  for (const { words, end } of split(bare, '。；！？')) {
    if (!isQuoting(words)) {
      kept += words + end;
      continue;
    }
    const clauses = split(words, '，：');
    const from = clauses.findIndex((clause) => NAMES_THE_BOOK.test(clause.words));
    const before = clauses.slice(0, Math.max(from, 0));
    const opening = before.map((clause) => clause.words + clause.end).join('').replace(/[，：]$/, '');
    if (opening !== '' && !isQuoting(opening)) kept += opening + end;
    else if (end !== '；') kept = kept.replace(/；$/, end);
  }
  return kept.replace(/；$/, '。');
}

/** Splits at any of `marks` outside quotation marks and brackets. */
function split(text: string, marks: string): readonly { readonly words: string; readonly end: string }[] {
  const pieces: { words: string; end: string }[] = [];
  let words = '';
  let depth = 0;
  for (const character of text) {
    if ('“‘（《【'.includes(character)) depth += 1;
    if ('”’）》】'.includes(character)) depth -= 1;
    if (depth === 0 && marks.includes(character)) {
      pieces.push({ words, end: character });
      words = '';
    } else words += character;
  }
  return words === '' ? pieces : [...pieces, { words, end: '' }];
}

function translationOf(chapter: Json): string {
  return [chapter['summary'], ...objects(chapter['lines']).map((line) => line['gloss'])].map(han).join('|');
}

function han(text: unknown): string {
  return typeof text === 'string' ? text.replaceAll(/[^\p{Script=Han}]/gu, '') : '';
}

function omit(object: Json, fields: readonly string[]): Json {
  return Object.fromEntries(Object.entries(object).filter(([field]) => !fields.includes(field)));
}

function without(object: Json, field: string): Json {
  const text = object[field];
  const promise = PROMISES[field] ?? '';
  if (typeof text !== 'string' || !text.includes(promise)) throw new Error(`"${field}" no longer says "${promise}". Read it, then change PROMISES.`);
  return { ...object, [field]: text.replace(promise, '') };
}

function objects(value: unknown): readonly Json[] {
  if (!isList(value)) throw new Error('This is not a judou/2 book: a list is missing.');
  return value.map((item) => {
    if (!isObject(item)) throw new Error('This is not a judou/2 book: a list holds something that is not an object.');
    return item;
  });
}

function mapObject(value: unknown, change: (item: unknown, name: string) => unknown): Json {
  if (!isObject(value)) throw new Error('This is not a judou/2 book: an object is missing.');
  return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, change(item, name)]));
}

function readObject(path: string): Json {
  const value: unknown = JSON.parse(readFileSync(path, 'utf8'));
  if (!isObject(value)) throw new Error(`${path} is not a JSON object.`);
  return value;
}

if (import.meta.main) {
  const root = join(import.meta.dirname, '..');
  const corrections = readObject(join(import.meta.dirname, 'public-edition.corrections.json'));
  const edition = publicEdition(readObject(join(root, 'private/yijing.json')), corrections);
  writeFileSync(join(root, 'public/books/yijing.json'), JSON.stringify(edition, null, 1));
}
