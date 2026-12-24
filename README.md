# Bitscroll

A reader for Chinese classics. Each chapter is a page and each line of the text is its own row. Tap a character and it is explained; tap it again and the explanation widens to the word, then the phrase, then the whole line. Pinyin, punctuation, translation and simplified script switch on and off. It is made for a phone held in one hand and for an iPad in landscape.

It is a static site: no server and no accounts. A book file you open stays in the browser. The one thing that comes from elsewhere is the fonts, from Google Fonts.

## Run it

You need Node 24.2 or later.

```sh
npm install
npm run dev
```

| Command | What it does |
|---|---|
| `npm run dev` | The app on this machine. It reloads when code or a book changes. |
| `npm run check` | Everything CI checks in Chromium. |
| `npm run check-books` | Checks every file in `public/books/` and says what is wrong in plain words. |
| `npm test` | Unit, golden and property tests. |
| `npm run e2e` | Builds, then drives the app on a phone and an iPad screen. Needs `npx playwright install chromium` once. With `BROWSER=webkit` it uses Safari's engine. |
| `npm run build` | The static site, in `dist/`. |
| `npm run side-by-side` | Puts the prototype and the build next to each other, with their differences marked: open `proof/index.html`. |

## Add a book

Put one file in `public/books/`, named after the book's id: `public/books/yijing.json`. That is all. The library finds it, in order of file name.

A book is in one of two formats: `judou/1`, described in [`judou-kit/format/SPEC.md`](judou-kit/format/SPEC.md), or `judou/2`, described in [`JUDOU-2.md`](JUDOU-2.md). Run `npm run check-books` before you commit; a book with a problem does not build.

To try a file without adding it, open the library in the app and choose **Open a book file (.json)**.


### The I Ching

`public/books/yijing.json` is a public edition: the owner's original without the wording of the printed translation it was made from. Do not edit it by hand. The original is `private/yijing.json`, which Git ignores, so keep a copy of it somewhere safe. After changing it, run `npm run public-edition`. What is left out, and why, is at the top of [`tools/public-edition.ts`](tools/public-edition.ts).

## Put it online

The build works from any path on any static host. On Cloudflare Pages, enter:

| Setting | Value |
|---|---|
| Framework preset | None |
| Build command | `npm run build` |
| Build output directory | `dist` |

The Node version comes from `.node-version`. If a build picks another one, set the environment variable `NODE_VERSION` to the same number.

## Find your way

[`PLAN.md`](PLAN.md) has the module layout and which check holds which rule, [`AGENTS.md`](AGENTS.md) what no check can hold, and [`NOTES.md`](NOTES.md) the decisions made and the questions open. `judou-kit/` is the frozen reference the app was built from. Judou was the app's working name, and the file format keeps it.
