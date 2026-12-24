import type { Book, Chapter, Checked } from './book.ts';
import type { Span } from './line.ts';
import type { Display, Prefs } from './prefs.ts';
import {
  choosePart,
  chooseRung,
  moveAlong,
  resolve,
  tapCharacter,
  tapLineNumber,
  widen,
  type Selected,
  type Selection,
} from './selection.ts';
import { FIRST, neighbour, placeAt, samePlace, shelve, type Listing, type Place, type Shelf } from './shelf.ts';

/** Everything the app knows. The page is drawn from this and nothing else. */
export interface Reader {
  readonly shelf: Shelf;
  readonly place: Place;
  /** Counts arrivals at a chapter. Each one starts at the top of a fresh page. */
  readonly visit: number;
  readonly selection: Selection | undefined;
  readonly card: Card | undefined;
  /** What was wrong with the last book file opened from the device. */
  readonly fileProblems: readonly string[];
  readonly prefs: Prefs;
}

export type Card = 'library' | 'format';

export type Action =
  | { readonly type: 'goTo'; readonly place: Place }
  | { readonly type: 'step'; readonly by: -1 | 1 }
  | { readonly type: 'arrive'; readonly address: string }
  | { readonly type: 'tapCharacter'; readonly line: number; readonly character: number }
  | { readonly type: 'tapLineNumber'; readonly line: number }
  | { readonly type: 'chooseRung'; readonly rung: number }
  | { readonly type: 'choosePart'; readonly part: Span }
  | { readonly type: 'moveAlong'; readonly by: -1 | 1 }
  | { readonly type: 'widen'; readonly by: -1 | 1 }
  | { readonly type: 'clearSelection' }
  | { readonly type: 'toggle'; readonly display: keyof Display }
  | { readonly type: 'openCard'; readonly card: Card }
  | { readonly type: 'cardClosed'; readonly card: Card }
  | { readonly type: 'bookLoaded'; readonly id: string; readonly book: Book }
  | { readonly type: 'bookFailed'; readonly id: string }
  | { readonly type: 'fileOpened'; readonly checked: Checked };

export interface Start {
  readonly listings: readonly Listing[];
  readonly address: string;
  readonly prefs: Prefs;
  /** Is the panel always on screen? */
  readonly wide: boolean;
}

/**
 * Opens the chapter at the address, or the first one. Someone new who opens on the first page, with the
 * panel in view, finds its first character selected, so that the panel shows what it is for.
 */
export function start({ listings, address, prefs, wide }: Start): Reader {
  const shelf = listings.map((book) => ({ status: 'waiting', book }) as const);
  const asked = address === '' ? undefined : placeAt(shelf, address);
  const showHow = asked === undefined && wide && !prefs.tipSeen;
  return {
    shelf,
    place: asked ?? FIRST,
    visit: 0,
    selection: showHow ? { kind: 'character', line: 0, character: 0, rung: 0 } : undefined,
    card: undefined,
    fileProblems: [],
    prefs,
  };
}

/** The chapter on the page, once its book is open. */
export function chapterOf({ shelf, place }: Reader): Chapter | undefined {
  const entry = shelf[place.book];
  return entry?.status === 'open' ? entry.book.chapters[place.chapter] : undefined;
}

export function selectedIn(reader: Reader): Selected | undefined {
  const chapter = chapterOf(reader);
  return chapter && resolve(chapter, reader.selection);
}

