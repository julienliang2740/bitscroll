import * as fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { Book } from '../src/core/book.ts';
import { cells } from '../src/core/cells.ts';
import { ladder } from '../src/core/ladder.ts';
import type { Line } from '../src/core/line.ts';
import { damagedBook, rawBook } from './generated-books.ts';
import { fitsSchema, present } from './support.ts';

const linesOf = (raw: unknown): readonly Line[] => present(Book.check(raw).book).chapters.flatMap((chapter) => chapter.lines);

async function forEveryLadder(check: (line: Line, character: number, rungs: ReturnType<typeof ladder>) => void) {
  await fc.assert(
    fc.property(rawBook, (raw) => {
      for (const line of linesOf(raw)) {
        for (const character of line.characters.keys()) check(line, character, ladder(line, character));
      }
    }),
  );
}

describe('for any valid book', () => {
  test('the checker finds nothing wrong, and neither does the schema', async () => {
    await fc.assert(
      fc.property(rawBook, (raw) => {
        expect(Book.check(raw).problems).toEqual([]);
        expect(fitsSchema(raw)).toBe(true);
      }),
    );
  });

  test('it reads the same as a judou/2 book', async () => {
    await fc.assert(
      fc.property(rawBook, (raw) => {
        const second = Book.check({ ...raw, format: 'judou/2' });
        expect(second.problems).toEqual([]);
        expect(second.book?.chapters).toEqual(Book.check(raw).book?.chapters);
      }),
    );
  });

  test('every rung contains the tapped character', async () => {
    await forEveryLadder((_line, character, rungs) => {
      expect(rungs.every(({ start, end }) => start <= character && character < end)).toBe(true);
    });
  });

  test('rungs never get shorter', async () => {
    await forEveryLadder((_line, _character, rungs) => {
      const widths = rungs.map(({ start, end }) => end - start);
      expect(widths).toEqual(widths.toSorted((a, b) => a - b));
    });
  });

  test('the last rung is the whole line, and only the last', async () => {
    await forEveryLadder((line, _character, rungs) => {
      expect(rungs.at(-1)).toMatchObject({ level: 'line', start: 0, end: line.characters.length });
      expect(rungs.filter(({ level }) => level === 'line')).toHaveLength(1);
    });
  });

  test('with punctuation off, a line shows exactly its characters', async () => {
    await fc.assert(
      fc.property(rawBook, fc.boolean(), (raw, simplified) => {
        for (const line of linesOf(raw)) {
          const row = cells(line, { punctuation: false, simplified });
          expect(row.map((cell) => cell.character)).toEqual(line.characters);
          expect(row.flatMap((cell) => [...cell.before, ...cell.after])).toEqual([]);
        }
      }),
    );
  });

  test('with punctuation on, a line shows its text without the spaces', async () => {
    await fc.assert(
      fc.property(rawBook, (raw) => {
        for (const line of linesOf(raw)) {
          const shown = cells(line, { punctuation: true, simplified: false }).flatMap(({ before, character, after }) => [
            ...before.map((mark) => mark.text),
            character,
            ...after.map((mark) => mark.text),
          ]);
          expect(shown.join('')).toBe(line.text.join('').replaceAll(/\s/g, ''));
        }
      }),
    );
  });
});

describe('whatever JSON it is given', () => {
  test('the checker answers, and a book it cannot open has a problem', async () => {
    await fc.assert(
      fc.property(fc.jsonValue(), (raw) => {
        const { book, problems } = Book.check(raw);
        expect(book !== null || problems.length > 0).toBe(true);
      }),
    );
  });

  test('the same goes for text that may not be JSON', async () => {
    await fc.assert(
      fc.property(fc.string(), (text) => {
        expect(Book.read(text).problems.length).toBeGreaterThan(0);
      }),
    );
  });

  test('a damaged book is checked and resolved, and what the schema refuses is reported', async () => {
    await fc.assert(
      fc.property(damagedBook, (raw) => {
        const { book, problems } = Book.check(raw);
        if (!fitsSchema(raw)) expect(problems).not.toEqual([]);
        for (const [index, chapter] of (book?.chapters ?? []).entries()) {
          expect(JSON.parse(present(book).chapterFile(index))).toHaveProperty('chapters');
          for (const line of chapter.lines) {
            for (const character of line.characters.keys()) expect(ladder(line, character).length).toBeGreaterThan(0);
          }
        }
        const ids = book?.chapters.map((chapter) => chapter.id) ?? [];
        expect(new Set(ids).size).toBe(ids.length);
      }),
      { numRuns: 2000 },
    );
  });
});
