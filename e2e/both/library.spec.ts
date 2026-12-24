import { readFileSync } from 'node:fs';
import { expect, test } from '../reader.ts';

test.beforeEach(async ({ reader }) => {
  await reader.openAgain('#daodejing-8');
  await reader.slip.tap();
});

test('lists every book with its chapters', async ({ reader }) => {
  const books = reader.library.locator('.library-book');
  await expect(books.locator('.library-title')).toHaveText([
    '道德經Dào Dé Jīng · Tao Te Ching',
    '論語Lún Yǔ · Analects of Confucius',
    '易經Yì Jīng · I Ching',
  ]);
  await expect(books.nth(0).getByRole('button')).toHaveText(['第一章Chapter 1', '第八章Chapter 8']);
});

test('marks the chapter you are on', async ({ reader }) => {
  await expect(reader.library.locator('[aria-current="true"]')).toHaveText('第八章Chapter 8');
});

test('tapping a chapter goes there and closes the card', async ({ reader, page }) => {
  await reader.library.getByRole('button', { name: 'Hexagram 1: Qián, the Creative' }).tap();
  await expect(reader.library).toBeHidden();
  await expect(reader.chapterTitle).toHaveText('乾');
  await expect(page).toHaveURL(/#yijing-1$/);
});

test('Close closes it', async ({ reader }) => {
  await reader.library.getByRole('button', { name: 'Close' }).tap();
  await expect(reader.library).toBeHidden();
});

test('tapping the backdrop closes it, and tapping the card does not', async ({ reader, page }) => {
  await reader.library.getByText('Sample edition with three short excerpts.').tap();
  await expect(reader.library).toBeVisible();
  await page.touchscreen.tap(10, 10);
  await expect(reader.library).toBeHidden();
});

test('says that the sample needs checking', async ({ reader }) => {
  await expect(reader.library).toContainText('check them against a scholarly edition');
});

test('the format view shows the current chapter as a book file', async ({ reader }) => {
  await reader.library.getByRole('button', { name: "Show this chapter's file format" }).tap();
  await expect(reader.library).toBeHidden();
  const file: unknown = JSON.parse(await reader.formatView.locator('pre').innerText());
  expect(file).toMatchObject({ format: 'judou/1', id: 'daodejing', chapters: [{ id: '8' }] });
  await reader.formatView.getByRole('button', { name: 'Close' }).tap();
  await expect(reader.formatView).toBeHidden();
});

test('Copy says when it has copied, then goes back to Copy', async ({ reader, page }) => {
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: (text: string) => Promise.resolve(void (document.body.dataset['copied'] = text)) },
    });
  });
  await reader.library.getByRole('button', { name: "Show this chapter's file format" }).tap();
  await reader.formatView.getByRole('button', { name: 'Copy' }).tap();
  await expect(reader.formatView.getByRole('button', { name: 'Copied' })).toBeVisible();
  expect(await page.locator('body').getAttribute('data-copied')).toBe(await reader.formatView.locator('pre').textContent());
  await expect(reader.formatView.getByRole('button', { name: 'Copy', exact: true })).toBeVisible();
});

test('Copy asks the reader to select the text when copying is refused', async ({ reader, page }) => {
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined });
  });
  await reader.library.getByRole('button', { name: "Show this chapter's file format" }).tap();
  await reader.formatView.getByRole('button', { name: 'Copy' }).tap();
  await expect(reader.formatView.getByRole('button', { name: 'Select the text to copy' })).toBeVisible();
});

test('a good book file is added and opened at its first chapter', async ({ reader, page }) => {
  await reader.openFile('judou-kit/fixtures/edge/edge.json');
  await expect(reader.library).toBeHidden();
  await expect(reader.chapterTitle).toHaveText('甲');
  await expect(page).toHaveURL(/#edge-a$/);
  await reader.slip.tap();
  await expect(reader.library.locator('.library-book')).toHaveCount(4);
});

test('a book with the same id is replaced', async ({ reader, page }) => {
  const book = readFileSync('judou-kit/books/daodejing.json', 'utf8').replace('Tao Te Ching', 'My Laozi');
  await reader.library
    .getByLabel('Open a book file (.json)')
    .setInputFiles({ name: 'mine.json', mimeType: 'application/json', buffer: Buffer.from(book) });
  await expect(page.getByText('1 of 2 in My Laozi')).toBeVisible();
  await reader.slip.tap();
  await expect(reader.library.locator('.library-book')).toHaveCount(3);
});

test('a file with problems opens, and the first eight are listed on the card, which stays', async ({ reader }) => {
  await reader.openFile('judou-kit/fixtures/invalid/many-errors.json');
  const problems = reader.library.locator('.file-problems li');
  await expect(problems).toHaveCount(8);
  await expect(problems.first()).toHaveText('Chapter 1, line 1: pinyin has 2 syllables for 3 characters.');
  await expect(reader.library.locator('[aria-current="true"]')).toHaveText('一One');
  await reader.library.getByRole('button', { name: 'Close' }).tap();
  await expect(reader.chapterTitle).toHaveText('一');
  await reader.slip.tap();
  await expect(problems).toHaveCount(0);
});

test('a file that cannot be shown says why and changes nothing', async ({ reader }) => {
  await reader.openFile('judou-kit/fixtures/invalid/not-json.json');
  await expect(reader.library.locator('.file-problems li')).toHaveText(/^This file is not valid JSON: ./);
  await reader.openFile('judou-kit/fixtures/invalid/no-chapters.json');
  await expect(reader.library.locator('.file-problems li')).toHaveText('This is not a Judou book: it needs a "chapters" list.');
  await reader.library.getByRole('button', { name: 'Close' }).tap();
  await expect(reader.chapterTitle).toHaveText('第八章');
});

test('a file is never sent anywhere, and is gone after a reload', async ({ reader, page }) => {
  const requests: string[] = [];
  page.on('request', (request) => requests.push(request.url()));
  await reader.openFile('judou-kit/fixtures/edge/edge.json');
  await expect(reader.chapterTitle).toHaveText('甲');
  await reader.next.tap();
  expect(requests).toEqual([]);
  await page.reload();
  await expect(reader.chapterTitle).toHaveText('第一章');
});

test('text from a file is shown as text, whatever is in it', async ({ reader, page }) => {
  const markup = '<img src=x onerror="document.title=1">';
  const line = { text: '道可道', pinyin: '<b>a</b> b c', gloss: markup, note: markup, label: markup, notes: [{ at: '道', gloss: markup, note: markup }] };
  const book = { format: 'judou/1', id: 'x', title: { zh: markup, en: markup }, chapters: [{ id: '1', title: { zh: markup }, summary: markup, lines: [line] }] };
  await reader.library
    .getByLabel('Open a book file (.json)')
    .setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(book)) });
  await expect(reader.chapterTitle).toHaveText(markup);
  await reader.toggle('Translation').tap();
  await reader.character(1, 1).tap();
  await reader.slip.tap();
  await expect(page.locator('#app img, #app b:not([lang])')).toHaveCount(0);
  await expect(page).toHaveTitle('Bitscroll classics reader');
});
