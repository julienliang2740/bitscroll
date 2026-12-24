import { ESLint } from 'eslint';
import { describe, expect, test } from 'vitest';

const eslint = new ESLint();

async function messages(filePath: string, code: string): Promise<string> {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? []).map((message) => message.message).join('\n');
}

const CORE = 'src/core/json.ts';
const UI = 'src/ui/main.tsx';
const TEST = 'tests/lint-rules.test.ts';

const banned: readonly (readonly [what: string, file: string, code: string, says: string])[] = [
  ['core importing the page', CORE, `import { x } from '../ui/main.tsx'; export const y = x;`, 'Move the shared part into src/core'],
  ['core importing a package', CORE, `import { h } from 'preact'; export const y = h;`, 'Pass the value in as an argument'],
  ['core touching window', CORE, `export const y = window.innerWidth;`, 'let src/ui read it'],
  ['core touching document', CORE, `export const y = document.title;`, 'let src/ui read it'],
  ['any', UI, `export function f(x: any): void { String(x); }`, 'Unexpected any'],
  ['a cast', UI, `const a: unknown = 1; export const b = a as string;`, 'Narrow the value with a check'],
  ['a cast in core/json', CORE, `const a: unknown = 1; export const b = a as string;`, 'Narrow the value with a check'],
  ['!', UI, `export const b = document.querySelector('a')!;`, 'Handle the missing case'],
  ['a type guard outside core/json', UI, `export function f(x: unknown): x is string { return x !== 1; }`, 'src/core/json.ts'],
  ['innerHTML', UI, `document.body.innerHTML = 'x';`, 'Return JSX'],
  ['insertAdjacentHTML', UI, `document.body.insertAdjacentHTML('beforeend', 'x');`, 'Return JSX'],
  ['dangerouslySetInnerHTML', UI, `export const e = <p dangerouslySetInnerHTML={{ __html: 'x' }} />;`, 'Return JSX'],
  ['setTimeout', UI, `setTimeout(() => undefined, 1);`, 'uses after()'],
  ['window.setInterval', UI, `window.setInterval(() => undefined, 1);`, 'uses after()'],
  ['requestAnimationFrame', UI, `requestAnimationFrame(() => undefined);`, 'uses after()'],
  ['useEffect in a component', UI, `import { useEffect } from 'preact/hooks'; export const y = useEffect;`, 'named hook from src/ui/effects'],
  ['the app importing the kit', UI, `import x from '../../judou-kit/books/yijing.json'; export const y = x;`, 'only what is in src and public'],
  ['a skipped test', TEST, `import { test } from 'vitest'; test.skip('x', () => undefined);`, 'Every test runs'],
  ['a focused test', TEST, `import { test } from 'vitest'; test.only('x', () => undefined);`, 'Every test runs'],
  ['waiting for time to pass', TEST, `export const f = (p: { waitForTimeout(n: number): void }): void => { p.waitForTimeout(1); };`, 'what the reader would see'],
  ['ts-ignore', UI, `// @ts-ignore\nexport const y = 1;`, 'as "@ts-ignore" will do nothing'],
  ['ts-expect-error', UI, `// @ts-expect-error it is fine\nexport const y = 1;`, 'Do not use "@ts-expect-error"'],
  ['a to-do comment', UI, `// TODO later\nexport const y = 1;`, 'Unexpected'],
  ['switching a rule off', UI, `/* eslint-disable */\nexport const y = 1;`, 'noInlineConfig'],
];

describe('the linter refuses', () => {
  test.each(banned)('%s', async (_what, file, code, says) => {
    expect(await messages(file, code)).toContain(says);
  });
});
