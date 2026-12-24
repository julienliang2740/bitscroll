# Feature map

Every part of Judou a reader can see or touch, with one name each. Use these names in code, tests, commits and when you report back, so "the ladder" or "the title slip" means one thing.

All of this is in `mvp.html`. Each bullet is a behaviour the real build must keep, and a candidate end-to-end test.

## Cover bar

- **Title slip.** Shows the book's Chinese title, then `English title · chapter title`. Tapping it opens the library.
- **Brand.** 句讀 *Jùdòu*, right-aligned. Not a button.

## Display toggles

Four switches. Each takes effect at once, without losing your place or your selection, and is remembered on this device.

| Toggle | Starts | Effect |
|---|---|---|
| Pinyin | on | Shows a syllable above each character. Off: the pinyin row collapses and characters sit closer. |
| Punctuation | on | Shows punctuation, in cinnabar. Off: the text runs unbroken, as the originals did. |
| Translation | off | Shows each line's translation under it. |
| Simplified | off | Shows the `simp` text and titles where a book has them, in the simplified font. Lines without `simp` stay as they are. |

## Chapter page

One chapter is one page.

- **Chapter head.** Chinese title, English title, summary. A chapter with a `hexagram` shows its figure to the left of the title.
- **First-run tip.** One sentence above the lines explaining the tap gesture. It goes away for good the first time anything is selected.
- **Line.** Each line of the text is its own row, numbered from 1. A line with a `label` shows it above the text.
- **Character cell.** One character with its pinyin above. Each is a button.
- **Punctuation mark.** Never starts a row and never ends one alone: an opening quote stays with the character after it, everything else with the character before it.
- **Footer note.** Says the sample translations and notes are drafts and should be checked against a scholarly edition.

## Selecting text: the ladder

This is the heart of the app. A reader may not know one character, or a two-character word, or a phrase, or the whole sentence, and gets to each with the same gesture.

- **Tap a character.** It is selected at the narrowest level, Character. The explanation panel opens.
- **Tap the same character again.** The selection widens one rung: Character, then Word, then Phrase, then Whole line. After Whole line it returns to Character.
- **Tap a different character.** Selection moves there and starts again at Character.
- **Tap a line number.** The whole line is selected, top-down. Tapping it again clears the selection.
- **Rungs** come from the book file. The exact ladder for every character of every sample line is in `../fixtures/golden/`, and the rule is in `../format/SPEC.md`.
- A character with no note of its own still gets a Character rung, which says so and points to the wider levels.
- The highlight follows the active rung. The tapped character keeps an underline.

## Explanation panel

- **Header.** `book · chapter · line N` and a Close button. Close clears the selection.
- **Ladder.** Every rung for the tapped character, narrowest first, each with level, characters, pinyin and gloss. The active rung is marked and shows its longer note. Tapping a rung makes it the active one.
- **Hint.** "Tap the same character again to step wider.", when there is more than one rung.
- **Whole-line view** (from a line number). One rung for the line, then **Parts of this line**: its words and phrases in order. Tapping a part selects it, anchored on its first character.
- **Phone.** A sheet under the text, a little under half the height. The page scrolls so the selected line stays visible. The pager hides while the sheet is open.
- **iPad landscape.** A fixed column on the right, always there. With nothing selected it shows a three-line how-to. Until the reader has selected something for the first time, a visit that opens on the first page starts with its first character selected, so the panel shows what it is for.

## Moving between chapters

- **Pager.** Previous and Next, with `2 of 2 in Tao Te Ching` between. Next on a book's last chapter goes to the next book's first. Disabled at the two ends of the library.
- **Swipe.** A quick sideways swipe on the page: left for next, right for previous. A vertical scroll never triggers it.
- **Address.** Each chapter has its own address, `#bookid-chapterid`, such as `#lunyu-1`. Loading that address opens that chapter; back and forward work.
- Changing chapter clears the selection and scrolls to the top.

## Keyboard

| Key | With a character selected | With nothing selected |
|---|---|---|
| ← → | Move to the previous or next character in the line, at Character level | Previous or next chapter |
| ↑ ↓ | Widen or narrow one rung; stops at the ends | |
| Esc | Clear the selection | |

Esc closes an open card first. Arrow keys do nothing while a card is open.

## Hover preview

With a mouse or trackpad only: resting on a character shows its pinyin and gloss in a small dark label above it. If the character has no note of its own, the label uses the next rung's gloss instead, unless that rung is the whole line.

## Library

A card listing every book (Chinese title, pinyin, English title) and under each its chapters as buttons. The chapter you are on is marked. Tapping one goes there and closes the card. Tapping the backdrop or Close closes it.

- **Show this chapter's file format.** Opens the **format view**: the current chapter as a `judou/1` file, pretty-printed, with a Copy button.
- **Open a book file (.json).** Reads a file from the device. It is checked as it loads. Problems are listed in plain words, the first eight of them. A file that is good, or good enough to show, is added to the library and opened at its first chapter; a book with the same `id` is replaced. If there were problems the card stays open so they can be read. The file is never uploaded anywhere. It stays in memory for this tab.

## Light and dark

Follows the device. Every colour has a dark value (see `DESIGN.md`).

## Not to carry over from the MVP

- The `window.claude.hot` block at the end of the script and the `claude:search` meta tag. They belong to the tool the MVP was made in.
- The single-file structure, the inline `<style>` blocks, and building HTML by joining strings. `mvp.html` shows what to build. It is not code to copy.
- Books embedded in the page. In the real build each book is its own file.
