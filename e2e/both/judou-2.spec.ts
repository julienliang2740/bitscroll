import { AxeBuilder } from '@axe-core/playwright';
import { expect, test } from '../reader.ts';

test.beforeEach(async ({ reader }) => {
  await reader.openAgain();
  await reader.slip.tap();
  await reader.openFile('tests/fixtures/judou-2/good.json');
  await expect(reader.chapterTitle).toHaveText('第一卦');
});

test('a sentence is a step between the phrase and the whole line', async ({ reader }) => {
  await reader.character(1, 4).tap();
  await reader.character(1, 4).tap();
  await reader.expectActive('Word', '可道');
  await reader.character(1, 4).tap();
  await reader.expectActive('Sentence', '道可道非常道');
  await reader.character(1, 4).tap();
  await reader.expectActive('Whole line', '天地道可道非常道');
});

test('a sentence among the parts of a line opens its own step', async ({ reader }) => {
  await reader.lineNumber(1).tap();
  await reader.panel.getByRole('button', { name: '一整句的意思。' }).tap();
  await reader.expectActive('Sentence', '道可道非常道');
});

test('Simplified is offered only where there is something to switch', async ({ reader }) => {
  await expect(reader.toggle('Simplified')).toHaveCount(0);
  await expect(reader.toggle('Pinyin')).toBeVisible();
  await reader.previous.tap();
  await expect(reader.toggle('Simplified')).toBeVisible();
});

test('a chapter without an English title shows its pinyin, and its short name on the slip', async ({ reader, page }) => {
  await expect(page.getByText('dì yī guà')).toBeVisible();
  await expect(reader.slip).toContainText('Second Format · 一');
});

test('the book’s own credit takes the place of the sample notice', async ({ reader, page }) => {
  await expect(page.locator('.footer-note')).toHaveText('测试用书，出处写在这里。');
  await reader.previous.tap();
  await expect(page.locator('.footer-note')).toContainText('Sample edition.');
});

test('its Chinese explanations are marked as Chinese', async ({ reader }) => {
  await reader.toggle('Translation').tap();
  await reader.lineNumber(1).tap();
  await expect(reader.line(1).locator('.translation')).toHaveAttribute('lang', 'zh-Hans');
  await expect(reader.activeRung.locator('.rung-gloss')).toHaveAttribute('lang', 'zh-Hans');
  await expect(reader.activeRung.locator('.rung-note')).toHaveAttribute('lang', 'zh-Hans');
});

test('axe finds nothing, and nothing scrolls sideways at 320px', async ({ reader, page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await reader.lineNumber(1).tap();
  const { violations } = await new AxeBuilder({ page }).analyze();
  expect(violations.map(({ id }) => id)).toEqual([]);
  for (const area of [page.getByRole('main'), reader.panel]) {
    expect(await area.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
  }
});

test('a book without translations offers no Translation button, and a line’s note stands alone', async ({ reader }) => {
  await expect(reader.toggle('Translation')).toBeVisible();
  await reader.slip.tap();
  await reader.openFile('tests/fixtures/judou-2/no-translation.json');
  await expect(reader.chapterTitle).toHaveText('一');
  await expect(reader.toggle('Translation')).toHaveCount(0);
  await reader.lineNumber(1).tap();
  await expect(reader.activeRung).toContainText('整行的说明。');
  await expect(reader.activeRung).not.toContainText('No note yet.');
  await reader.lineNumber(2).tap();
  await expect(reader.activeRung).toContainText('No note yet.');
});
