# The `judou/2` book format

`judou/2` is [`judou/1`](judou-kit/format/SPEC.md) with the changes below. Everything not mentioned here works as that file says. The reader opens both.

There was no written description of `judou/2`. This one was worked out from the first book in it, `public/books/yijing.json`.

## What the reader uses

| Where | Field | Meaning |
|---|---|---|
| Book | `format` | `"judou/2"`. |
| Book | `script` | `"simplified"` or `"traditional"`: the script of `text`. For a simplified book the reader uses the simplified font and leaves out the Simplified button. |
| Book | `gloss_lang` | The language of the explanations, such as `"zh"`. |
| Book | `credit` | Where the text and the explanations come from. Shown under each chapter, in place of the sample notice. |
| Chapter | `glossary` | Like the book's, for this chapter only. Where both explain the same characters, the chapter's entry counts. |
| Chapter | `title.pinyin`, `title.short` | Shown under the title and on the title slip when there is no `title.en`. |
| Note, glossary entry | `kind` | Can also be `"sentence"`. |
| Note, glossary entry | `at`, or the key | Can be written with its punctuation, as in `天尊地卑，乾坤定矣`. Punctuation is skipped when the words are looked up. |

## What the reader does not show yet

These are kept in "Show this chapter's file format", and neither shown nor checked.

| Where | Field | Meaning |
|---|---|---|
| Note, glossary entry | `src` | Quotes that support it: `ref` names one of the book's `sources`, `quote` is the passage. |
| Line | `caution` | A warning about the printed translation, with its own `src`. |
| Line | `role` | What kind of text the line is, one of the book's `roles`. |
| Line | `id` | The line's own id, such as `2.12`. |
| Line | `book` | What the printed book has, where `text` differs from it. |
| Book | `sources`, `roles` | The works quoted, and the kinds of text. |
| Book | `collation` | Each change made to the printed text, and why. |
| Book | `attribution`, `scope`, `gloss_credit` | More about the edition. |
