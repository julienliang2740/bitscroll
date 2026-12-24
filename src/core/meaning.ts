import { Fields } from './fields.ts';
import type { Format, Kind } from './format.ts';
import type { Report } from './report.ts';
import { codePoints, isHan, isHanOnly } from './text.ts';

/** What a note or a glossary entry says about some characters. */
export interface Meaning {
  readonly gloss: string | undefined;
  readonly note: string | undefined;
  readonly kind: Kind | undefined;
}

export type Glossary = readonly { readonly key: readonly string[]; readonly meaning: Meaning }[];

/** Reads the meaning called `name`, such as `note "道"`, reporting to the place around it. */
export function readMeaning(value: unknown, name: string, format: Format, around: Report): Meaning | undefined {
  const fields = Fields.of(value, name, around);
  if (fields === undefined) return undefined;
  const gloss = fields.requiredText('gloss', () => around.add(`${name} has no "gloss".`));
  const note = fields.text('note');
  const written = fields.raw('kind');
  const kind = format.kinds.find((each) => each === written);
  if (kind === undefined && written !== undefined) fields.report.add(format.kindProblem);
  return { gloss, note, kind };
}

/** The characters to look for, given the words as the book writes them. */
export function wantedCharacters(words: string, format: Format): readonly string[] {
  const all = codePoints(words);
  return format.punctuatedWords ? all.filter(isHan) : all;
}

export function readGlossary(glossary: Fields | undefined, format: Format, around: Report): Glossary {
  return (glossary?.entries() ?? []).flatMap(([key, value]) => {
    const name = `Glossary "${key}"`;
    const wanted = wantedCharacters(key, format);
    if (format.punctuatedWords ? wanted.length === 0 : !isHanOnly(key)) {
      around.add(format.punctuatedWords ? `${name} has no Chinese characters in it.` : `${name} must be Chinese characters only.`);
      return [];
    }
    const meaning = readMeaning(typeof value === 'string' ? { gloss: value } : value, name, format, around);
    return meaning === undefined ? [] : [{ key: wanted, meaning }];
  });
}

/** A chapter's glossary on top of its book's. Where both explain the same characters, the chapter's entry counts. */
export function joinGlossaries(chapter: Glossary, book: Glossary): Glossary {
  if (chapter.length === 0) return book;
  const own = new Set(chapter.map(({ key }) => key.join('')));
  return [...chapter, ...book.filter(({ key }) => !own.has(key.join('')))];
}
