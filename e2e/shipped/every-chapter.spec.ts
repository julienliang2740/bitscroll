import { BOOKS, readBookFolder } from '../../tools/book-folder.ts';
import { expect, test } from '../reader.ts';

const { listings } = readBookFolder(BOOKS);

test('the library lists every book in public/books, and nothing else', async ({ reader }) => {
  await reader.openAgain();
  await reader.slip.tap();
  await expect(reader.library.locator('.library-title b')).toHaveText(listings.map(({ title }) => title.zh));
});

for (const { id, chapters } of listings) {
  for (const chapter of chapters) {
    test(`${id}-${chapter.id} opens at its address, without errors or sideways scrolling`, async ({ reader, page }) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      await reader.open(`#${id}-${chapter.id}`);
      await expect(reader.chapterTitle).toHaveText(chapter.title.zh);
      await reader.lineNumber(1).tap();
      await expect(reader.activeRung).toBeVisible();
      for (const area of [page.getByRole('main'), reader.panel]) {
        expect(await area.evaluate((element) => element.scrollWidth - element.clientWidth)).toBe(0);
      }
      expect(errors).toEqual([]);
    });
  }
}
