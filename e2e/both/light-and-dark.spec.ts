import { expect, test } from '../reader.ts';

const PAPER = { light: 'rgb(239, 241, 236)', dark: 'rgb(20, 22, 26)' };
const INK = { light: 'rgb(26, 29, 35)', dark: 'rgb(232, 230, 223)' };

for (const scheme of ['light', 'dark'] as const) {
  const other = scheme === 'light' ? 'dark' : 'light';

  test(`follows a ${scheme} device`, async ({ reader, page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await reader.open();
    await expect(page.locator('body')).toHaveCSS('background-color', PAPER[scheme]);
    await expect(page.locator('body')).toHaveCSS('color', INK[scheme]);
  });

  test(`data-theme can ask for ${other} on a ${scheme} device`, async ({ reader, page }) => {
    await page.emulateMedia({ colorScheme: scheme });
    await reader.open();
    await page.locator('html').evaluate((html, theme) => html.setAttribute('data-theme', theme), other);
    await expect(page.locator('body')).toHaveCSS('background-color', PAPER[other]);
  });
}