export function reduce(reader: Reader, action: Action): Reader {
  switch (action.type) {
    case 'goTo':
      return goTo(reader, action.place);
    case 'step':
      return goTo(reader, neighbour(reader.shelf, reader.place, action.by));
    case 'arrive': {
      const place = placeAt(reader.shelf, action.address);
      return place === undefined || samePlace(place, reader.place) ? reader : goTo(reader, place);
    }
    case 'tapCharacter':
      return select(reader, (chapter, selection) => tapCharacter(chapter, selection, action.line, action.character));
    case 'tapLineNumber':
      return select(reader, (_, selection) => tapLineNumber(selection, action.line));
    case 'chooseRung':
      return select(reader, (_, selection) => selection && chooseRung(selection, action.rung));
    case 'choosePart':
      return select(reader, (chapter, selection) => selection && choosePart(chapter, selection, action.part));
    case 'moveAlong':
      return select(reader, (chapter, selection) => selection && moveAlong(chapter, selection, action.by));
    case 'widen':
      return select(reader, (chapter, selection) => selection && widen(chapter, selection, action.by));
    case 'clearSelection':
      return { ...reader, selection: undefined };
    case 'toggle':
      return { ...reader, prefs: { ...reader.prefs, [action.display]: !reader.prefs[action.display] } };
    case 'openCard':
      return { ...reader, card: action.card, fileProblems: [] };
    case 'cardClosed':
      return reader.card === action.card ? { ...reader, card: undefined } : reader;
    case 'bookLoaded':
      return bookLoaded(reader, action.id, action.book);
    case 'bookFailed':
      return withStatus(reader, action.id, 'failed');
    case 'fileOpened':
      return fileOpened(reader, action.checked);
  }
}

function goTo(reader: Reader, place: Place | undefined): Reader {
  const entry = reader.shelf[place?.book ?? -1];
  if (place === undefined || entry === undefined) return reader;
  return { ...withStatus(reader, entry.book.id, 'waiting'), place, visit: reader.visit + 1, selection: undefined, card: undefined };
}

function select(
  reader: Reader,
  change: (chapter: Chapter, selection: Selection | undefined) => Selection | undefined,
): Reader {
  const chapter = chapterOf(reader);
  if (chapter === undefined) return reader;
  const selection = change(chapter, reader.selection);
  const tipSeen = reader.prefs.tipSeen || selection !== undefined;
  return { ...reader, selection, prefs: tipSeen === reader.prefs.tipSeen ? reader.prefs : { ...reader.prefs, tipSeen } };
}

/** Changes the status of a book that is not open. An open book stays as it is. */
function withStatus(reader: Reader, id: string, status: 'waiting' | 'failed'): Reader {
  const shelf = reader.shelf.map((entry) => (entry.book.id === id && entry.status !== 'open' ? { ...entry, status } : entry));
  return { ...reader, shelf };
}

/**
 * A book that arrives after the reader opened their own file with the same id does not replace it. One that
 * is not the book the index promised counts as failed.
 */
function bookLoaded(reader: Reader, id: string, book: Book): Reader {
  const index = reader.shelf.findIndex((entry) => entry.book.id === id);
  if (reader.shelf[index]?.status === 'open' || index === -1) return reader;
  const promised = book.id === id && (reader.place.book !== index || book.chapters[reader.place.chapter] !== undefined);
  if (!promised) return withStatus(reader, id, 'failed');
  return { ...reader, shelf: reader.shelf.with(index, { status: 'open', book }) };
}

/** A file good enough to show goes on the shelf and opens. The card stays while there are problems to read. */
function fileOpened(reader: Reader, { book, problems }: Checked): Reader {
  if (book === null) return { ...reader, fileProblems: problems };
  const { shelf, index } = shelve(reader.shelf, book);
  const opened = goTo({ ...reader, shelf }, { book: index, chapter: 0 });
  return { ...opened, fileProblems: problems, card: problems.length > 0 ? reader.card : undefined };
}

export interface Here {
  readonly book: Listing;
  readonly chapter: Listing['chapters'][number];
  readonly status: Shelf[number]['status'];
}

/** What the library knows about the chapter being read, open or not. */
export function here({ shelf, place }: Reader): Here {
  const entry = shelf[place.book];
  const chapter = entry?.book.chapters[place.chapter];
  if (entry === undefined || chapter === undefined) throw new Error('The reader is at a chapter that is not in the library.');
  return { book: entry.book, chapter, status: entry.status };
}
