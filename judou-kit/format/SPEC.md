# The `judou/1` book format

One book is one JSON file. The format is settled: build the reader to this spec and do not add, rename or remove fields. If you think the format needs to change, write the proposal in `NOTES.md` and carry on with the format as it is.

`judou-1.schema.json` (next to this file) describes the shape. The three files in `../books/` are complete, valid examples.

## Example

The Tao Te Ching sample, trimmed to its first line:

```json
{
  "format": "judou/1",
  "id": "daodejing",
  "title": {
    "zh": "道德經",
    "simp": "道德经",
    "pinyin": "Dào Dé Jīng",
    "en": "Tao Te Ching"
  },
  "attribution": "老子 Laozi",
  "glossary": {
    "非": "is not",
    "可": "can, may",
    "天地": "heaven and earth; the cosmos"
  },
  "chapters": [
    {
      "id": "1",
      "title": { "zh": "第一章", "en": "Chapter 1" },
      "summary": "The Way cannot be captured in words…",
      "lines": [
        {
          "text": "道可道，非常道。",
          "simp": "道可道，非常道。",
          "pinyin": "dào kě dào fēi cháng dào",
          "gloss": "A way that can be told is not the constant Way.",
          "note": "The opening turns on a pun…",
          "notes": [
            { "at": "道", "n": 2,
              "gloss": "to speak of, to tell",
              "note": "The same character used as a verb." },
            { "at": "常道",
              "gloss": "the constant Way" },
            { "at": "非常道",
              "gloss": "is not the constant Way",
              "note": "In modern Chinese 非常 is one word…" }
          ]
        }
      ]
    }
  ]
}
```

## Fields

### Per book

| Field | Required | Meaning |
|---|---|---|
| `format` | yes | Always `"judou/1"`. |
| `id` | yes | Letters and digits only. Used in the page address. |
| `title` | yes | `zh` (required), `simp`, `pinyin`, `en`. |
| `attribution` | no | Author or tradition, free text. |
| `glossary` | no | Meanings that apply everywhere the characters appear in the book, unless a line's own note covers the same characters at the same place. Keys are Chinese characters only. A value is a plain string (the gloss) or `{ "gloss", "note", "kind" }`. |
| `chapters` | yes | At least one chapter. Order in the file is reading order. |

### Per chapter

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Letters and digits only, unique within the book. Book id and chapter id join into the page address: `#daodejing-8`. |
| `title` | yes | `zh` (required), `simp`, `en`. |
| `summary` | no | One sentence shown under the title. |
| `hexagram` | no | Six digits, bottom line first, `1` solid and `0` broken. Draws the figure beside the title (I Ching). |
| `lines` | yes | At least one line. |

### Per line

| Field | Required | Meaning |
|---|---|---|
| `text` | yes | The line with its punctuation. The reader hides punctuation itself when it is switched off; never store a second copy without it. |
| `simp` | no | Simplified version, the same length as `text`, position for position. |
| `pinyin` | no | One syllable per Chinese character, separated by spaces. Punctuation is skipped. |
| `gloss` | no | Translation of the whole line. |
| `note` | no | Commentary on the whole line. |
| `label` | no | A passage marker shown above the line, such as `"1.2"` in the Analects. |
| `notes` | no | Notes on parts of the line (below). |

### Per note

| Field | Required | Meaning |
|---|---|---|
| `at` | yes | The characters the note is about, exactly as they appear in `text`, without punctuation. One character makes a character note, two a word, three or more a phrase. |
| `n` | no | Which occurrence, counting from 1, when the same characters repeat in the line. Default 1. |
| `gloss` | yes | The short meaning. |
| `note` | no | The longer explanation. |
| `kind` | no | `"word"` or `"phrase"`, to override the level when length guesses wrong. |

Authors point at text with the characters themselves (`at`), never with positions. Nobody should have to count.

Unknown fields are allowed anywhere and ignored by the reader.

## How the reader resolves a line

