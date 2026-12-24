import { expect, test } from 'vitest';
import { preview } from '../src/core/ladder.ts';
import { goodBook, present } from './support.ts';

const lines = present(goodBook('judou-kit/fixtures/edge/edge.json').chapters[0]).lines;
const at = (line: number, character: number) => preview(present(lines[line]), character);

test('the pinyin and the character’s own gloss', () => {
  expect(at(1, 0)).toBe('qián · strong, active');
});

test('without a note of its own, the next rung’s gloss', () => {
  expect(at(2, 0)).toBe('hē · a two-character note starting on an astral character');
});

test('but not the whole line’s', () => {
  expect(at(2, 2)).toBe('dào');
});

test('without pinyin, the gloss alone', () => {
  expect(at(4, 4)).toBe('linking particle');
});

test('with nothing to say, nothing', () => {
  expect(at(4, 0)).toBe('');
});
