import { expect, test } from '../reader.ts';

test('pinyin and punctuation start on, translation and simplified off', async ({ reader }) => {
  await reader.open();
  await expect(reader.toggle('Pinyin')).toHaveAttribute('aria-pressed', 'true');
  await expect(reader.toggle('Punctuation')).toHaveAttribute('aria-pressed', 'true');
  await expect(reader.toggle('Translation')).toHaveAttribute('aria-pressed', 'false');
  await expect(reader.toggle('Simplified')).toHaveAttribute('aria-pressed', 'false');
});

test('Pinyin shows a syllable above each character; off, the row collapses and characters sit closer', async ({ reader }) => {
  await reader.openAgain();
  const character = reader.character(1, 1);
  await expect(reader.line(1).locator('.pinyin')).toHaveText(['dào', 'kě', 'dào', 'fēi', 'cháng', 'dào']);
  const before = await character.boundingBox();
  await reader.toggle('Pinyin').tap();
  await expect(reader.line(1).locator('.pinyin')).toHaveCount(0);
  const after = await character.boundingBox();
  expect(after?.height).toBeLessThan(before?.height ?? 0);
  expect(after?.width).toBeLessThan(before?.width ?? 0);
});

test('Punctuation is in cinnabar; off, the text runs unbroken', async ({ reader }) => {
  await reader.open();
  await expect(reader.line(1).locator('.mark').first()).toHaveCSS('color', 'rgb(192, 54, 31)');
  expect(await reader.text(1)).toBe('道可道，非常道。');
  await reader.toggle('Punctuation').tap();
  await expect(reader.line(1).locator('.mark')).toHaveCount(0);
  expect(await reader.text(1)).toBe('道可道非常道');
});

test('Translation shows each line’s translation under it', async ({ reader }) => {
  await reader.open();
  const translation = reader.line(1).getByText('A way that can be told is not the constant Way.');
  await expect(translation).toHaveCount(0);
  await reader.toggle('Translation').tap();
  await expect(translation).toBeVisible();
  await expect(reader.lines.locator('.translation')).toHaveCount(await reader.lines.count());
});

test('Simplified shows the simplified text and titles in the simplified font', async ({ reader }) => {
  await reader.open();
  await reader.toggle('Simplified').tap();
  expect(await reader.text(3)).toBe('无名，天地之始；');
  await expect(reader.slip).toContainText('道德经');
  await expect(reader.character(3, 1).locator('.glyph')).toHaveCSS('font-family', /^"Noto Serif SC"/);
  await expect(reader.chapterTitle).toHaveCSS('font-family', /^"Noto Serif SC"/);
});

test('Simplified leaves lines without simplified text as they are', async ({ reader }) => {
  await reader.open();
  await reader.toggle('Simplified').tap();
  await reader.slip.tap();
  await reader.openFile('judou-kit/fixtures/edge/edge.json');
  await expect(reader.chapterTitle).toHaveText('甲');
  expect(await reader.text(4)).toBe('学而时习之，不亦说乎？');
  expect(await reader.text(5)).toBe('學而時習之');
});

test('a toggle keeps the selection and the place', async ({ reader }) => {
  await reader.openAgain();
  await reader.character(7, 1).tap();
  await reader.character(7, 1).tap();
  await reader.expectActive('Phrase', '此兩者');
  for (const name of ['Pinyin', 'Punctuation', 'Translation'] as const) {
    await reader.toggle(name).tap();
    await reader.expectActive('Phrase', '此兩者');
    await expect(reader.character(7, 1)).toBeInViewport({ ratio: 1 });
  }
  await reader.toggle('Simplified').tap();
  await reader.expectActive('Phrase', '此两者');
  await expect(reader.character(7, 1)).toBeInViewport({ ratio: 1 });
});

test('settings survive a reload', async ({ reader, page }) => {
  await reader.open();
  for (const name of ['Pinyin', 'Punctuation', 'Translation', 'Simplified'] as const) await reader.toggle(name).tap();
  await page.reload();
  await expect(reader.toggle('Pinyin')).toHaveAttribute('aria-pressed', 'false');
  await expect(reader.toggle('Punctuation')).toHaveAttribute('aria-pressed', 'false');
  await expect(reader.toggle('Translation')).toHaveAttribute('aria-pressed', 'true');
  await expect(reader.toggle('Simplified')).toHaveAttribute('aria-pressed', 'true');
  await expect(reader.line(3).locator('.glyph')).toHaveText(Array.from('无名天地之始'));
  expect(await page.evaluate(() => Object.keys(localStorage))).toEqual(['bitscroll:prefs:v1']);
});
