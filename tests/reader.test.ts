import { describe, expect, test } from 'vitest';
import { Book } from '../src/core/book.ts';
import { keyAction } from '../src/core/keys.ts';
import { DEFAULTS, readPrefs } from '../src/core/prefs.ts';
import { chapterOf, reduce, selectedIn, start, type Action, type Reader } from '../src/core/reader.ts';
import { addressOf, listingOf } from '../src/core/shelf.ts';
import { goodBook, present, readText } from './support.ts';

const books = ['daodejing', 'lunyu', 'yijing'].map((id) => goodBook(`judou-kit/books/${id}.json`));
const listings = books.map(listingOf);
const [daodejing, lunyu] = [present(books[0]), present(books[1])];

const opening = (options: Partial<Parameters<typeof start>[0]> = {}) =>
  start({ listings, address: '', prefs: DEFAULTS, wide: false, ...options });

const act = (reader: Reader, ...actions: Action[]) => actions.reduce(reduce, reader);
const loaded = (reader: Reader) => act(reader, ...books.map((book) => ({ type: 'bookLoaded', id: book.id, book }) as const));
const addressIn = ({ shelf, place }: Reader) => addressOf(shelf, place);
const press = (reader: Reader, ...keys: string[]) =>
  keys.reduce((now, key) => {
    const action = keyAction(now, key);
    return action === undefined ? now : reduce(now, action);
  }, reader);

const tap = (character: number, line = 0): Action => ({ type: 'tapCharacter', line, character });
const active = (reader: Reader) => selectedIn(reader)?.active.level;

describe('opening', () => {
  test('without an address, on the first chapter', () => {
    expect(addressIn(opening())).toBe('daodejing-1');
  });

  test('at an address, on that chapter', () => {
    expect(addressIn(opening({ address: 'lunyu-1' }))).toBe('lunyu-1');
  });

  test('at an address that leads nowhere, on the first chapter', () => {
    expect(addressIn(opening({ address: 'nothing-9' }))).toBe('daodejing-1');
  });

  test('for someone new with the panel in view, with the first character selected', () => {
    const reader = loaded(opening({ wide: true }));
    expect(selectedIn(reader)).toMatchObject({ line: { number: 1 }, anchor: 0, active: { level: 'char' } });
    expect(reader.prefs.tipSeen).toBe(false);
  });

  test.each([
    ['on a phone', {}],
    ['at an address', { wide: true, address: 'daodejing-1' }],
    ['once something has been selected before', { wide: true, prefs: { ...DEFAULTS, tipSeen: true } }],
  ])('%s, with nothing selected', (_when, options) => {
    expect(selectedIn(loaded(opening(options)))).toBeUndefined();
  });
});

describe('books', () => {
  test('are closed until they are loaded', () => {
    expect(chapterOf(opening())).toBeUndefined();
    expect(chapterOf(act(opening(), { type: 'bookLoaded', id: 'daodejing', book: daodejing }))).toBe(daodejing.chapters[0]);
  });

  test('that fail are tried again on the next visit', () => {
    const failed = act(opening(), { type: 'bookFailed', id: 'daodejing' });
    expect(failed.shelf[0]?.status).toBe('failed');
    expect(act(failed, { type: 'goTo', place: failed.place }).shelf[0]?.status).toBe('waiting');
  });

  test('that are not what the index promised count as failed', () => {
    expect(act(opening(), { type: 'bookLoaded', id: 'daodejing', book: lunyu }).shelf[0]?.status).toBe('failed');
    const atEight = opening({ address: 'daodejing-8' });
    const short = present(Book.read(daodejing.chapterFile(0)).book);
    expect(act(atEight, { type: 'bookLoaded', id: 'daodejing', book: short }).shelf[0]?.status).toBe('failed');
  });
});

describe('moving between chapters', () => {
  const next: Action = { type: 'step', by: 1 };
  const previous: Action = { type: 'step', by: -1 };

  test('goes on from a book’s last chapter to the next book’s first', () => {
    expect(addressIn(act(opening(), next))).toBe('daodejing-8');
    expect(addressIn(act(opening(), next, next))).toBe('lunyu-1');
    expect(addressIn(act(opening(), next, next, previous))).toBe('daodejing-8');
  });

  test('stops at the two ends of the library', () => {
    expect(act(opening(), previous)).toEqual(opening());
    const last = opening({ address: 'yijing-1' });
    expect(act(last, next)).toEqual(last);
  });

  test('clears the selection and starts a fresh page', () => {
    const before = act(loaded(opening()), tap(2));
    const after = act(before, next);
    expect(selectedIn(after)).toBeUndefined();
    expect(after.visit).toBe(before.visit + 1);
  });

  test('by address keeps everything when the chapter is already open', () => {
    const reader = act(loaded(opening()), tap(2));
    expect(act(reader, { type: 'arrive', address: 'daodejing-1' })).toBe(reader);
    expect(act(reader, { type: 'arrive', address: 'nothing' })).toBe(reader);
    expect(addressIn(act(reader, { type: 'arrive', address: 'yijing-1' }))).toBe('yijing-1');
  });

  test('back to the bare address returns to the first chapter', () => {
    expect(addressIn(act(opening(), next, { type: 'arrive', address: '' }))).toBe('daodejing-1');
  });
});

