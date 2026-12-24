import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Reader } from '../reader.ts';

const STATES: Readonly<Record<string, (reader: Reader) => Promise<void>>> = {
  'the page plain': () => Promise.resolve(),
  'a character selected': async (reader) => {
    await reader.character(1, 3).tap();
    await reader.expectActive('Character', '道');
  },
  'a whole line selected': async (reader) => {
    await reader.lineNumber(1).tap();
    await reader.expectActive('Whole line', '道可道非常道');
  },
  'the library open': async (reader) => {
    await reader.slip.tap();
    await expect(reader.library).toBeVisible();
  },
  'problems listed in the library': async (reader) => {
    await reader.slip.tap();
    await reader.openFile('judou-kit/fixtures/invalid/many-errors.json');
    await expect(reader.library.locator('.file-problems')).toBeVisible();
  },
  'the format view open': async (reader) => {
    await reader.slip.tap();
    await reader.library.getByRole('button', { name: "Show this chapter's file format" }).tap();
    await expect(reader.formatView).toBeVisible();
  },
};

for (const colorScheme of ['light', 'dark'] as const) {
  for (const [state, reach] of Object.entries(STATES)) {
    test(`axe finds nothing with ${state}, ${colorScheme}`, async ({ reader, page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await reader.openAgain();
      await reader.toggle('Translation').tap();
      await reach(reader);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map(({ id, nodes }) => `${id}: ${nodes.map((node) => node.html).join(' | ')}`)).toEqual([]);
    });
  }
}

test('nothing scrolls sideways at 320px wide', async ({ reader, page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  const overflow = () =>
    page.evaluate(() =>
      ['html', 'body', '.app', '.page', '.panel', '.card'].filter((name) => {
        const element = document.querySelector(name);
        return element !== null && element.scrollWidth > element.clientWidth;
      }),
    );
  for (const address of ['#lunyu-1', '#yijing-1', '#daodejing-1']) {
    await reader.openAgain(address);
    expect(await overflow()).toEqual([]);
    await reader.lineNumber(1).tap();
    expect(await overflow()).toEqual([]);
    await reader.slip.tap();
    expect(await overflow()).toEqual([]);
    await reader.library.getByRole('button', { name: "Show this chapter's file format" }).tap();
    expect(await overflow()).toEqual([]);
    await page.keyboard.press('Escape');
  }
});
