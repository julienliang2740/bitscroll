import { fileURLToPath } from 'node:url';
import { test as base, expect, type Locator, type Page } from '@playwright/test';

export { expect };

/** The reader's screen, in the words of the feature map. Lines and characters count from 1. */
export class Reader {
  readonly page: Page;
  readonly slip: Locator;
  readonly tip: Locator;
  readonly lines: Locator;
  readonly panel: Locator;
  readonly rungs: Locator;
  readonly activeRung: Locator;
  readonly lit: Locator;
  readonly library: Locator;
  readonly formatView: Locator;
  readonly next: Locator;
  readonly previous: Locator;
  readonly chapterTitle: Locator;

  constructor(page: Page) {
    this.page = page;
    this.slip = page.getByRole('button', { name: 'Choose a book and chapter' });
    this.tip = page.getByText('Tap a character for its meaning.');
    this.lines = page.locator('.line');
    this.panel = page.getByRole('complementary', { name: 'Explanation' });
    this.rungs = this.panel.locator('.rung-card');
    this.activeRung = this.panel.locator('.rung-card[aria-pressed="true"]');
    this.lit = page.locator('.character.is-lit .glyph');
    this.library = page.getByRole('dialog', { name: 'Library' });
    this.formatView = page.getByRole('dialog', { name: 'This chapter as data' });
    this.next = page.getByRole('button', { name: 'Next ›' });
    this.previous = page.getByRole('button', { name: '‹ Previous' });
    this.chapterTitle = page.getByRole('heading', { level: 1 });
  }

  /** Opens an address and waits for the text. */
  async open(address = ''): Promise<void> {
    await this.page.goto(`./${address}`);
    await expect(this.lines.first()).toBeVisible();
  }

  /** Opens an address as someone who has used the reader before. */
  async openAgain(address = ''): Promise<void> {
    await this.page.addInitScript(() => {
      if (localStorage.length === 0) localStorage.setItem('bitscroll:prefs:v1', '{"tipSeen":true}');
    });
    await this.open(address);
  }

  line(number: number): Locator {
    return this.lines.nth(number - 1);
  }

  character(line: number, character: number): Locator {
    return this.line(line).locator('.character').nth(character - 1);
  }

  lineNumber(line: number): Locator {
    return this.page.getByRole('button', { name: `Explain all of line ${line}`, exact: true });
  }

  toggle(name: 'Pinyin' | 'Punctuation' | 'Translation' | 'Simplified'): Locator {
    return this.page.getByRole('button', { name, exact: true });
  }

  /** The text of a line as it stands on the page, without its pinyin. */
  text(line: number): Promise<string> {
    return this.line(line)
      .locator('.glyph, .mark')
      .allTextContents()
      .then((all) => all.join(''));
  }

  async expectActive(level: string, characters: string): Promise<void> {
    await expect(this.activeRung.locator('.rung-level')).toHaveText(level);
    await expect(this.activeRung.locator('.rung-characters')).toHaveText(characters);
    await expect(this.lit).toHaveText(Array.from(characters));
  }

  async expectNothingSelected(): Promise<void> {
    await expect(this.rungs).toHaveCount(0);
    await expect(this.lit).toHaveCount(0);
  }

  async openFile(path: string): Promise<void> {
    await this.library.getByLabel('Open a book file (.json)').setInputFiles(fileURLToPath(new URL(`../${path}`, import.meta.url)));
  }
}

/** Fonts come from another site. The tests leave them out, so that they need no network and always look the same. */
export const test = base.extend<{ reader: Reader }>({
  reader: async ({ page }, use) => {
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) => route.abort());
    await use(new Reader(page));
  },
});
