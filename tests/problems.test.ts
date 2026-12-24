import { readdirSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { Book } from '../src/core/book.ts';
import { isObject } from '../src/core/json.ts';
import { fitsSchema, goodBook, readJson, readText } from './support.ts';

const FOLDERS = ['judou-kit/fixtures/invalid', 'tests/fixtures/stricter', 'tests/fixtures/judou-2'];
const PARSER_WORDING = '<parser message>';

function check(path: string) {
  const { book, problems } = Book.read(readText(path));
  return { errors: problems, stillLoads: book !== null };
}

describe.each(FOLDERS)('the books in %s', (folder) => {
  const expected = readJson(`${folder}/expected-errors.json`);
  if (!isObject(expected)) throw new Error('expected-errors.json is not an object.');

  test('each has an expected result', () => {
    const files = readdirSync(folder).filter((name) => name !== 'expected-errors.json');
    expect(files.toSorted()).toEqual(Object.keys(expected).toSorted());
  });

  test.each(Object.entries(expected).filter(([, result]) => !JSON.stringify(result).includes(PARSER_WORDING)))(
    '%s',
    (file, result) => {
      expect(check(`${folder}/${file}`)).toEqual(result);
    },
  );
});

test('a file that is not JSON gets one problem, ending in the parser’s own words', () => {
  const { errors, stillLoads } = check('judou-kit/fixtures/invalid/not-json.json');
  expect(stillLoads).toBe(false);
  expect(errors).toHaveLength(1);
  expect(errors[0]).toMatch(/^This file is not valid JSON: ./);
});

test.each(['null', '5', '"道"', '[]', '{}', '{"chapters":{}}'])('%s is not a book', (text) => {
  expect(Book.read(text)).toEqual({
    book: null,
    problems: ['This is not a Judou book: it needs a "chapters" list.'],
  });
});

describe('the checker and the schema agree', () => {
  test.each(['books/daodejing', 'books/lunyu', 'books/yijing', 'fixtures/edge/edge'])('%s is good in both', (name) => {
    const path = `judou-kit/${name}.json`;
    expect(fitsSchema(readJson(path))).toBe(true);
    expect(goodBook(path).chapters.length).toBeGreaterThan(0);
  });
});

describe('what is left after a problem', () => {
  const book = (path: string) => {
    const result = Book.read(readText(path)).book;
    if (result === null) throw new Error(`${path} should still open.`);
    return result;
  };

  test('a line loses only the pinyin that does not fit', () => {
    const line = book('judou-kit/fixtures/invalid/pinyin-count.json').chapters[0]?.lines[0];
    expect(line).toMatchObject({ pinyin: [], gloss: 'x' });
  });

  test('a line loses only the simplified text that does not fit', () => {
    const line = book('judou-kit/fixtures/invalid/simp-length.json').chapters[0]?.lines[0];
    expect(line).toMatchObject({ simplified: undefined, gloss: 'x' });
    expect(line?.pinyin).toHaveLength(6);
  });

  test('of two notes on the same place, the first stays', () => {
    const line = book('judou-kit/fixtures/invalid/duplicate-note.json').chapters[0]?.lines[0];
    expect(line?.spans.map((span) => span.gloss)).toEqual(['first']);
  });

  test('a line without text is left out, and the others keep the numbers they have in the file', () => {
    const lines = book('tests/fixtures/stricter/line-without-text.json').chapters[0]?.lines;
    expect(lines?.map((line) => line.number)).toEqual([1, 4]);
  });

  test('a chapter without a usable id takes its position, unless another chapter has that', () => {
    const ids = (name: string) => book(`tests/fixtures/stricter/${name}.json`).chapters.map((chapter) => chapter.id);
    expect(ids('chapter-id-missing')).toEqual(['2', '3']);
    expect(ids('chapter-id-repeated')).toEqual(['a', '3', '2']);
  });
});
