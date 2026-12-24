import { describe, expect, test } from 'vitest';
import { Book } from '../src/core/book.ts';
import { cells, charactersOf } from '../src/core/cells.ts';
import { present } from './support.ts';

function line(text: string, extra: Readonly<Record<string, string>> = {}) {
  const chapter = { id: '1', title: { zh: '一' }, lines: [{ text, ...extra }] };
  const { book } = Book.check({ format: 'judou/1', id: 'x', title: { zh: '道' }, chapters: [chapter] });
  return present(book?.chapters[0]?.lines[0]);
}

/** Each cell as the text that must stay on one row. */
function rows(text: string, show = { punctuation: true, simplified: false }) {
  return cells(line(text), show).map(({ before, character, after }) =>
    [...before.map((mark) => mark.text), character, ...after.map((mark) => mark.text)].join(''),
  );
}

describe('punctuation', () => {
  test('stays with the character before it', () => {
    expect(rows('道可道，非常道。')).toEqual(['道', '可', '道，', '非', '常', '道。']);
  });

  test('an opening quote stays with the character after it', () => {
    expect(rows('子曰：「巧言，鮮矣仁！」')).toEqual(['子', '曰：', '「巧', '言，', '鮮', '矣', '仁！」']);
  });

  test('at the start of a line stays with the first character', () => {
    expect(rows('……「道')).toEqual(['……「道']);
  });

  test('an opening quote at the end of a line stays with the last character', () => {
    expect(rows('道「')).toEqual(['道「']);
  });

  test('spaces are not shown', () => {
    expect(rows('道 可　道')).toEqual(['道', '可', '道']);
  });

  test('knows how many characters come before it', () => {
    const marks = cells(line('「道」可，'), { punctuation: true, simplified: false }).flatMap((cell) => [...cell.before, ...cell.after]);
    expect(marks).toEqual([
      { text: '「', side: 'opening', position: 0 },
      { text: '」', side: 'closing', position: 1 },
      { text: '，', side: 'plain', position: 2 },
    ]);
  });
});

test('simplified script is used where a line has it', () => {
  const both = line('無名，', { simp: '无名，' });
  expect(charactersOf(both, { start: 0, end: 2 }, true)).toBe('无名');
  expect(charactersOf(both, { start: 0, end: 2 }, false)).toBe('無名');
  expect(charactersOf(line('無名，'), { start: 0, end: 2 }, true)).toBe('無名');
});
