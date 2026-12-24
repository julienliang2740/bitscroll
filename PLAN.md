# Plan

Bitscroll is the prototype in `judou-kit/reference/mvp.html` rebuilt as a tested static web app. This file says where things go and which check holds each rule.

## Modules

```
public/books/        every book the app serves, one file each, named after its id
src/core/            no DOM, no host, no dependencies
  json.ts            the only type guards: unknown -> object, list
  text.ts            code points, Han characters, finding characters in a line
  book.ts            the Book class and its types; Book.check is the only way to get one
  check-*.ts         one file per level of a book: chapter, line, note
  ladder.ts          rungs for a character, the whole line, its parts
  cells.ts           a line as character cells with the punctuation that sticks to them
  selection.ts       which line, character and rung; every transition
  shelf.ts           the library: listings, addresses, previous and next
  prefs.ts           display settings, read from untrusted text
  reader.ts          the whole reader as one state and one reduce function
src/ui/              Preact components, one per name in FEATURE_MAP.md
  effects/           the only place effects live, as named hooks
  platform/          the browser: storage, fetching a book, after() (the only timer)
  styles/            tokens.css holds every colour and font; one stylesheet per feature
tools/               Node: check-books, the book index for Vite, a plain static host for tests
tests/               Vitest: golden, problems, properties, selection, lint rules
e2e/                 Playwright: both/ phone/ ipad/ mouse/
```

A tap becomes an action, `reduce` returns the next state, and the components draw it. Nothing else holds reader state.

## Which check holds which rule

| Rule | Held by |
|---|---|
| `src/core` imports nothing from `src/ui`, nor any package | ESLint `no-restricted-imports` |
| `src/core` never touches the page | its own `tsconfig.json` has no DOM types; ESLint `no-restricted-globals` |
| A book starts as `unknown`; only the checker makes a `Book` | `Book` has a private constructor and a private field, so no other object fits the type |
| No `any`, cast, `!` or hand-written type guard | typescript-eslint strict; `no-restricted-syntax`. Guards live in `src/core/json.ts` |
| No raw HTML | `no-restricted-syntax` |
| No timers | `no-restricted-syntax`, open only in `src/ui/platform/after.ts` |
| No effects in components | `no-restricted-imports`, open only in `src/ui/effects/` |
| Hook dependencies are complete | `react-hooks/exhaustive-deps` |
| No lint-disable, ts-ignore, to-do | `noInlineConfig`, `ban-ts-comment`, `no-warning-comments` |
| No skipped test, no waiting for time to pass | `no-restricted-syntax` |
| Colours only in `tokens.css` | `tests/styles.test.ts` |
| Books only in `public/books`, named by id, unique ids | `npm run check-books`; the build runs the same check |
| The rules above really fire | `tests/lint-rules.test.ts` |

## Order

Tooling and CI; core tests, then core; the reader, feature by feature; end-to-end tests, accessibility and side-by-side screenshots; `README.md`, `AGENTS.md`, `NOTES.md`.