These rules are what the golden files in `../fixtures/golden/` were produced from.

1. **Characters.** Split `text` by code point, not by UTF-16 unit (some characters, such as 𠀀, are two units). The *characters* of a line are the code points in the Han script (`\p{Script=Han}`). Everything else is punctuation or spacing. All positions below count characters only, starting at 0.
2. **Pinyin.** Split on whitespace. Syllable *i* belongs to character *i*.
3. **Line notes.** For each note, find every place the characters of `at` occur in the line's characters. Occurrences may overlap: in 乾乾乾, `乾乾` occurs at 0 and at 1. Take the `n`-th. The note becomes a *span* `[start, end)`. Because matching uses characters only, a note can run across punctuation: in `之，不`, `"at": "之不"` matches.
4. **Glossary.** For each glossary key, for every occurrence in the line, add a span, unless a line note already covers exactly the same `[start, end)`. The line note wins. A key as long as the whole line is skipped; the line's own `gloss` is the whole-line meaning.
5. **Level.** A span's level is its `kind` if it has one, otherwise `char` for one character, `word` for two, `phrase` for three or more.
6. **Ladder.** The *ladder* for character *i* is what the reader steps through when you tap that character again and again:
   1. the one-character span at *i*, or a bare placeholder if nothing covers it alone;
   2. every span longer than one character and shorter than the line that contains *i*, shortest first, ties by earliest start;
   3. the whole line, with the line's `gloss` and `note`.

   A line with one character has a ladder of just the whole line.

   Rungs are ordered by length, not by nesting, so a wider rung does not always contain the narrower one before it. See line 4 of `fixtures/edge/edge.json`, character 4.
7. **Parts.** When a whole line is selected from its line number, the reader lists the line's multi-character spans by start, longer first.

## Problems the reader must report

The reader checks a file when it loads and says what is wrong in plain words, naming the chapter and line. It reports every problem it finds, not only the first.

These are the MVP's checks and exact messages. `../fixtures/invalid/` has one file for each, and `expected-errors.json` there lists what each file must produce.

| Problem | Message |
|---|---|
| Not JSON | `This file is not valid JSON: …` |
| No `chapters` list | `This is not a Judou book: it needs a "chapters" list.` |
| Book id has other characters | `Book "id" must be letters and digits only.` |
| Chapter id has other characters | `Chapter 3: "id" must be letters and digits only.` |
| `simp` length differs from `text` | `Chapter 1, line 3: "simp" must be the same length as "text".` |
| Pinyin count differs from character count | `Chapter 1, line 1: pinyin has 5 syllables for 6 characters.` |
| Note's characters are not in the line, or `n` is too large | `Chapter 1, line 1: note "名" is not in the text.` and with `n`: `note "道" (n=4) is not in the text.` |
| Two notes cover the same place | `Chapter 1, line 1: two notes cover "常道" at the same place.` |
| A note covers the whole line | `Chapter 1, line 1: note "上善若水" covers the whole line; use the line's own "gloss" and "note".` |

A file with problems still opens if it has at least one chapter. Where it can, the reader drops the bad part (that line loses its pinyin or its simplified text, that note is skipped) and shows the rest, with the problems listed. A file with no chapters, or that is not JSON, does not open.

### Stricter than the MVP

The MVP lets these through silently. The real reader should report them, in the same plain style. None of them changes the format; every valid file stays valid.

- `format` is missing or is not `"judou/1"`.
- A book or a chapter has no `title.zh`. A chapter has no lines.
- A chapter has no `id`, or two chapters share one. (The MVP falls back to the chapter's position.)
- A line has no `text`, or `text` has no Chinese character in it.
- `simp` does not line up with `text`: punctuation differs, or a character sits where `text` has punctuation.
- `hexagram` is not six digits of 0 and 1.
- `kind` is not `"word"` or `"phrase"`; `n` is not a whole number from 1.
- A note has no `gloss`.
- A glossary key has anything in it other than Chinese characters.

Write a fixture and a test for each one you add.
