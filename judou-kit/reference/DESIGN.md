# The look

`mvp.html` is the source of truth for how Judou looks and feels. Open it in a browser at a phone size and at an iPad landscape size before you write any UI. This file names what is in it so you can rebuild it on purpose instead of by eye. Where this file and `mvp.html` disagree, `mvp.html` wins; tell the user about the difference.

## The idea

A thread-bound book. An indigo cover for the app's chrome, cool pale paper for the page, ink for the text. Cinnabar red is for punctuation only: the red brush marks a reader adds to an unpunctuated text. That is what 句讀 (jùdòu) means.

One column of text. Explanations never cover it: they sit in a sheet below the text on a phone and in a column beside it on an iPad in landscape.

## Colour

Use these as CSS custom properties with these names. Dark values apply under `prefers-color-scheme: dark` and under `:root[data-theme="dark"]`; `:root[data-theme="light"]` forces light.

| Token | Light | Dark | Used for |
|---|---|---|---|
| `--paper` | `#EFF1EC` | `#14161A` | page background, pager |
| `--panel` | `#F8F9F6` | `#1B1E23` | explanation panel, cards, tip |
| `--ink` | `#1A1D23` | `#E8E6DF` | text, heavy rules |
| `--ink-2` | `#5A616D` | `#9BA1AA` | pinyin, line numbers, translations, secondary text |
| `--rule` | `#C8CCC6` | `#30343C` | hairlines, quiet borders |
| `--cover` | `#23406C` | `#1B2A45` | top bar, top edge of cards |
| `--on-cover` | `#F1F3EE` | `#E8E6DF` | text and title slip on the bar |
| `--indigo` | `#23406C` | `#93B3E6` | the one accent: selection, focus, labels, links |
| `--wash` | `#D5DEEC` | `#27364F` | selected characters, active rung, pressed toggle |
| `--cinnabar` | `#C0361F` | `#F0694D` | punctuation marks; error text in the library |

No other colours. No shadows, no gradients (the broken hexagram line is the one exception), no icons beyond `▾ ‹ ›`.

## Type

| Role | Stack | Weights |
|---|---|---|
| Chinese, traditional (`--han`) | `"Noto Serif TC", "Songti TC", "Noto Serif CJK TC", "Source Han Serif TC", "PMingLiU", serif` | 500 text, 900 titles |
| Chinese, simplified (`--han-s`) | `"Noto Serif SC", "Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", "SimSun", serif` | 500, 900 |
| Latin and pinyin (`--latin`) | `"Gentium Book Plus", "Gentium Plus", "Charis SIL", "Iowan Old Style", "Palatino Linotype", Georgia, serif` | 400, 700, 400 italic |

Gentium is there because it draws pinyin tone marks well. The MVP loads all three from Google Fonts; keep the same families and the same fallbacks. Chinese text carries `lang="zh"`. When Simplified is on, every Chinese string switches to `--han-s`.

Sizes:

- Body 16px, line height 1.45.
- Text characters (`--hz`): `clamp(27px, 7.6vw, 32px)`, and 36px from 880px wide.
- Pinyin: 0.38em of the character, in a row half a character tall above it.
- Each character sits in a cell at least 1.42em wide so pinyin has room; 1.16em when pinyin is off.
- Punctuation: 0.56em wide; opening and closing quotes 0.66em, pushed toward the text they wrap.
- Chapter title: weight 900, `clamp(34px, 10vw, 46px)`, letter-spacing 0.06em.
- Small labels (levels, section heads): 11px, 700, uppercase, letter-spacing 0.1em, indigo.

## Layout

The app fills the viewport and never scrolls as a whole. The page and the panel each scroll inside their own area.

Phone and iPad portrait (under 880px), rows top to bottom:

1. cover bar
2. display toggles (scrolls sideways if it must)
3. page
4. explanation panel, only while something is selected; page and panel then share the height 54 : 46
5. pager, hidden while something is selected

iPad landscape and wider (880px and up): two columns, the page on the left and a 400px panel on the right, under a full-width cover bar. The panel is always there; with nothing selected it shows a short how-to. Toggles sit above the page and the pager below it, both in the left column.

The text column is at most 720px wide, centred.

## Pieces

- **Cover bar.** Indigo, with a dashed line 3px above its bottom edge: the binding thread. On the left the *title slip*, a paper-coloured label like the slip pasted on a book cover, holding the book title in Chinese (900), then `English title · chapter` and a small ▾. It is the button that opens the library. On the right, the name 句讀 with *Jùdòu* in small italics.
- **Toggles.** Pills with a hairline border. Pressed: indigo border, wash fill, ink text.
- **Chapter head.** Optional hexagram (six bars, 52px wide, 6px tall, 5px apart, bottom line drawn at the bottom), then the Chinese title, the English title and the italic summary.
- **Lines.** A list ruled like a printed page: 3px ink rule above and below the block, a hairline between lines. Each line is a 30px gutter with its number and then the text. The number is a button at least 44px tall.
- **Selection.** Selected characters get the wash, with 7px rounded corners at the two ends of the run only. Punctuation inside the run is washed too. The character you tapped keeps a 2px indigo underline so you can see where you are as the selection widens. The line's number turns indigo and bold.
- **Panel.** A header line with the reference (`book · chapter · line 3`) and a Close pill. Then the *ladder*: a vertical rail with a dot for each rung. Each rung is a bordered card with the level in small caps, the characters at 23px, their pinyin, and the gloss. The active rung is washed, its dot is filled, and only it shows the longer note.
- **Pager.** Previous, a position such as `2 of 2 in Tao Te Ching`, Next.
- **Cards** (library, file-format view). A sheet from the bottom on a phone with a 12px top radius; centred with a 6px radius from 600px wide. A 4px cover-coloured top edge. The backdrop is ink at 45%.

## Motion

One animation: the panel rises 10px and fades in over 0.18s when it opens on a phone. Nothing else moves. Under `prefers-reduced-motion: reduce` nothing moves at all.

## Touch and focus

Everything you can tap is a real `<button>`. Focus is a 2px indigo outline, 2px away, shown for keyboard focus only. Toggles and rungs use `aria-pressed`; the current chapter in the library uses `aria-current`. The panel is an `aria-live="polite"` region.
