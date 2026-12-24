# Notes

## Questions for you

1. **A note on a one-character line can never be seen.** The ladder of such a line is only the whole line. For longer lines the checker reports a note that covers everything; for one character neither the prototype nor the list of stricter checks does, so mine stays silent. Should it speak up?
2. **Order of the library.** With no list to keep, books are in order of file name. It happens to match the prototype. More books may call for an order of your choosing, and that needs a place to write it down.
3. **Google Fonts.** Kept, as `DESIGN.md` asks. It means readers' devices contact Google, the fonts may not load in mainland China, and offline use will need local copies.
4. **One thing to look at on your iPad.** Open the library, close it, and see whether the title slip keeps a blue outline. The Linux build of Safari's engine draws one because it focuses a button when it is tapped. As far as I know Safari on iPad does not, but I could not try a real one.
5. **Quotes in `judou/2`.** The I Ching has some 13,000 quotes from the commentaries. The reader does not show them. (Its warnings about the printed translation went with the translation.) The prototype has nothing like them, so how they look is yours to decide.

No golden file looked like a bug. All of them match.

## Where the build differs from the prototype

What you can see or hear:

| Difference | Why |
|---|---|
| Bitscroll replaces 句讀 *Jùdòu* on the cover bar and in the empty panel | You asked. It is shorter, so a long chapter title gets a little more room. |
| Back to the address without a `#` returns to the first chapter | In the prototype the address changes and the page does not. The feature map says back works. |
| The book is fetched when opened. Its title shows at once and the text a moment later. If it fails: "This book could not be loaded. Check your connection, then try again." and a button, **Try again** | Books are files now. This is new wording for you to approve. |
| A card takes the keyboard focus, keeps it, and gives it back | Expected of a dialog. The prototype left the focus on the page behind. |
| Screen readers hear the book and chapter on the title slip, not only "Choose a book and chapter" | axe reports the prototype's label. |
| "Parts of this line" is a second-level heading, and the toggles are a named region | Same look. It keeps axe silent. |
| With Pinyin off, screen readers do not read the pinyin | The prototype only squeezed it to no height. |
| The hover preview does not appear when it has nothing to say | The prototype showed an empty label. |
| Going back or forward closes an open card | Otherwise it covers the chapter you went to. |

Only in a `judou/2` book, which the prototype could not open:

- A step called **Sentence**, new wording for you to approve. Among the parts of a line, a sentence stands above its meaning, not beside it.
- No Simplified button when the book is in simplified script only, and no Translation button when no line has a translation.
- A whole line with a note but no translation shows the note alone, without "No note yet."
- The chapter's pinyin under its title and its short name on the title slip, when it has no English title.
- Chinese explanations in the simplified font, never in italics.
- New checker messages: `tests/fixtures/judou-2/expected-errors.json`. `"format" must be "judou/1".` now names both formats.

What the checker does beyond the prototype:

- It reports every problem in the stricter list of `SPEC.md`, and also fields of the wrong kind, such as a number where there should be text. The wording is in `tests/fixtures/stricter/expected-errors.json`.
- A line without text, or without a Chinese character, is left out. The others keep the numbers they have in the file, so the page and the problem messages agree.
- A chapter with no id, or an id already taken, gets a free number as its address.
- A note whose `n` is not a whole number from 1 is skipped. The prototype read 0 as 1.

## Where `DESIGN.md` and the prototype disagree

The prototype wins in each.

- The font of library titles in simplified script. `DESIGN.md` says it changes with the text. In the prototype it does not, and that is settled: it stays.
- The text on the title slip is `#1A1D23` in dark too. It is not in the colour table, so it has a token of its own, `--on-slip`.

## Decisions

- **The name is Bitscroll to readers**, with a capital, and `bitscroll` in the repository, the package and the storage key. The owner confirmed it. What readers see is in `src/ui/brand.ts` and the title in `index.html`.
- **The reader opens `judou/1` and `judou/2`.** The owner's I Ching came in `judou/2`, with no description, so [`JUDOU-2.md`](JUDOU-2.md) was worked out from the file. A `judou/1` book is read exactly as before.
- **The I Ching on the site is a public edition.** The original has a whole-line translation, chapter summaries and quotations from a printed book. `npm run public-edition` leaves those out and changes nothing else. Its cuts to the notes were read through by hand, and 108 were corrected in `tools/public-edition.corrections.json`.
- **The draft notice is for sample books only.** It was a placeholder until the real book files were finished. A book with a `credit` of its own shows that instead, and the library stops calling itself a sample once every book has one.
- **Only the checker makes a book.** `Book` can only be made by checking a file. The type has a private field, so an object that looks like a book does not pass for one.
- **The index is part of the app's code**, not a file in `books/`. It cannot go stale apart from the app, and no book id can collide with it.
- **A build stops when `check-books` would fail.** While developing, problems are printed and the app still runs.
- **Behaviour tests run on the kit's three books**, in a second build, `dist-kit/`. Otherwise adding a book would break them. A separate test opens every chapter of the real build.
- **A third Playwright project has a mouse**, because the hover preview does not exist on touch screens.
- **CI runs the end-to-end tests twice**, in Chromium and in WebKit, the engine of Safari, since you read on an iPad.
- **Colours use `light-dark()`**, so each token is written once with both values. The build turns it into something older Safari understands.
- **TypeScript is held at 6.0** because typescript-eslint does not support 6.1 or 7 yet.

## Dependencies

| Package | Why |
|---|---|
| `preact`, `typescript`, `vite`, `vitest`, `fast-check`, `@playwright/test`, `eslint`, `typescript-eslint` | You chose them. |
| `@axe-core/playwright` | Runs axe, which you chose, inside Playwright. |
| `ajv` | Tests hold the checker against the kit's JSON Schema. |
| `eslint-plugin-react-hooks` | Finds effects that use a stale value. |
| `@types/node` | Types for the tools and tests that run in Node. |

Only `preact` reaches the reader.
