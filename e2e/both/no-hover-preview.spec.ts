import { expect, test } from '../reader.ts';

test('there is no hover preview on a touch screen', async ({ reader, page }) => {
  await reader.openAgain();
  await reader.character(1, 3).tap();
  await reader.expectActive('Character', '道');
  await expect(page.locator('.hover-preview')).toHaveCount(0);
});