describe('keys', () => {
  const reader = loaded(opening());

  test('with a character selected: move, widen, narrow, clear', () => {
    const selected = act(reader, tap(2));
    expect(selectedIn(press(selected, 'ArrowRight'))?.anchor).toBe(3);
    expect(selectedIn(press(selected, 'ArrowLeft'))?.anchor).toBe(1);
    expect(active(press(selected, 'ArrowUp'))).toBe('word');
    expect(active(press(selected, 'ArrowUp', 'ArrowUp', 'ArrowDown'))).toBe('word');
    expect(active(press(selected, 'ArrowUp', 'ArrowUp', 'ArrowUp', 'ArrowUp'))).toBe('line');
    expect(selectedIn(press(selected, 'Escape'))).toBeUndefined();
  });

  test('with nothing selected: previous and next chapter', () => {
    expect(addressIn(press(reader, 'ArrowRight'))).toBe('daodejing-8');
    expect(addressIn(press(reader, 'ArrowRight', 'ArrowLeft'))).toBe('daodejing-1');
    expect(keyAction(reader, 'ArrowUp')).toBeUndefined();
    expect(keyAction(reader, 'Escape')).toBeUndefined();
  });

  test('with a whole line selected: only Esc', () => {
    const line = act(reader, { type: 'tapLineNumber', line: 0 });
    expect(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].map((key) => keyAction(line, key))).toEqual(
      Array.from({ length: 4 }, () => undefined),
    );
    expect(selectedIn(press(line, 'Escape'))).toBeUndefined();
  });

  test('do nothing while a card is open', () => {
    const card = act(reader, tap(2), { type: 'openCard', card: 'library' });
    expect(['Escape', 'ArrowLeft', 'ArrowUp'].map((key) => keyAction(card, key))).toEqual([undefined, undefined, undefined]);
  });

  test('leave every other key to the browser', () => {
    expect(keyAction(reader, 'a')).toBeUndefined();
  });
});

describe('display settings', () => {
  test('change without losing the selection', () => {
    const before = act(loaded(opening()), tap(2), tap(2));
    const after = act(before, { type: 'toggle', display: 'simplified' });
    expect(after.prefs.simplified).toBe(true);
    expect(after.selection).toBe(before.selection);
    expect(after.visit).toBe(before.visit);
  });

  test('the first selection puts the tip away for good, and clearing it does not bring the tip back', () => {
    expect(act(loaded(opening()), tap(0), { type: 'clearSelection' }).prefs.tipSeen).toBe(true);
  });

  test('are read back as they were saved', () => {
    const prefs = { pinyin: false, punctuation: false, translation: true, simplified: true, tipSeen: true };
    expect(readPrefs(JSON.stringify(prefs))).toEqual(prefs);
  });

  test.each([null, '', 'nonsense', '[]', 'null', '{"pinyin":"no"}'])('fall back to the defaults from %j', (saved) => {
    expect(readPrefs(saved)).toEqual(DEFAULTS);
  });
});

describe('opening a book file', () => {
  const open = (path: string): Action => ({ type: 'fileOpened', checked: Book.read(readText(path)) });
  const library = act(loaded(opening()), { type: 'openCard', card: 'library' });

  test('adds a good book at the end, opens its first chapter and closes the card', () => {
    const reader = act(library, open('judou-kit/fixtures/edge/edge.json'));
    expect(addressIn(reader)).toBe('edge-a');
    expect(reader.shelf).toHaveLength(4);
    expect(reader.card).toBeUndefined();
  });

  test('replaces a book with the same id', () => {
    const file = { type: 'fileOpened', checked: Book.read(daodejing.chapterFile(1)) } as const;
    const reader = act(library, file);
    expect(reader.shelf).toHaveLength(3);
    expect(reader.place).toEqual({ book: 0, chapter: 0 });
    expect(chapterOf(reader)?.id).toBe('8');
  });

  test('is not undone when the served book arrives late', () => {
    const file = { type: 'fileOpened', checked: Book.read(daodejing.chapterFile(1)) } as const;
    const reader = act(opening(), file, { type: 'bookLoaded', id: 'daodejing', book: daodejing });
    expect(chapterOf(reader)?.id).toBe('8');
  });

  test('with problems opens the book and keeps the card, to read them', () => {
    const reader = act(library, open('judou-kit/fixtures/invalid/many-errors.json'));
    expect(addressIn(reader)).toBe('x-1');
    expect(reader.card).toBe('library');
    expect(reader.fileProblems).toHaveLength(10);
    expect(act(reader, { type: 'openCard', card: 'library' }).fileProblems).toEqual([]);
  });

  test('that cannot be shown changes nothing but the problems', () => {
    const reader = act(library, open('judou-kit/fixtures/invalid/no-chapters.json'));
    expect(reader).toEqual({ ...library, fileProblems: ['This is not a Judou book: it needs a "chapters" list.'] });
  });

  test.each(['bad-book-id', 'bad-chapter-id'])('with an id that breaks the rules still gets an address: %s', (name) => {
    const reader = act(library, open(`judou-kit/fixtures/invalid/${name}.json`));
    const address = addressIn(reader);
    expect(new URL(`#${address}`, 'http://x/').hash).toBe(`#${address}`);
    expect(act(reader, { type: 'step', by: -1 }, { type: 'arrive', address }).place).toEqual(reader.place);
  });
});

test('a card that closes late does not close the one opened after it', () => {
  const format = act(opening(), { type: 'openCard', card: 'library' }, { type: 'openCard', card: 'format' });
  expect(act(format, { type: 'cardClosed', card: 'library' }).card).toBe('format');
  expect(act(format, { type: 'cardClosed', card: 'format' }).card).toBeUndefined();
});
