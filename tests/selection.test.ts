import { describe, expect, test } from 'vitest';
import {
  chooseLine,
  choosePart,
  chooseRung,
  moveAlong,
  resolve,
  tapCharacter,
  tapLineNumber,
  widen,
  type Selection,
} from '../src/core/selection.ts';
import { goodBook, present } from './support.ts';

const chapter = present(goodBook('judou-kit/books/daodejing.json').chapters[0]);
const edge = present(goodBook('judou-kit/fixtures/edge/edge.json').chapters[0]);

/** 道可道，非常道。 The third character has four rungs: 道, 可道, 道可道, the line. */
const at = (rung: number, character = 2, line = 0): Selection => ({ kind: 'character', line, character, rung });

function shown(selection: Selection | undefined, of = chapter) {
  const selected = resolve(of, selection);
  if (selected === undefined) return undefined;
  const { line, active } = selected;
  return `${active.level} ${line.characters.slice(active.start, active.end).join('')}`;
}

describe('tapping a character', () => {
  test('selects it at Character', () => {
    expect(shown(tapCharacter(chapter, undefined, 0, 2))).toBe('char 道');
  });

  test('again and again widens one rung at a time, then returns to Character', () => {
    let selection: Selection | undefined;
    const seen = Array.from({ length: 5 }, () => {
      selection = tapCharacter(chapter, selection, 0, 2);
      return shown(selection);
    });
    expect(seen).toEqual(['char 道', 'word 可道', 'phrase 道可道', 'line 道可道非常道', 'char 道']);
  });

  test('elsewhere moves there and starts again at Character', () => {
    expect(tapCharacter(chapter, at(2), 0, 1)).toEqual(at(0, 1));
    expect(tapCharacter(chapter, at(2), 1, 2)).toEqual(at(0, 2, 1));
  });

  test('after a line number starts at Character', () => {
    expect(tapCharacter(chapter, chooseLine(0), 0, 2)).toEqual(at(0));
  });

  test('in a line of one character stays on the whole line', () => {
    const once = tapCharacter(edge, undefined, 0, 0);
    expect(shown(once, edge)).toBe('line 道');
    expect(tapCharacter(edge, once, 0, 0)).toEqual(once);
  });

  test('without a note of its own gives a Character rung that says so', () => {
    expect(resolve(edge, tapCharacter(edge, undefined, 2, 0))?.active).toMatchObject({ level: 'char', bare: true });
  });
});

describe('tapping a line number', () => {
  test('selects the whole line', () => {
    const selection = tapLineNumber(undefined, 0);
    expect(shown(selection)).toBe('line 道可道非常道');
    expect(resolve(chapter, selection)).toMatchObject({ anchor: undefined, rungs: [{ level: 'line' }] });
  });

  test('again clears the selection', () => {
    expect(tapLineNumber(chooseLine(0), 0)).toBeUndefined();
  });

  test('of another line selects that line', () => {
    expect(tapLineNumber(chooseLine(0), 3)).toEqual(chooseLine(3));
  });

  test('of the line a character is selected in selects the whole line', () => {
    expect(tapLineNumber(at(3), 0)).toEqual(chooseLine(0));
  });
});

describe('← and →', () => {
  test('move along the line, at Character level', () => {
    expect(moveAlong(chapter, at(2), 1)).toEqual(at(0, 3));
    expect(moveAlong(chapter, at(2), -1)).toEqual(at(0, 1));
  });

  test('stop at the ends of the line', () => {
    expect(moveAlong(chapter, at(0, 0), -1)).toEqual(at(0, 0));
    expect(moveAlong(chapter, at(0, 5), 1)).toEqual(at(0, 5));
  });

  test('do nothing to a whole line', () => {
    expect(moveAlong(chapter, chooseLine(0), 1)).toEqual(chooseLine(0));
  });
});

describe('↑ and ↓', () => {
  test('widen and narrow one rung', () => {
    expect(widen(chapter, at(1), 1)).toEqual(at(2));
    expect(widen(chapter, at(1), -1)).toEqual(at(0));
  });

  test('stop at the ends of the ladder', () => {
    expect(widen(chapter, at(3), 1)).toEqual(at(3));
    expect(widen(chapter, at(0), -1)).toEqual(at(0));
  });

  test('do nothing to a whole line', () => {
    expect(widen(chapter, chooseLine(0), 1)).toEqual(chooseLine(0));
  });
});

describe('in the panel', () => {
  test('tapping a rung makes it the active one', () => {
    expect(shown(chooseRung(at(0), 2))).toBe('phrase 道可道');
  });

  test('tapping the only rung of the whole-line view changes nothing', () => {
    expect(chooseRung(chooseLine(0), 0)).toEqual(chooseLine(0));
  });

  test('every part can be tapped, and is selected from its first character', () => {
    for (const [index] of chapter.lines.entries()) {
      const { parts, line } = present(resolve(chapter, chooseLine(index)));
      for (const part of parts) {
        const selected = present(resolve(chapter, choosePart(chapter, chooseLine(index), part)));
        expect(selected.anchor).toBe(part.start);
        expect(selected.line).toBe(line);
        expect(selected.active).toMatchObject({ start: part.start, end: part.end });
      }
    }
  });
});

test('nothing selected, or a line that is not there, resolves to nothing', () => {
  expect(resolve(chapter, undefined)).toBeUndefined();
  expect(resolve(chapter, chooseLine(99))).toBeUndefined();
  expect(resolve(chapter, at(0, 99))).toBeUndefined();
});
