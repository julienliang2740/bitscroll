import { describe, expect, test } from 'vitest';
import { isList, isObject } from '../src/core/json.ts';
import { publicEdition, withoutQuotations } from '../tools/public-edition.ts';
import { readJson } from './support.ts';

/** Every translation here is made up. */
const quotes = (words: string) => ['山上有一棵树', '河水慢慢地流'].includes(words);
const left = (note: string) => withoutQuotations(note, quotes);

describe('what is left of a note', () => {
  test.each([
    ['a sentence that quotes goes', '甲说是树。诵读本译作“山上有一棵树”。乙说是木。', '甲说是树。乙说是木。'],
    ['with what it says about the quotation', '甲说是树。诵读本译作“山上有一棵树”，古注无此说。', '甲说是树。'],
    ['of a longer sentence, only from the clause that names the book', '甲说是树，诵读本译作“山上有一棵树”。', '甲说是树。'],
    ['the last part after a semicolon leaves a full stop', '甲说是树；诵读本译作“山上有一棵树”。', '甲说是树。'],
    ['a remark in brackets goes alone', '甲说是树（诵读本译作“山上有一棵树”），乙说是木。', '甲说是树，乙说是木。'],
    ['a note that only quotes leaves nothing', '诵读本译作“河水慢慢地流”。', ''],
    ['naming the book without quoting it stays', '本书读 shù，诵读本从甲说。', '本书读 shù，诵读本从甲说。'],
    ['the same words without naming the book stay', '甲说“山上有一棵树”。', '甲说“山上有一棵树”。'],
  ])('%s', (_, before, after) => {
    expect(left(before)).toBe(after);
  });
});

test('the lines lose their translation and its warning, the chapters their summary, and nothing else changes', () => {
  const src = [{ ref: 'a', quote: '木也' }];
  const line = { id: '1', text: '木。', pinyin: 'mù', notes: [{ at: '木', gloss: '树', src }] };
  const chapter = { id: '1', title: { zh: '一' }, lines: [{ ...line, gloss: '山上有一棵树。', caution: { text: 'x' } }], summary: '河水慢慢地流。' };
  const book = {
    id: 'x',
    scope: '收正文及其译文、各卦提要。',
    credit: '正文及每段译文据某书。',
    gloss_credit: '某书',
    sources: { book: { use: '正文，以及每段【译文】' }, a: { title: '甲' } },
    glossary: { 木: '树' },
    chapters: [chapter],
  };
  expect(publicEdition(book)).toEqual({
    id: 'x',
    scope: '收正文。',
    credit: '正文据某书。',
    sources: { book: { use: '正文' }, a: { title: '甲' } },
    glossary: { 木: '树' },
    chapters: [{ id: '1', title: { zh: '一' }, lines: [line] }],
  });
});

test('the I Ching on the site is the public edition, not the original in private/', () => {
  const book = readJson('public/books/yijing.json');
  const chapters = isObject(book) && isList(book['chapters']) ? book['chapters'].filter(isObject) : [];
  const lines = chapters.flatMap(({ lines }) => (isList(lines) ? lines.filter(isObject) : []));
  expect(lines).toHaveLength(1082);
  expect(chapters.filter((chapter) => 'summary' in chapter)).toEqual([]);
  expect(lines.filter((line) => 'gloss' in line || 'caution' in line)).toEqual([]);
});
