import { Fields } from './fields.ts';
import type { Report } from './report.ts';
import { codePoints, isHanOnly } from './text.ts';

/** What a note or a glossary entry says about some characters. */
export interface Meaning {
  readonly gloss: string | undefined;
  readonly note: string | undefined;
  readonly kind: 'word' | 'phrase' | undefined;
}

export type Glossary = readonly { readonly key: readonly string[]; readonly meaning: Meaning }[];

/** Reads the meaning called `name`, such as `note "道"`, reporting to the place around it. */
export function readMeaning(value: unknown, name: string, around: Report): Meaning | undefined {
  const fields = Fields.of(value, name, around);
  if (fields === undefined) return undefined;
  const gloss = fields.requiredText('gloss', () => around.add(`${name} has no "gloss".`));
  const note = fields.text('note');
  const kind = fields.raw('kind');
  if (kind === undefined || kind === 'word' || kind === 'phrase') return { gloss, note, kind };
  fields.report.add('"kind" must be "word" or "phrase".');
  return { gloss, note, kind: undefined };
}

export function readGlossary(glossary: Fields | undefined, book: Report): Glossary {
  return (glossary?.entries() ?? []).flatMap(([key, value]) => {
    const name = `Glossary "${key}"`;
    if (!isHanOnly(key)) {
      book.add(`${name} must be Chinese characters only.`);
      return [];
    }
    const meaning = readMeaning(typeof value === 'string' ? { gloss: value } : value, name, book);
    return meaning === undefined ? [] : [{ key: codePoints(key), meaning }];
  });
}
