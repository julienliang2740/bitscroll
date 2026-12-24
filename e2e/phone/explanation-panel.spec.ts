import { expect, test } from '../reader.ts';

test('nothing is selected on a first visit, and there is no panel', async ({ reader }) => {
  await reader.open();
  await expect(reader.panel).toBeHidden();
  await expect(reader.tip).toBeVisible();
});

test('the panel is a sheet under the text, a little under half the height', async ({ reader, page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await reader.open();
  await reader.character(1, 1).tap();
  const panel = await reader.panel.boundingBox();
  const text = await page.getByRole('main').boundingBox();
  const height = page.viewportSize()?.height ?? 0;
  expect(panel?.y).toBeCloseTo((text?.y ?? 0) + (text?.height ?? 0), 0);
  expect((panel?.y ?? 0) + (panel?.height ?? 0)).toBeCloseTo(height, 0);
  expect((panel?.height ?? 0) / ((panel?.height ?? 0) + (text?.height ?? 0))).toBeCloseTo(0.46, 2);
});

test('the page scrolls so that the selected line stays in view', async ({ reader }) => {
  await reader.openAgain();
  for (const line of [9, 5, 1]) {
    await reader.lineNumber(line).tap();
    await expect(reader.line(line)).toBeInViewport({ ratio: 1 });
  }
});

test('the pager hides while the sheet is open', async ({ reader, page }) => {
  await reader.open();
  const pager = page.getByRole('navigation', { name: 'Chapters' });
  await expect(pager).toBeVisible();
  await reader.character(1, 1).tap();
  await expect(pager).toBeHidden();
  await reader.panel.getByRole('button', { name: 'Close' }).tap();
  await expect(pager).toBeVisible();
});

test('the sheet rises when it opens, unless the reader prefers less motion', async ({ reader, page }) => {
  await reader.open();
  await reader.character(1, 1).tap();
  await expect(reader.panel).toHaveCSS('animation-name', 'rise');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(reader.panel).toHaveCSS('animation-name', 'none');
});
