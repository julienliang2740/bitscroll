import { describe, expect, test } from 'vitest';
import { Book } from '../src/core/book.ts';
import { isObject } from '../src/core/json.ts';
import { ladder } from '../src/core/ladder.ts';
import { goodBook, present, readJson } from './support.ts';

const PATH = 'tests/fixtures/judou-2/good.json';
const book = goodBook(PATH);
const line = present(book.chapters[0]?.lines[0]);

/** What tapping a character steps through, as level and gloss. */
const steps = (character: number) => ladder(line, character).map(({ level, gloss }) => [level, gloss]);

describe('a judou/2 book', () => {
  test('a note runs across punctuation written in it, and can be a sentence', () => {
    expect(steps(3)).toEqual([
      ['char', undefined],
      ['word', '可以说'],
      ['sentence', '一整句的意思。'],
      ['line', '整行的译文。'],
    ]);
  });

  test('a glossary entry written with punctuation is found too', () => {
    expect(steps(0)).toContainEqual(['word', '全书的天地']);
  });

  test('a chapter’s glossary counts before the book’s, and only in that chapter', () => {
    expect(steps(2)[0]).toEqual(['char', '本章的道']);
    expect(steps(6)[0]).toEqual(['char', '全书的常']);
  });

  test('says what it is', () => {
    expect(book.about).toEqual({ simplifiedOnly: true, translated: true, glossLanguage: 'zh-Hans', credit: '测试用书，出处写在这里。' });
    expect(book.chapters[0]?.title).toMatchObject({ short: '一', pinyin: 'dì yī guà' });
  });

  test('a chapter’s file keeps everything the book says, even what the reader does not use, and opens again', () => {
    const raw = readJson(PATH);
    if (!isObject(raw)) throw new Error('The fixture is not an object.');
    const file = Book.read(book.chapterFile(0));
    expect(JSON.parse(book.chapterFile(0))).toEqual({ ...raw, chapters: Array.isArray(raw['chapters']) ? raw['chapters'].slice(0, 1) : [] });
    expect(file.problems).toEqual([]);
    expect(file.book?.chapters).toEqual(book.chapters.slice(0, 1));
  });
});

test('the same fields in a judou/1 book are ignored, as its spec says of unknown fields', () => {
  const raw = readJson(PATH);
  const first = Book.check({ ...(isObject(raw) ? raw : {}), format: 'judou/1', glossary: {} }).book;
  expect(first?.about).toEqual({ simplifiedOnly: false, translated: true, glossLanguage: undefined, credit: undefined });
  expect(first?.chapters[0]?.lines[0]?.spans.map(({ gloss }) => gloss)).toEqual(['可以说']);
});
