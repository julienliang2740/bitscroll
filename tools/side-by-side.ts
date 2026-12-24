import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium, type Browser, type Page } from '@playwright/test';
import { startServer } from './serve-dist.ts';

/**
 * Takes the prototype and the build through the same steps and puts the screens next to each other:
 * proof/<size>-<theme>-<state>.png, with proof/index.html to look through them all. The third panel
 * marks in red every pixel that differs.
 */

const ROOT = join(import.meta.dirname, '..');
const OUT = join(ROOT, 'proof');

const SIZES = {
  phone: { width: 390, height: 844 },
  ipad: { width: 1180, height: 820 },
};
const THEMES = ['light', 'dark'] as const;

/** Where to find the same thing in each of the two. Lines and characters count from 0. */
interface Side {
  readonly url: string;
  character(line: number, character: number): string;
  lineNumber(line: number): string;
  toggle(name: string): string;
  readonly closePanel: string;
  readonly titleSlip: string;
}

const prototype: Side = {
  url: pathToFileURL(join(ROOT, 'judou-kit/reference/mvp.html')).href,
  character: (line, character) => `.ln[data-l="${line}"] .c[data-i="${character}"]`,
  lineNumber: (line) => `.ln[data-l="${line}"] .gut`,
  toggle: (name) => `.tg:text-is("${name}")`,
  closePanel: '#p-close',
  titleSlip: '#open-lib',
};

const build = (url: string): Side => ({
  url,
  character: (line, character) => `.line >> nth=${line} >> .character >> nth=${character}`,
  lineNumber: (line) => `.line >> nth=${line} >> .line-number`,
  toggle: (name) => `.toggle:text-is("${name}")`,
  closePanel: '.panel .close',
  titleSlip: '.title-slip',
});

type Step = (page: Page, side: Side) => Promise<void>;

const tap = (find: (side: Side) => string, times = 1): Step => async (page, side) => {
  for (let time = 0; time < times; time += 1) await page.locator(find(side)).tap();
};

/** Each state starts from a first visit to the address. */
const STATES: Readonly<Record<string, { readonly address?: string; readonly steps: readonly Step[] }>> = {
  'fresh-chapter': { steps: [] },
  'character-selected': { steps: [tap((side) => side.character(0, 2))] },
  'phrase-rung-active': { steps: [tap((side) => side.character(0, 2), 3)] },
  'whole-line-selected': { steps: [tap((side) => side.lineNumber(6))] },
  'library-open': { steps: [tap((side) => side.titleSlip)] },
  'pinyin-and-punctuation-off': {
    address: '#daodejing-1',
    steps: [tap((side) => side.toggle('Pinyin')), tap((side) => side.toggle('Punctuation'))],
  },
  'panel-with-nothing-selected': { address: '#daodejing-8', steps: [] },
  'translation-and-simplified-on': {
    address: '#yijing-1',
    steps: [tap((side) => side.toggle('Translation')), tap((side) => side.toggle('Simplified')), tap((side) => side.character(3, 5), 2)],
  },
  'quotes-and-labels': { address: '#lunyu-1', steps: [tap((side) => side.lineNumber(3))] },
  'format-view': {
    steps: [tap((side) => side.titleSlip), tap(() => 'button:text-is("Show this chapter\'s file format")')],
  },
};

async function shoot(browser: Browser, side: Side, size: keyof typeof SIZES, theme: (typeof THEMES)[number], state: string) {
  const context = await browser.newContext({
    viewport: SIZES[size],
    hasTouch: true,
    isMobile: true,
    colorScheme: theme,
    reducedMotion: 'reduce',
  });
  const page = await context.newPage();
  const { address = '', steps } = STATES[state] ?? { steps: [] };
  await page.goto(side.url + address, { waitUntil: 'networkidle' });
  await page.locator(side.character(0, 0)).waitFor();
  for (const step of steps) await step(page, side);
  await page.waitForLoadState('networkidle');
  await page.evaluate(() => document.fonts.ready);
  const image = await page.screenshot();
  await context.close();
  return image.toString('base64');
}

/** Draws the two screens and their difference in one row. Gives back the share of pixels that differ. */
async function compose(page: Page, caption: string, [left, right]: readonly [string, string]): Promise<number> {
  await page.setContent(`<body style="margin:0;font:16px sans-serif;background:#888"><canvas></canvas></body>`);
  return page.evaluate(
    async ({ caption, sources }) => {
      const [before, after] = await Promise.all(
        sources.map(async (source) => {
          const image = new Image();
          image.src = `data:image/png;base64,${source}`;
          await image.decode();
          return image;
        }),
      );
      const canvas = document.querySelector('canvas');
      const pen = canvas?.getContext('2d', { willReadFrequently: true });
      if (!before || !after || !canvas || !pen) throw new Error('There is nothing to compare.');
      const { width, height } = before;
      const top = 30;
      canvas.width = width * 3 + 20;
      canvas.height = height + top;
      pen.fillStyle = '#fff';
      pen.fillRect(0, 0, canvas.width, canvas.height);
      pen.drawImage(before, 0, top);
      pen.drawImage(after, width + 10, top);
      const a = pen.getImageData(0, top, width, height);
      const b = pen.getImageData(width + 10, top, width, height);
      const marked = pen.createImageData(width, height);
      let different = 0;
      for (let i = 0; i < a.data.length; i += 4) {
        const distance = [0, 1, 2].reduce((sum, c) => sum + Math.abs((a.data[i + c] ?? 0) - (b.data[i + c] ?? 0)), 0);
        const differs = distance > 24;
        if (differs) different += 1;
        const shade = differs ? [220, 0, 0] : [0, 1, 2].map((c) => 200 + (b.data[i + c] ?? 0) / 5);
        marked.data.set([...shade, 255], i);
      }
      pen.putImageData(marked, width * 2 + 20, top);
      const share = different / (width * height);
      pen.fillStyle = '#000';
      pen.font = '14px sans-serif';
      pen.fillText(`${caption}: prototype`, 6, 20);
      pen.fillText('Bitscroll', width + 16, 20);
      pen.fillText(`difference, ${(share * 100).toFixed(2)}%`, width * 2 + 26, 20);
      return share;
    },
    { caption, sources: [left, right] },
  );
}

await mkdir(OUT, { recursive: true });
const server = await startServer();
const browser = await chromium.launch();
const sheet = await browser.newPage();
const only = process.argv[2] ?? '';
const files: string[] = [];

for (const size of ['phone', 'ipad'] as const) {
  for (const theme of THEMES) {
    for (const state of Object.keys(STATES)) {
      const name = `${size}-${theme}-${state}`;
      if (!name.includes(only)) continue;
      const screens = await Promise.all([prototype, build(server.url)].map((side) => shoot(browser, side, size, theme, state)));
      const share = await compose(sheet, name, [screens[0] ?? '', screens[1] ?? '']);
      await sheet.locator('canvas').screenshot({ path: join(OUT, `${name}.png`) });
      files.push(`${name}.png`);
      console.log(`${(share * 100).toFixed(2).padStart(6)}%  ${name}`);
    }
  }
}

const figures = files.map((file) => `<h2>${file}</h2><img src="${file}" alt="" style="max-width:100%">`);
await writeFile(join(OUT, 'index.html'), `<!doctype html><meta charset="utf-8"><title>Side by side</title>${figures.join('\n')}`);
await browser.close();
server.close();
