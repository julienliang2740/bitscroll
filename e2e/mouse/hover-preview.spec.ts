import { expect, test } from '../reader.ts';

test.beforeEach(({ reader }) => reader.openAgain());

test('resting on a character shows its pinyin and gloss just above it', async ({ reader, page }) => {
  const preview = page.locator('.hover-preview');
  await expect(preview).toHaveCount(0);
  await reader.character(1, 3).hover();
  await expect(preview).toHaveText('dào · to speak of, to tell');
  const label = await preview.boundingBox();
  const character = await reader.character(1, 3).boundingBox();
  expect((label?.y ?? 0) + (label?.height ?? 0)).toBeCloseTo((character?.y ?? 0) - 4, 0);
});

test('leaving the character, or scrolling, puts it away', async ({ reader, page }) => {
  const preview = page.locator('.hover-preview');
  await reader.character(1, 3).hover();
  await expect(preview).toBeVisible();
  await reader.chapterTitle.hover();
  await expect(preview).toHaveCount(0);
  await reader.character(1, 3).hover();
  await expect(preview).toBeVisible();
  await page.mouse.wheel(0, 300);
  await expect(preview).toHaveCount(0);
});

test('a character with no note of its own shows the next rung’s gloss, but not the whole line’s', async ({ reader, page }) => {
  await reader.slip.click();
  await reader.openFile('judou-kit/fixtures/edge/edge.json');
  await reader.character(3, 1).hover();
  await expect(page.locator('.hover-preview')).toHaveText('hē · a two-character note starting on an astral character');
  await reader.character(3, 3).hover();
  await expect(page.locator('.hover-preview')).toHaveText('dào');
});
