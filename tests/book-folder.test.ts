import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { BOOKS, readBookFolder } from '../tools/book-folder.ts';
import { readJson, readText } from './support.ts';

let folder = '';
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'books-'));
});
afterEach(() => {
  rmSync(folder, { recursive: true });
});

function put(name: string, id: string, text = '道可道') {
  const chapter = { id: '1', title: { zh: '一' }, lines: [{ text }] };
  writeFileSync(join(folder, name), JSON.stringify({ format: 'judou/1', id, title: { zh: '道' }, chapters: [chapter] }));
}

describe('public/books', () => {
  test('has no problems', () => {
    expect(readBookFolder(BOOKS).problems).toEqual([]);
  });
});

describe("the kit's books", () => {
  test('are listed with their titles and chapters', () => {
    const { listings } = readBookFolder('judou-kit/books');
    expect(listings.map(({ id }) => id)).toEqual(['daodejing', 'lunyu', 'yijing']);
    expect(listings.find(({ id }) => id === 'daodejing')).toEqual({
      id: 'daodejing',
      title: { zh: '道德經', simp: '道德经', pinyin: 'Dào Dé Jīng', en: 'Tao Te Ching' },
      about: { simplifiedOnly: false, translated: true },
      chapters: [
        { id: '1', title: { zh: '第一章', en: 'Chapter 1' } },
        { id: '8', title: { zh: '第八章', en: 'Chapter 8' } },
      ],
    });
  });
});

describe('a folder of books', () => {
  test('is listed in order of file name, with nothing else to update', () => {
    put('b.json', 'b');
    put('a.json', 'a');
    expect(readBookFolder(folder)).toMatchObject({ listings: [{ id: 'a' }, { id: 'b' }], problems: [] });
  });

  test('refuses a file whose name is not its id', () => {
    put('laozi.json', 'daodejing');
    expect(readBookFolder(folder).problems).toEqual([
      'laozi.json: the book\'s id is "daodejing", so the file must be named daodejing.json.',
    ]);
  });

  test('refuses two files with one id', () => {
    put('a.json', 'a');
    put('b.json', 'a');
    expect(readBookFolder(folder).problems).toEqual([
      'b.json: the book\'s id is "a", so the file must be named a.json.',
      'b.json: a.json already has the id "a".',
    ]);
  });

  test('reports what the reader would report, with the file name', () => {
    writeFileSync(join(folder, 'x.json'), readText('judou-kit/fixtures/invalid/pinyin-count.json'));
    expect(readBookFolder(folder).problems).toEqual([
      'x.json: Chapter 1, line 1: pinyin has 5 syllables for 6 characters.',
    ]);
  });

  test('refuses files that are not books', () => {
    put('a.json', 'a');
    writeFileSync(join(folder, 'notes.txt'), '');
    expect(readBookFolder(folder).problems).toEqual([
      'notes.txt: this is not a book. Only .json book files belong in this folder.',
    ]);
  });
});

describe('npm run check-books', () => {
  const run = (...folders: string[]) =>
    spawnSync(process.execPath, ['tools/check-books.ts', ...folders], { encoding: 'utf8' });

  test('passes on the books the app serves', () => {
    expect(run()).toMatchObject({ status: 0, stderr: '' });
  });

  test('fails and says why', () => {
    put('laozi.json', 'daodejing');
    const { status, stderr, stdout } = run(folder);
    expect(status).toBe(1);
    expect(stderr).toContain('laozi.json: the book\'s id is "daodejing"');
    expect(stdout).toContain('1 file checked, 1 problem.');
  });
});

test('there is a script for it', () => {
  expect(readJson('package.json')).toMatchObject({ scripts: { 'check-books': 'node tools/check-books.ts' } });
});
