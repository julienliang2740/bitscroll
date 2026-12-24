import { expect, test } from '../reader.ts';

test('the panel is a fixed column on the right, there with or without a selection', async ({ reader, page }) => {
  await reader.openAgain();
  const empty = await reader.panel.boundingBox();
  expect(empty).toMatchObject({ x: 780, width: 400 });
  await reader.character(1, 1).tap();
  expect(await reader.panel.boundingBox()).toEqual(empty);
  await expect(page.getByRole('navigation', { name: 'Chapters' })).toBeVisible();
});

test('with nothing selected it shows how to use it', async ({ reader }) => {
  await reader.openAgain();
  await expect(reader.panel.getByRole('heading', { name: 'Bitscroll' })).toBeVisible();
  await expect(reader.panel.getByRole('paragraph')).toHaveText([
    'Tap any character to see what it means.',
    'Tap the same character again to widen: character, word, phrase, whole line.',
    'Tap a line number to start from the whole line and work down.',
  ]);
});

test('a first visit to the first page starts with its first character selected, until something is', async ({ reader, page }) => {
  await reader.open();
  await reader.expectActive('Character', '道');
  await expect(reader.tip).toBeVisible();
  await page.reload();
  await reader.expectActive('Character', '道');
  await reader.character(2, 1).tap();
  await page.reload();
  await expect(reader.lines.first()).toBeVisible();
  await reader.expectNothingSelected();
});

test('a first visit to another chapter starts with nothing selected', async ({ reader }) => {
  await reader.open('#lunyu-1');
  await reader.expectNothingSelected();
});

test('the text column is at most 720px wide', async ({ reader, page }) => {
  await page.setViewportSize({ width: 1600, height: 900 });
  await reader.open();
  expect((await page.locator('.lines').boundingBox())?.width).toBe(720);
});
