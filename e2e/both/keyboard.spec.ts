import { expect, test } from '../reader.ts';

test.beforeEach(({ reader }) => reader.openAgain());

test('← and → move along the line, at Character level, and stop at its ends', async ({ reader, page }) => {
  await reader.character(1, 1).tap();
  await reader.character(1, 1).tap();
  await page.keyboard.press('ArrowRight');
  await reader.expectActive('Character', '可');
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowLeft');
  await reader.expectActive('Character', '道');
  await expect(reader.character(1, 1)).toHaveClass(/is-anchor/);
});

test('↑ and ↓ widen and narrow one rung, and stop at the ends', async ({ reader, page }) => {
  await reader.character(1, 3).tap();
  await page.keyboard.press('ArrowDown');
  await reader.expectActive('Character', '道');
  await page.keyboard.press('ArrowUp');
  await reader.expectActive('Word', '可道');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('ArrowUp');
  await reader.expectActive('Whole line', '道可道非常道');
  await page.keyboard.press('ArrowDown');
  await reader.expectActive('Phrase', '道可道');
});

test('Esc clears the selection', async ({ reader, page }) => {
  await reader.character(1, 3).tap();
  await page.keyboard.press('Escape');
  await reader.expectNothingSelected();
});

test('with nothing selected, ← and → turn the page', async ({ reader, page }) => {
  await page.keyboard.press('ArrowRight');
  await expect(reader.chapterTitle).toHaveText('第八章');
  await page.keyboard.press('ArrowLeft');
  await expect(reader.chapterTitle).toHaveText('第一章');
});

test('Esc closes an open card first, and arrows do nothing while it is open', async ({ reader, page }) => {
  await reader.character(1, 3).tap();
  await reader.slip.tap();
  await expect(reader.library).toBeVisible();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowUp');
  await page.keyboard.press('Escape');
  await expect(reader.library).toBeHidden();
  await reader.expectActive('Character', '道');
  await expect(reader.character(1, 3)).toHaveClass(/is-anchor/);
  await page.keyboard.press('Escape');
  await reader.expectNothingSelected();
});

test('focus shows for the keyboard and not for a tap', async ({ reader, page }) => {
  await reader.toggle('Pinyin').tap();
  await expect(reader.toggle('Pinyin')).toHaveCSS('outline-style', 'none');
  await page.keyboard.press('Tab');
  await expect(reader.toggle('Punctuation')).toBeFocused();
  await expect(reader.toggle('Punctuation')).toHaveCSS('outline', /2px solid|solid 2px/);
});

test('a card keeps the focus inside, and gives it back when it closes', async ({ reader, page }) => {
  await reader.slip.focus();
  await page.keyboard.press('Enter');
  await expect(reader.library).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(reader.library.getByRole('button', { name: 'Close' })).toBeFocused();
  await expect(reader.library.getByRole('button', { name: 'Close' })).toHaveCSS('outline-style', 'solid');
  await page.keyboard.press('Escape');
  await expect(reader.slip).toBeFocused();
});

test('a card opened by touch shows no focus outline', async ({ reader }) => {
  await reader.slip.tap();
  await expect(reader.library).toBeVisible();
  await expect(reader.library.locator('.card')).toHaveCSS('outline-style', 'none');
  await expect(reader.library.getByRole('button', { name: 'Close' })).toHaveCSS('outline-style', 'none');
});
