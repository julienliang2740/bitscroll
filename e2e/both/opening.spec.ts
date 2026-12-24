import { expect, test } from '@playwright/test';

test('the page carries the name', async ({ page }) => {
  await page.goto('./');
  await expect(page).toHaveTitle('Bitscroll classics reader');
});
