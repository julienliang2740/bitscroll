# Judou kit

Reference material for building Judou, a reader for classical Chinese texts. Nothing in here is app code. Keep this folder in the repository as it is and do not edit it; if something in it looks wrong, say so in `NOTES.md` and ask.

## Read in this order

1. `reference/mvp.html`. Open it in a browser, at a phone size (390 × 844) and at an iPad landscape size (1180 × 820). Use every feature. This is what the finished app looks like and how it behaves.
2. `reference/FEATURE_MAP.md`. Names every feature and lists what each one does. This is the behaviour to keep and the list to test against.
3. `reference/DESIGN.md`. The colours, type, sizes and layout of the MVP, written down.
4. `format/SPEC.md`. The book file format and the rules for reading it.

## What each file is for

| Path | What it is | How to use it |
|---|---|---|
| `reference/mvp.html` | A working one-file prototype. | The standard for look and behaviour. Match it. Do not copy its code: it is one file of string-built HTML, written to show the idea. |
| `reference/FEATURE_MAP.md` | Feature names and behaviours. | Shared vocabulary. One end-to-end test per behaviour. |
| `reference/DESIGN.md` | Design tokens and layout rules. | Starting point for the stylesheet. If it and `mvp.html` disagree, `mvp.html` wins. |
| `format/SPEC.md` | The `judou/1` format. | The contract. The format is frozen. |
| `format/judou-1.schema.json` | JSON Schema (2020-12) for the shape of a book file. | Use it in the validator's tests and in editors. It does not cover the cross-field rules in `SPEC.md`; those need code. |
| `books/*.json` | The three sample books: Tao Te Ching (ch. 1, 8), Analects (1.1–1.3), I Ching (hexagram 1). | The content for version 1. Copy them into the app's books folder. Leave these copies alone: the golden files are tied to them. |
| `fixtures/golden/*.golden.json` | For every line of every book above and of the edge-case book: its characters, pinyin, spans, the ladder for each character, and its parts list. | Expected output for the core logic. Write the tests that compare against these before you write the logic. |
| `fixtures/edge/edge.json` | A made-up book of awkward cases: a one-character line, overlapping repeats, a character outside the Basic Multilingual Plane, a note that runs across a comma, a line with no pinyin, quotes, a mixed hexagram. | Valid input. Its golden file is in `fixtures/golden/`. |
| `fixtures/invalid/*.json` | One broken book per kind of problem, and one with ten problems. | Each must be reported as `expected-errors.json` says. |
| `fixtures/invalid/expected-errors.json` | For each broken file: the exact messages, in order, and whether the book still opens. | For `not-json.json` only the start of the message is fixed (`This file is not valid JSON: `); the rest is the JSON parser's own wording. |

## Where the golden files came from

They were produced by running the MVP's own code over these books, so they record what the MVP does, including the edge cases. They are the definition of "behaves like the MVP" for everything under the surface.

Reading a golden file:

```json
{
  "characters": "道可道非常道",
  "pinyin": ["dào", "kě", "dào", "fēi", "cháng", "dào"],
  "spans": [
    { "s": 0, "e": 1, "text": "道", "level": "char", "from": "note", "gloss": "way, path; the Way", "note": "…" }
  ],
  "ladders": [
    [
      { "level": "char", "s": 0, "e": 1, "text": "道" },
      { "level": "phrase", "s": 0, "e": 3, "text": "道可道" },
      { "level": "line", "s": 0, "e": 6, "text": "道可道非常道" }
    ]
  ],
  "parts": ["道可道@0", "可道@1", "非常道@3", "常道@4"]
}
```

- Positions count Chinese characters only, from 0. `s` is the first character, `e` is one past the last.
- `spans` are listed by start, then end. Their order carries no meaning. `from` says whether a span came from a line `note` or the book `glossary`.
- `ladders[i]` is the ladder for character `i`, narrowest first. Order matters. `"bare": true` marks a character with no note of its own.
- `parts` is the order of the parts list in the whole-line view, as `text@start`.

If you find a case where the golden output looks like a bug in the MVP, do not change the golden file and do not quietly match the bug. Write it up in `NOTES.md` and ask.
