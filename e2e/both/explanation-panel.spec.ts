import { expect, test } from '../reader.ts';

test.beforeEach(({ reader }) => reader.openAgain());

test('the header names the book, the chapter and the line, and Close clears the selection', async ({ reader }) => {
  await reader.character(3, 1).tap();
  await expect(reader.panel.locator('.panel-reference')).toHaveText('道德經 · 第一章 · line 3');
  await reader.panel.getByRole('button', { name: 'Close' }).tap();
  await reader.expectNothingSelected();
});

test('the ladder shows every rung, narrowest first, with level, characters, pinyin and gloss', async ({ reader }) => {
  await reader.character(1, 3).tap();
  await expect(reader.rungs.locator('.rung-level')).toHaveText(['Character', 'Word', 'Phrase', 'Whole line']);
  await expect(reader.rungs.locator('.rung-characters')).toHaveText(['道', '可道', '道可道', '道可道非常道']);
  await expect(reader.rungs.locator('.rung-pinyin')).toHaveText(['dào', 'kě dào', 'dào kě dào', 'dào kě dào fēi cháng dào']);
  await expect(reader.rungs.locator('.rung-gloss')).toHaveText([
    'to speak of, to tell',
    'can be spoken of',
    'a way that can be told',
    'A way that can be told is not the constant Way.',
  ]);
});

test('only the active rung shows its longer note', async ({ reader }) => {
  await reader.character(1, 3).tap();
  const note = reader.panel.getByText('The same character used as a verb.');
  await expect(note).toBeVisible();
  await expect(reader.panel.locator('.rung-note')).toHaveCount(1);
  await reader.character(1, 3).tap();
  await expect(note).toHaveCount(0);
});

test('tapping a rung makes it the active one', async ({ reader }) => {
  await reader.character(1, 3).tap();
  await reader.rungs.nth(2).tap();
  await reader.expectActive('Phrase', '道可道');
  await expect(reader.activeRung).toBeInViewport({ ratio: 0.9 });
});

test('the hint is there when there is more than one rung', async ({ reader }) => {
  const hint = reader.panel.getByText('Tap the same character again to step wider.');
  await reader.character(1, 3).tap();
  await expect(hint).toBeAttached();
  await reader.panel.getByRole('button', { name: 'Close' }).tap();
  await reader.slip.tap();
  await reader.openFile('judou-kit/fixtures/edge/edge.json');
  await reader.character(1, 1).tap();
  await expect(reader.rungs).toHaveCount(1);
  await expect(hint).toHaveCount(0);
});

test('the whole-line view lists the parts of the line in order', async ({ reader }) => {
  await reader.lineNumber(1).tap();
  await expect(reader.rungs).toHaveCount(1);
  await expect(reader.panel.getByRole('heading', { name: 'Parts of this line' })).toBeAttached();
  await expect(reader.panel.locator('.part b')).toHaveText(['道可道', '可道', '非常道', '常道']);
});

test('tapping a part selects it, from its first character', async ({ reader }) => {
  await reader.lineNumber(1).tap();
  await reader.panel.locator('.part').nth(3).tap();
  await reader.expectActive('Word', '常道');
  await expect(reader.character(1, 5)).toHaveClass(/is-anchor/);
});

test('a line with no words or phrases points to its characters', async ({ reader }) => {
  await reader.slip.tap();
  await reader.openFile('judou-kit/fixtures/edge/edge.json');
  await reader.lineNumber(1).tap();
  await expect(reader.panel.getByText('Tap a character in the line for its own note.')).toBeAttached();
});
