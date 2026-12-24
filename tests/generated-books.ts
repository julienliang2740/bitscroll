import * as fc from 'fast-check';

/** Raw books that follow every rule of the format, notes and repeats included. */

const HAN = Array.from('道可名非常之不天地人𠀀');
const PUNCTUATION = Array.from('，。；「」、 ');
const SYLLABLES = ['dào', 'kě', 'míng', 'fēi'];

const han = fc.constantFrom(...HAN);
const words = fc.string({ unit: 'grapheme-ascii', minLength: 1, maxLength: 12 });
const optional = <T>(arbitrary: fc.Arbitrary<T>) => fc.option(arbitrary, { nil: undefined });
const kind = optional(fc.constantFrom('word', 'phrase'));

/** Drops the fields that are undefined, as a file would. */
function written(fields: Readonly<Record<string, unknown>>): Readonly<Record<string, unknown>> {
  return Object.fromEntries(Object.entries(fields).filter(([, value]) => value !== undefined));
}

function countAt(characters: readonly string[], at: string, start: number): number {
  const length = Array.from(at).length;
  return characters.slice(0, start + 1).filter((_, i) => characters.slice(i, i + length).join('') === at).length;
}

const line = fc
  .array(fc.oneof({ weight: 3, arbitrary: han }, { weight: 1, arbitrary: fc.constantFrom(...PUNCTUATION) }), {
    minLength: 1,
    maxLength: 12,
  })
  .filter((text) => text.some((c) => !PUNCTUATION.includes(c)))
  .chain((text) => {
    const characters = text.filter((c) => !PUNCTUATION.includes(c));
    const place = fc.record({
      start: fc.nat({ max: characters.length - 1 }),
      length: fc.integer({ min: 1, max: Math.max(1, characters.length - 1) }),
      gloss: words,
      note: optional(words),
      kind,
    });
    return fc.record({
      withPinyin: fc.boolean(),
      withSimplified: fc.boolean(),
      gloss: optional(words),
      note: optional(words),
      label: optional(words),
      places: fc.uniqueArray(place, {
        maxLength: 5,
        selector: ({ start, length }) => `${start}-${Math.min(characters.length, start + length)}`,
      }),
    }).map(({ withPinyin, withSimplified, places, ...rest }) =>
      written({
        ...rest,
        text: text.join(''),
        simp: withSimplified ? text.join('') : undefined,
        pinyin: withPinyin ? characters.map((_, i) => SYLLABLES[i % SYLLABLES.length]).join(' ') : undefined,
        notes: places
          .filter(({ start, length }) => start + length <= characters.length)
          .map(({ start, length, ...meaning }) => {
            const at = characters.slice(start, start + length).join('');
            return written({ ...meaning, at, n: countAt(characters, at, start) });
          }),
      }),
    );
  });

const id = fc.stringMatching(/^[A-Za-z0-9]{1,8}$/);

const chapter = fc
  .record({
    title: fc.record({ zh: words }),
    summary: optional(words),
    hexagram: optional(fc.stringMatching(/^[01]{6}$/)),
    lines: fc.array(line, { minLength: 1, maxLength: 4 }),
  })
  .map(written);

const glossaryKey = fc.array(han, { minLength: 1, maxLength: 3 }).map((key) => key.join(''));

export const rawBook = fc
  .record({
    format: fc.constant('judou/1'),
    id,
    title: fc.record({ zh: words, en: words }),
    glossary: fc.dictionary(glossaryKey, fc.oneof(words, fc.record({ gloss: words, note: optional(words), kind }).map(written))),
    chapters: fc
      .tuple(fc.uniqueArray(id, { minLength: 1, maxLength: 4 }), fc.array(chapter, { minLength: 4, maxLength: 4 }))
      .map(([ids, chapters]) => ids.map((chapterId, i) => ({ id: chapterId, ...chapters[i] }))),
  });

/** The same books with one value, anywhere, replaced by any JSON at all. */
export const damagedBook = fc
  .tuple(rawBook, fc.nat(), fc.jsonValue({ maxDepth: 2 }))
  .map(([book, place, value]): unknown => {
    let index = 0;
    const total = JSON.stringify(book, (_key, inner: unknown) => {
      index += 1;
      return inner;
    }).length;
    const target = total === 0 ? 0 : place % index;
    index = 0;
    return JSON.parse(
      JSON.stringify(book, (_key, inner: unknown) => {
        index += 1;
        return index - 1 === target && target > 0 ? value : inner;
      }),
    );
  });
