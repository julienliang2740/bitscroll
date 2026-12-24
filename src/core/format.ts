export type Kind = 'word' | 'phrase' | 'sentence';

/** What a book's format decides. Everything the formats share is not here. */
export interface Format {
  readonly name: 'judou/1' | 'judou/2';
  /** What a note may call itself, to override the level its length gives it. */
  readonly kinds: readonly Kind[];
  readonly kindProblem: string;
  /** May the words of a note or a glossary entry be written with their punctuation? It is skipped when they are looked up. */
  readonly punctuatedWords: boolean;
  /** Can a chapter have a glossary of its own? */
  readonly chapterGlossary: boolean;
  /** Can a book say which script it is in, what language explains it, and where it comes from? */
  readonly describesItself: boolean;
}

const JUDOU_1: Format = {
  name: 'judou/1',
  kinds: ['word', 'phrase'],
  kindProblem: '"kind" must be "word" or "phrase".',
  punctuatedWords: false,
  chapterGlossary: false,
  describesItself: false,
};

const JUDOU_2: Format = {
  name: 'judou/2',
  kinds: ['word', 'phrase', 'sentence'],
  kindProblem: '"kind" must be "word", "phrase" or "sentence".',
  punctuatedWords: true,
  chapterGlossary: true,
  describesItself: true,
};

const FORMATS = [JUDOU_1, JUDOU_2];

export const FORMAT_PROBLEM = `"format" must be ${FORMATS.map(({ name }) => `"${name}"`).join(' or ')}.`;

export function formatCalled(name: unknown): Format | undefined {
  return FORMATS.find((format) => format.name === name);
}

/** How to read a book that does not say, or names a format that does not exist. */
export const FALLBACK = JUDOU_1;
