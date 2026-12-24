import type { Page } from '@playwright/test';
import { expect, test } from '../reader.ts';

/** A finger that goes down at one place and up at another. */
async function drag(page: Page, from: readonly [number, number], to: readonly [number, number], milliseconds: number) {
  await page.getByRole('main').evaluate(
    (main, { from, to, milliseconds }) => {
      const send = (type: string, [clientX, clientY]: readonly [number, number], timeStamp: number) => {
        const touch = { clientX, clientY };
        const event = new Event(type, { bubbles: true });
        for (const [name, value] of Object.entries({ touches: [touch], changedTouches: [touch], timeStamp }))
          Object.defineProperty(event, name, { value });
        main.dispatchEvent(event);
      };
      send('touchstart', from, 1000);
      send('touchend', to, 1000 + milliseconds);
    },
    { from, to, milliseconds },
  );
}

test.beforeEach(({ reader }) => reader.openAgain());

test('the pager says where you are', async ({ reader, page }) => {
  await expect(page.getByText('1 of 2 in Tao Te Ching')).toBeVisible();
  await reader.next.tap();
  await expect(page.getByText('2 of 2 in Tao Te Ching')).toBeVisible();
  await reader.previous.tap();
  await expect(page.getByText('1 of 2 in Tao Te Ching')).toBeVisible();
});

test('Next goes on from a book’s last chapter to the next book, and the ends are disabled', async ({ reader }) => {
  await expect(reader.previous).toBeDisabled();
  await reader.next.tap();
  await reader.next.tap();
  await expect(reader.chapterTitle).toHaveText('學而第一');
  await reader.next.tap();
  await expect(reader.chapterTitle).toHaveText('乾');
  await expect(reader.next).toBeDisabled();
  await expect(reader.previous).toBeEnabled();
});

test('a quick swipe left goes to the next chapter and right to the previous', async ({ reader, page }) => {
  await drag(page, [300, 400], [150, 410], 200);
  await expect(reader.chapterTitle).toHaveText('第八章');
  await drag(page, [100, 400], [250, 390], 200);
  await expect(reader.chapterTitle).toHaveText('第一章');
});

test('a vertical scroll, a slow drag or a short one stays on the chapter', async ({ reader, page }) => {
  await drag(page, [300, 600], [290, 200], 200);
  await drag(page, [300, 600], [150, 500], 200);
  await drag(page, [300, 400], [150, 400], 900);
  await drag(page, [300, 400], [230, 400], 200);
  await expect(reader.chapterTitle).toHaveText('第一章');
  await expect(page).not.toHaveURL(/#/);
});

test('each chapter has its own address, and loading it opens that chapter', async ({ reader, page }) => {
  await reader.next.tap();
  await expect(page).toHaveURL(/#daodejing-8$/);
  await page.goto('about:blank');
  await reader.open('#lunyu-1');
  await expect(reader.chapterTitle).toHaveText('學而第一');
});

test('back and forward work, back to the bare address too', async ({ reader, page }) => {
  await reader.next.tap();
  await reader.next.tap();
  await expect(reader.chapterTitle).toHaveText('學而第一');
  await page.goBack();
  await expect(reader.chapterTitle).toHaveText('第八章');
  await page.goBack();
  await expect(reader.chapterTitle).toHaveText('第一章');
  await expect(page).not.toHaveURL(/#/);
  await page.goForward();
  await expect(reader.chapterTitle).toHaveText('第八章');
});

test('an address that leads nowhere opens the first chapter', async ({ reader, page }) => {
  await page.goto('about:blank');
  await reader.open('#nothing-9');
  await expect(reader.chapterTitle).toHaveText('第一章');
});

test('changing chapter clears the selection and scrolls to the top', async ({ reader, page }) => {
  const main = page.getByRole('main');
  await reader.lineNumber(9).tap();
  await expect.poll(() => main.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  await page.evaluate(() => {
    location.hash = 'lunyu-1';
  });
  await expect(reader.chapterTitle).toHaveText('學而第一');
  await expect(reader.lines.first()).toBeVisible();
  await reader.expectNothingSelected();
  expect(await main.evaluate((element) => element.scrollTop)).toBe(0);
});
