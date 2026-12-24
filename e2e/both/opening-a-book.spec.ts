import { expect, test } from '../reader.ts';

test('a book is fetched when it is opened, once, from beside the page', async ({ reader, page }) => {
  const books: string[] = [];
  page.on('request', (request) => {
    if (request.url().includes('/books/')) books.push(new URL(request.url()).pathname);
  });
  await reader.openAgain();
  expect(books).toEqual(['/some/folder/books/daodejing.json']);
  await reader.next.tap();
  await reader.next.tap();
  await expect(reader.lines).toHaveCount(10);
  await page.goBack();
  await expect(reader.chapterTitle).toHaveText('第八章');
  await expect(reader.lines).toHaveCount(8);
  expect(books).toEqual(['/some/folder/books/daodejing.json', '/some/folder/books/lunyu.json']);
});

test('while a book is on its way its chapter title is already there', async ({ reader, page }) => {
  const { promise, resolve: release } = Promise.withResolvers<undefined>();
  await page.route('**/books/lunyu.json', async (route) => {
    await promise;
    await route.continue();
  });
  await page.goto('./#lunyu-1');
  await expect(reader.chapterTitle).toHaveText('學而第一');
  await expect(page.getByRole('main')).toHaveAttribute('aria-busy', 'true');
  release(undefined);
  await expect(reader.lines).toHaveCount(10);
  await expect(page.getByRole('main')).toHaveAttribute('aria-busy', 'false');
});

test('a book that cannot be loaded says so, and can be tried again', async ({ reader, page }) => {
  await page.route('**/books/lunyu.json', (route) => route.abort());
  await page.goto('./#lunyu-1');
  await expect(page.getByRole('alert')).toContainText('This book could not be loaded.');
  await page.unroute('**/books/lunyu.json');
  await page.getByRole('button', { name: 'Try again' }).tap();
  await expect(reader.lines).toHaveCount(10);
  await expect(page.getByRole('alert')).toHaveCount(0);
});
