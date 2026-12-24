import reactHooks from 'eslint-plugin-react-hooks';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

/**
 * One thing the codebase does not allow: how to spot it, and what to do instead.
 * @typedef {{ selector: string, message: string }} Ban
 */

const noCasts = [
  {
    selector: 'TSAsExpression:not([typeAnnotation.typeName.name="const"]), TSTypeAssertion',
    message: 'No type casts. Narrow the value with a check (src/core/json.ts has them), or fix the type it came from.',
  },
  {
    selector: 'TSNonNullExpression',
    message: 'No "!". Handle the missing case, or change the type so that it cannot be missing.',
  },
];

const noTypeGuards = [
  {
    selector: 'TSTypePredicate',
    message: 'A hand-written type guard is a cast in disguise. Use the ones in src/core/json.ts, the only place they live.',
  },
];

const noRawHtml = [
  {
    selector:
      ':matches(MemberExpression > Identifier.property, JSXIdentifier, Property > Identifier.key)[name=/^(innerHTML|outerHTML|insertAdjacentHTML|setHTMLUnsafe|createContextualFragment|srcdoc|dangerouslySetInnerHTML)$/]',
    message: 'No raw HTML. Return JSX and put the text inside it, so the renderer escapes it.',
  },
  {
    selector: 'CallExpression[callee.object.name="document"][callee.property.name=/^write(ln)?$/], NewExpression[callee.name="DOMParser"]',
    message: 'No raw HTML. Return JSX and put the text inside it, so the renderer escapes it.',
  },
];

const noTimers = [
  {
    selector:
      ':matches(CallExpression > Identifier.callee, MemberExpression > Identifier.property)[name=/^(setTimeout|setInterval|requestAnimationFrame|requestIdleCallback|queueMicrotask)$/]',
    message: 'No timers. Run the code when the thing it waits for happens. A label that must change back later uses after() in src/ui/platform/after.ts.',
  },
];

const noSkippedTests = [
  {
    selector:
      'CallExpression MemberExpression[object.name=/^(test|it|describe)$/] > Identifier.property[name=/^(skip|skipIf|runIf|only|todo|fixme|fails)$/]',
    message: 'Every test runs. Fix it or delete it. A test for one device goes in e2e/phone, e2e/ipad or e2e/mouse.',
  },
  {
    selector: 'CallExpression > MemberExpression.callee > Identifier.property[name="waitForTimeout"]',
    message: 'Do not wait for time to pass. Wait for what the reader would see, with expect(locator).',
  },
];

const everywhere = [...noCasts, ...noTypeGuards, ...noRawHtml, ...noTimers, ...noSkippedTests];
/** @param {Ban[]} bans */
const ban = (...bans) => ['error', ...bans];

const effectHooks = {
  group: ['preact/hooks'],
  importNames: ['useEffect', 'useLayoutEffect'],
  message: 'Components do not run effects. Use a named hook from src/ui/effects, or add one there.',
};

export default defineConfig(
  globalIgnores(['dist/', 'dist-kit/', 'proof/', 'judou-kit/', 'test-results/', 'playwright-report/']),
  {
    linterOptions: { noInlineConfig: true, reportUnusedDisableDirectives: 'error' },
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [tseslint.configs.strictTypeChecked, tseslint.configs.stylisticTypeChecked],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      'no-restricted-syntax': ban(...everywhere),
      'no-warning-comments': ['error', { terms: ['todo', 'fixme', 'hack', 'xxx', 'eslint-disable'], location: 'anywhere' }],
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-expect-error': true, 'ts-ignore': true, 'ts-nocheck': true, 'ts-check': true },
      ],
      '@typescript-eslint/switch-exhaustiveness-check': ['error', { considerDefaultExhaustiveForUnions: false }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-confusing-void-expression': ['error', { ignoreArrowShorthand: true }],
    },
  },
  {
    files: ['src/core/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { regex: '/ui/', message: 'src/core knows nothing about the page. Move the shared part into src/core.' },
            { regex: '^[^.]', message: 'src/core depends on nothing but itself. Pass the value in as an argument.' },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        ...['window', 'document', 'globalThis', 'self', 'location', 'history', 'navigator', 'localStorage', 'fetch', 'process'].map(
          (name) => ({ name, message: 'src/core has no DOM and no host. Take the value as an argument and let src/ui read it.' }),
        ),
      ],
    },
  },
  {
    files: ['src/core/json.ts'],
    rules: { 'no-restricted-syntax': ban(...noCasts, ...noRawHtml, ...noTimers, ...noSkippedTests) },
  },
  {
    files: ['src/ui/**'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            effectHooks,
            { regex: '(^|/)(tools|tests|e2e|judou-kit)/', message: 'The app ships only what is in src and public.' },
          ],
        },
      ],
    },
  },
  {
    files: ['src/ui/effects/**'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    files: ['src/ui/platform/after.ts'],
    rules: { 'no-restricted-syntax': ban(...noCasts, ...noTypeGuards, ...noRawHtml, ...noSkippedTests) },
  },
);
