import { expect, test } from '../reader.ts';

test('the chapter head has the Chinese title, the English title and the summary', async ({ reader, page }) => {
  await reader.open();
  await expect(reader.chapterTitle).toHaveText('第一章');
  await expect(page.locator('.chapter-english')).toHaveText('Chapter 1');
  await expect(page.locator('.chapter-summary')).toHaveText('The Way cannot be captured in words, and names divide what is at root one.');
});

test('a hexagram stands to the left of the title, bottom line first', async ({ reader, page }) => {
  await reader.open();
  await expect(page.getByRole('img', { name: 'Hexagram figure' })).toHaveCount(0);
  await reader.slip.tap();
  await reader.openFile('judou-kit/fixtures/edge/edge.json');
  await reader.next.tap();
  const figure = page.getByRole('img', { name: 'Hexagram figure' });
  await expect(figure).toBeVisible();
  const right = await figure.evaluate((element) => element.getBoundingClientRect().right);
  expect(right).toBeLessThan((await reader.chapterTitle.boundingBox())?.x ?? 0);
  const fromTheBottom = await figure.locator('.bar').evaluateAll((bars) =>
    bars
      .toSorted((a, b) => b.getBoundingClientRect().top - a.getBoundingClientRect().top)
      .map((bar) => (bar.classList.contains('is-broken') ? '0' : '1'))
      .join(''),
  );
  expect(fromTheBottom).toBe('101010');
});

test('the first-run tip goes away for good the first time anything is selected', async ({ reader, page }) => {
  await reader.open('#daodejing-1');
  await expect(reader.tip).toBeVisible();
  await reader.toggle('Translation').tap();
  await expect(reader.tip).toBeVisible();
  await reader.character(1, 1).tap();
  await expect(reader.tip).toHaveCount(0);
  await reader.panel.getByRole('button', { name: 'Close' }).tap();
  await page.reload();
  await expect(reader.lines.first()).toBeVisible();
  await expect(reader.tip).toHaveCount(0);
});

test('each line is its own row, numbered from 1', async ({ reader }) => {
  await reader.open();
  await expect(reader.lines.locator('.line-number')).toHaveText(['1', '2', '3', '4', '5', '6', '7', '8', '9']);
  const tops = await reader.lines.evaluateAll((lines) => lines.map((line) => line.getBoundingClientRect().top));
  expect(new Set(tops).size).toBe(9);
  expect(tops).toEqual(tops.toSorted((a, b) => a - b));
});

test('a label stands above its line', async ({ reader }) => {
  await reader.open('#lunyu-1');
  const label = reader.line(1).locator('.line-label');
  await expect(label).toHaveText('1.1');
  expect((await label.boundingBox())?.y).toBeLessThan((await reader.character(1, 1).boundingBox())?.y ?? 0);
});

test('each character is a button with its pinyin above it', async ({ reader }) => {
  await reader.open();
  const cell = reader.line(1).getByRole('button', { name: /kě.*可/ });
  await expect(cell).toBeVisible();
  const pinyin = await cell.locator('.pinyin').boundingBox();
  const glyph = await cell.locator('.glyph').boundingBox();
  expect((pinyin?.y ?? 0) + (pinyin?.height ?? 0)).toBeLessThanOrEqual((glyph?.y ?? 0) + 0.5);
});

for (const width of [320, 390, 480, 1180]) {
  test(`no row starts with punctuation or ends on an open quote, ${width}px wide`, async ({ reader, page }) => {
    await page.setViewportSize({ width, height: 820 });
    for (const address of ['#lunyu-1', '#yijing-1', '#daodejing-1', '#daodejing-8']) {
      await reader.open(address);
      const rows = await page.locator('.line-text').evaluateAll((texts) =>
        texts.flatMap((text) => {
          const byTop = new Map<number, Element[]>();
          for (const piece of text.querySelectorAll('.glyph, .mark')) {
            const bottom = Math.round(piece.getBoundingClientRect().bottom / 10);
            byTop.set(bottom, [...(byTop.get(bottom) ?? []), piece]);
          }
          return [...byTop.values()].map((row) => ({ first: row.at(0)?.className ?? '', last: row.at(-1)?.className ?? '' }));
        }),
      );
      expect(rows.length).toBeGreaterThan(0);
      for (const { first, last } of rows) {
        expect(first).not.toMatch(/is-plain|is-closing/);
        expect(last).not.toContain('is-opening');
      }
    }
  });
}

test('the footer note says the sample is a draft', async ({ reader, page }) => {
  await reader.open();
  await expect(page.getByText('Sample edition. Translations and notes were drafted by Claude for this demo.')).toBeAttached();
});
