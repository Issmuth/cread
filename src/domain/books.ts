/** Books, Spines, the catalogue and the User's shelves (Requirements 13, 14, 31 to 34). */
import type { BookId } from './bundledBook';
import type { Hex } from './common';
import type { ReaderSummary } from './readers';
import type { ISODate } from './time';

/** `b` in `BOOKS` (app.js): a Binding other than the default cloth with bands (14.2). */
export type SpineBinding = 'hubs' | 'calf' | 'gilt' | 'pb' | 'lat' | 'twin';

/** The Ornament stamped on a Spine: the star `a` by default, `b`, `c`, or `0` for none. */
export type SpineOrnament = 'a' | 'b' | 'c' | '0';

/** File type of a bundled cover (`x` in `BOOKS`; `jpg` when absent). */
export type CoverExt = 'jpg' | 'png';

/**
 * One entry of the Prototype's `BOOKS` table, keyed by its cover file: the words on the spine (`t`), the author's
 * surname (`a`), the standing width and height in pt (`w`, `h`), the Binding (`b`), the Ornament (`orn`), the cover
 * file type (`x`) and the spine's cloth and title colours (`c`). `lab` and `foil` override the label and foil
 * colours of `.spine` in app.css (`--lab`, `--foil`) where a book sets them.
 */
export interface BookMeta {
  key: BookId;
  t: string;
  a: string;
  w: number;
  h: number;
  b?: SpineBinding;
  lab?: Hex;
  foil?: Hex;
  orn?: Exclude<SpineOrnament, 'a'>;
  x?: CoverExt;
  c: readonly [cloth: Hex, title: Hex];
}

/** Everything a Spine needs to draw (14.1 to 14.6). */
export interface SpineSpec {
  w: number;
  h: number;
  title: string;
  cloth: Hex;
  titleColour: Hex;
  binding?: SpineBinding;
  orn?: SpineOrnament;
  lean?: boolean;
}

/** A cover: a bundled catalogue image, or a picture the User took or attached (57.8). */
export type CoverRef = { kind: 'catalogue'; key: BookId; ext: CoverExt } | { kind: 'photo'; uri: string };

/** A Catalogue_Book: `META` and `BOOKS` in app.js. It may or may not be a Bundled_Book. */
export interface CatalogueBook {
  id: BookId;
  title: string;
  author: string;
  /** The author's surname, used by the Author sort (32.6). */
  surname: string;
  year: number;
  /** Canonical_Pages, P. */
  pages: number;
  readMinutes: number;
  cover: CoverRef;
  spine: SpineSpec;
  bundled: boolean;
  description: string;
  /**
   * Chapters, where Seed_Data knows them for a book with no bundled text (the New_Club_Screen's
   * "Done in {ch} days", 53.4). A bundled book's chapters are its chapter headings.
   */
  chapters?: number;
}

export type ShelfName = 'reading' | 'finished' | 'upNext';

/** A book on the Finished shelf with its finish date (45.9). */
export interface FinishedBook {
  bookId: BookId;
  finishedOn: ISODate;
}

/** The User's three shelves (31.1). */
/** Cread's weekly featured shelf (UI review): the librarians' theme for the week and its books. */
export interface FeaturedShelf {
  /** One line naming the week's theme ("This week: voyages"). */
  theme: string;
  books: CatalogueBook[];
}

export interface Library {
  /** Most recently read first (27.6). */
  reading: BookId[];
  /** In finishing order, oldest first, as `CASE` in app.js. */
  finished: FinishedBook[];
  upNext: BookId[];
}

/** Where a book stands for the User, which picks the Book_Screen's state line and buttons (34.3 to 34.6). */
export type BookShelfState =
  | { kind: 'reading'; page: number }
  | { kind: 'finished'; finishedOn: ISODate }
  | { kind: 'upNext' }
  | { kind: 'catalogue' };

/** One ruled line of the "Borrowed before you" card (34.10). */
export interface BorrowRecord {
  reader: ReaderSummary;
  date: ISODate;
  outcome: { kind: 'finished'; days: number } | { kind: 'stopped'; page: number } | { kind: 'reading'; page: number };
}

export interface BookDetail {
  book: CatalogueBook;
  state: BookShelfState;
  /** Oldest first; empty when the Mock_Backend holds no borrow history. */
  borrowHistory: BorrowRecord[];
}

/** The six catalogue drawers, in Library_Screen order; their day and night names are copy (31.3). */
export type DrawerId = 'short' | 'gothic' | 'russian' | 'mystery' | 'adventure' | 'poetry';
export const DRAWER_IDS: readonly DrawerId[] = ['short', 'gothic', 'russian', 'mystery', 'adventure', 'poetry'];

/** One index card of a drawer (33.2). `bookId` is set when the book has a Book_Screen in the catalogue (33.3). */
export interface IndexCard {
  title: string;
  author: string;
  year: number;
  pages: number;
  readMinutes: number;
  checkpoints: number;
  bookId?: BookId;
}
