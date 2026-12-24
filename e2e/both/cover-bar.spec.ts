import { expect, test } from '../reader.ts';

test('the page carries the name', async ({ reader, page }) => {
  await reader.open();
  await expect(page).toHaveTitle('Bitscroll classics reader');
});

test('the title slip shows the book, then the English title and chapter', async ({ reader }) => {
  await reader.open('#daodejing-8');
  await expect(reader.slip).toContainText('道德經');
  await expect(reader.slip).toContainText('Tao Te Ching · Chapter 8');
});

test('the title slip opens the library', async ({ reader }) => {
  await reader.open();
  await reader.slip.tap();
  await expect(reader.library).toBeVisible();
});

test('the brand is on the right and is not a button', async ({ reader, page }) => {
  await reader.open();
  const brand = page.getByRole('banner').getByText('Bitscroll');
  await expect(brand).toBeVisible();
  await expect(page.getByRole('button', { name: 'Bitscroll' })).toHaveCount(0);
  const box = await brand.boundingBox();
  expect((box?.x ?? 0) + (box?.width ?? 0)).toBeCloseTo((page.viewportSize()?.width ?? 0) - 16, 0);
});
