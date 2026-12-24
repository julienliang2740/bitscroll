import { describe, expect, test } from 'vitest';
import type { Book } from '../src/core/book.ts';
import { ladder, parts, type Rung } from '../src/core/ladder.ts';
import type { Line, Span } from '../src/core/line.ts';
import { goodBook, readJson } from './support.ts';

const BOOKS = {
  daodejing: 'books/daodejing.json',
  lunyu: 'books/lunyu.json',
  yijing: 'books/yijing.json',
  edge: 'fixtures/edge/edge.json',
};

const textOf = (line: Line, { start, end }: Span | Rung) => line.characters.slice(start, end).join('');

function goldenLine(line: Line) {
  return {
    characters: line.characters.join(''),
    pinyin: line.pinyin,
    spans: line.spans
      .toSorted((a, b) => a.start - b.start || a.end - b.end)
      .map((span) => ({
        s: span.start,
        e: span.end,
        text: textOf(line, span),
        level: span.level,
        from: span.from,
        gloss: span.gloss,
        note: span.note,
      })),
    ladders: line.characters.map((_, index) =>
      ladder(line, index).map((rung) => ({
        level: rung.level,
        s: rung.start,
        e: rung.end,
        text: textOf(line, rung),
        bare: rung.bare ? true : undefined,
      })),
    ),
    parts: parts(line).map((span) => `${textOf(line, span)}@${span.start}`),
  };
}

function golden(source: string, book: Book) {
  return { source, chapters: book.chapters.map(({ id, lines }) => ({ id, lines: lines.map(goldenLine) })) };
}

describe('every line resolves as the prototype resolved it', () => {
  test.each(Object.entries(BOOKS))('%s', (name, source) => {
    expect(golden(source, goodBook(`judou-kit/${source}`))).toEqual(
      readJson(`judou-kit/fixtures/golden/${name}.golden.json`),
    );
  });
});
