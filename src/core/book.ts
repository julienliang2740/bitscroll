import { Fields } from './fields.ts';
import { isList, isObject } from './json.ts';
import { readLine, type Line } from './line.ts';
import { readGlossary, type Glossary } from './meaning.ts';
import { Report } from './report.ts';

export interface Title {
  readonly zh: string;
  readonly simp: string | undefined;
  readonly pinyin: string | undefined;
  readonly en: string | undefined;
}

export interface Chapter {
  /** Unique within the book. */
  readonly id: string;
  readonly title: Title;
  readonly summary: string | undefined;
  /** Six digits, bottom line first: 1 solid, 0 broken. */
  readonly hexagram: string | undefined;
  readonly lines: readonly Line[];
}

export interface Checked {
  /** Null when there is nothing to show. */
  readonly book: Book | null;
  /** Everything wrong with the file, in plain words. A book can have problems and still open. */
  readonly problems: readonly string[];
}

const FORMAT = 'judou/1';
const ID = /^[A-Za-z0-9]+$/;

/** A checked book. Checking a file is the only way to get one. */
export class Book {
  readonly id: string;
  readonly title: Title;
  readonly chapters: readonly Chapter[];
  readonly #source: Fields;
  readonly #chapterSources: readonly unknown[];

  private constructor(id: string, title: Title, chapters: readonly SourcedChapter[], source: Fields) {
    this.id = id;
    this.title = title;
    this.chapters = chapters.map(({ chapter }) => chapter);
    this.#chapterSources = chapters.map(({ source }) => source);
    this.#source = source;
  }

  /** Checks the text of a book file. */
  static read(text: string): Checked {
    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      return { book: null, problems: [`This file is not valid JSON: ${reason}`] };
    }
    return Book.check(raw);
  }

  static check(raw: unknown): Checked {
    if (!isObject(raw) || !isList(raw['chapters'])) {
      return { book: null, problems: ['This is not a Judou book: it needs a "chapters" list.'] };
    }
    const report = Report.empty();
    const fields = new Fields(raw, report.inside('Book '));

    if (fields.raw('format') !== FORMAT) fields.report.add(`"format" must be "${FORMAT}".`);
    const id = readBookId(fields);
    const title = readTitle(fields, id);
    fields.text('attribution');
    const glossary = readGlossary(fields.object('glossary'), report);
    const chapters = readChapters(raw['chapters'], glossary, report);
    if (raw['chapters'].length === 0) fields.report.add('"chapters" needs at least one chapter.');

    const book = chapters.length === 0 ? null : new Book(id, title, chapters, fields);
    return { book, problems: report.problems };
  }

  /** A book file holding one chapter of this book, as it was written. */
  chapterFile(chapter: number): string {
    const [format, id, title, attribution, glossary] = ['format', 'id', 'title', 'attribution', 'glossary'].map(
      (field) => this.#source.raw(field),
    );
    const chapters = this.#chapterSources.slice(chapter, chapter + 1);
    return JSON.stringify({ format, id, title, attribution, glossary, chapters }, null, 2);
  }
}

interface SourcedChapter {
  readonly chapter: Chapter;
  readonly source: unknown;
}

function readBookId(fields: Fields): string {
  const wrong = () => fields.report.add('"id" must be letters and digits only.');
  const id = fields.requiredText('id', wrong) ?? '';
  if (id !== '' && !ID.test(id)) wrong();
  return id;
}

function readTitle(fields: Fields, fallback: string): Title {
  const missing = () => fields.report.add('"title" needs a "zh".');
  const title = fields.object('title');
  if (fields.raw('title') === undefined) missing();
  return {
    zh: title?.requiredText('zh', missing) ?? fallback,
    simp: title?.raw('simp') === undefined ? undefined : title.requiredText('simp', () => title.report.add('"simp" is empty.')),
    pinyin: title?.text('pinyin'),
    en: title?.text('en'),
  };
}

function readChapters(values: readonly unknown[], glossary: Glossary, report: Report): readonly SourcedChapter[] {
  const written = values.map(writtenId);
  const taken = new Set<string>();
  return values.flatMap((source, index) => {
    const name = `Chapter ${index + 1}`;
    const fields = Fields.of(source, name, report);
    if (fields === undefined) return [];
    const id = readChapterId(fields, index, written, taken);
    taken.add(id);
    return [{ chapter: readChapter(fields, id, glossary, report), source }];
  });
}

function writtenId(chapter: unknown): string | undefined {
  const id = isObject(chapter) ? chapter['id'] : undefined;
  if (typeof id === 'number') return String(id);
  return typeof id === 'string' && id !== '' ? id : undefined;
}

/** The chapter's own id or, when that will not do, the first free number from its position on. */
function readChapterId(fields: Fields, index: number, written: readonly (string | undefined)[], taken: ReadonlySet<string>): string {
  const text = fields.requiredText('id', () => fields.report.add('"id" is missing.'));
  if (text !== undefined && !ID.test(text)) fields.report.add('"id" must be letters and digits only.');
  const id = written[index];
  if (id !== undefined && !taken.has(id)) return id;
  if (id !== undefined) fields.report.add(`"id" is "${id}", and an earlier chapter has that id.`);
  let position = index + 1;
  while (taken.has(String(position)) || written.includes(String(position))) position += 1;
  return String(position);
}

function readChapter(fields: Fields, id: string, glossary: Glossary, report: Report): Chapter {
  const title = readTitle(fields, id);
  const summary = fields.text('summary');
  const hexagram = readHexagram(fields);
  const values = fields.list('lines');
  if (values?.length === 0 || fields.raw('lines') === undefined) fields.report.add('"lines" needs at least one line.');
  const lines = (values ?? []).flatMap((value, index) => {
    const number = index + 1;
    const line = Fields.of(value, `Chapter ${id}, line ${number}`, report);
    return (line === undefined ? undefined : readLine(line, number, glossary)) ?? [];
  });
  return { id, title, summary, hexagram, lines };
}

function readHexagram(fields: Fields): string | undefined {
  const hexagram = fields.raw('hexagram');
  if (hexagram === undefined || (typeof hexagram === 'string' && /^[01]{6}$/.test(hexagram))) return hexagram;
  fields.report.add('"hexagram" must be six digits, each 0 or 1.');
  return undefined;
}

/** A title in the script being shown. A title with no simplified form stays as it is. */
export function chineseTitle(title: Title, simplified: boolean): string {
  return (simplified ? title.simp : undefined) ?? title.zh;
}
