# Notes

## Questions for you

1. **The name.** You first asked for lowercase, then wrote Bitscroll and left the capitals to me. Readers see **Bitscroll**, like any proper name; the repository, package and storage key are `bitscroll`. To change what readers see, edit `src/ui/brand.ts` and the title in `index.html`.
2. **The draft notice is the same on every book.** The page says "Sample edition. Translations and notes were drafted by Claude for this demo." even under a book someone opens from their own device, and the library says "three short excerpts" however many there are. I kept both word for word. See the proposal below.
3. **The footer note says less than the feature map does.** The map says it tells readers to check a scholarly edition. In the prototype only the library says that. I kept the prototype's wording. Should the footer say it too?
4. **Library titles in simplified script.** `DESIGN.md` says every Chinese string changes font when Simplified is on. In the prototype the library's titles change text but not font. The prototype wins, so that is what I built. Is it what you want?
5. **A note on a one-character line can never be seen.** The ladder of such a line is only the whole line. For longer lines the checker reports a note that covers everything; for one character neither the prototype nor the list of stricter checks does, so mine stays silent. Should it speak up?
6. **Order of the library.** With no list to keep, books are in order of file name. It happens to match the prototype. More books may call for an order of your choosing, and that needs a place to write it down.
7. **Google Fonts.** Kept, as `DESIGN.md` asks. It means readers' devices contact Google, the fonts may not load in mainland China, and offline use will need local copies.
8. **One thing to look at on your iPad.** Open the library, close it, and see whether the title slip keeps a blue outline. The Linux build of Safari's engine draws one because it focuses a button when it is tapped. As far as I know Safari on iPad does not, but I could not try a real one.

No golden file looked like a bug. All of them match.

### Proposal for the format, not built

An optional text field on a book, such as `notice`, shown as the footer note. Each book could then say what it is, a draft or an edition with a named translator, and a book without one would say nothing.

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

What the checker does beyond the prototype:

- It reports every problem in the stricter list of `SPEC.md`, and also fields of the wrong kind, such as a number where there should be text. The wording is in `tests/fixtures/stricter/expected-errors.json`.
- A line without text, or without a Chinese character, is left out. The others keep the numbers they have in the file, so the page and the problem messages agree.
- A chapter with no id, or an id already taken, gets a free number as its address.
- A note whose `n` is not a whole number from 1 is skipped. The prototype read 0 as 1.

## Where `DESIGN.md` and the prototype disagree

The prototype wins in each.

- The font of library titles in simplified script: question 4.
- The text on the title slip is `#1A1D23` in dark too. It is not in the colour table, so it has a token of its own, `--on-slip`.

## Decisions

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
