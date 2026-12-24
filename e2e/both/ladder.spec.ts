import { expect, test } from '../reader.ts';

test.beforeEach(({ reader }) => reader.openAgain());

test('tapping a character selects it at Character and opens the panel', async ({ reader }) => {
  await reader.character(1, 3).tap();
  await expect(reader.panel).toBeVisible();
  await reader.expectActive('Character', '道');
  await expect(reader.rungs).toHaveCount(4);
});

test('tapping it again widens to the word, the phrase and the whole line, then returns', async ({ reader }) => {
  const character = reader.character(1, 3);
  await character.tap();
  await character.tap();
  await reader.expectActive('Word', '可道');
  await character.tap();
  await reader.expectActive('Phrase', '道可道');
  await character.tap();
  await reader.expectActive('Whole line', '道可道非常道');
  await character.tap();
  await reader.expectActive('Character', '道');
});

test('tapping a different character moves there and starts again at Character', async ({ reader }) => {
  await reader.character(1, 3).tap();
  await reader.character(1, 3).tap();
  await reader.character(1, 2).tap();
  await reader.expectActive('Character', '可');
  await reader.character(2, 1).tap();
  await reader.expectActive('Character', '名');
});

test('tapping a line number selects the whole line; tapping it again clears', async ({ reader }) => {
  await reader.lineNumber(2).tap();
  await reader.expectActive('Whole line', '名可名非常名');
  await reader.lineNumber(2).tap();
  await reader.expectNothingSelected();
});

test('a character with no note of its own says so and points to the wider levels', async ({ reader }) => {
  await reader.slip.tap();
  await reader.openFile('judou-kit/fixtures/edge/edge.json');
  await reader.character(3, 1).tap();
  await reader.expectActive('Character', '𠀀');
  await expect(reader.activeRung).toContainText('No note for this character alone. See the wider levels below.');
});

test('the highlight follows the active rung and the tapped character keeps an underline', async ({ reader }) => {
  const tapped = reader.character(1, 3).locator('.glyph');
  await reader.character(1, 3).tap();
  await expect(tapped).toHaveCSS('box-shadow', /inset/);
  await reader.character(1, 3).tap();
  await reader.expectActive('Word', '可道');
  await expect(tapped).toHaveCSS('box-shadow', /inset/);
  await expect(reader.character(1, 2).locator('.glyph')).toHaveCSS('box-shadow', 'none');
  await expect(reader.character(1, 2)).toHaveCSS('border-radius', '7px 0px 0px 7px');
  await expect(reader.character(1, 3)).toHaveCSS('border-radius', '0px 7px 7px 0px');
});

test('punctuation inside the highlight is lit, and punctuation at its edge is not', async ({ reader }) => {
  await reader.lineNumber(1).tap();
  const [comma, stop] = [reader.line(1).locator('.mark').nth(0), reader.line(1).locator('.mark').nth(1)];
  await expect(comma).toHaveClass(/is-lit/);
  await expect(stop).not.toHaveClass(/is-lit/);
});

test('the number of the selected line stands out', async ({ reader }) => {
  await reader.character(2, 1).tap();
  await expect(reader.lineNumber(2)).toHaveCSS('font-weight', '700');
  await expect(reader.lineNumber(1)).toHaveCSS('font-weight', '400');
});
