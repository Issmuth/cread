/** Paper_Shelves and swaps as screens use them (Requirements 56 to 59). The swap rules' types are in `exchange.ts`. */
import type { CoverRef, SpineSpec } from './books';
import type { BookId } from './bundledBook';
import type { Hex } from './common';
import type { ExchangeBook, PaperBookId, Swap, SwapRequest } from './exchange';
import type { ReaderSummary } from './readers';
import type { ISODate } from './time';

/** The Condition segmented control (56.2). */
export type PaperCondition = 'Good' | 'Worn' | 'Well loved';
export const PAPER_CONDITIONS: readonly PaperCondition[] = ['Good', 'Worn', 'Well loved'];

/** A physical book on a member's Paper_Shelf. */
export interface PaperBook extends ExchangeBook {
  catalogueId?: BookId;
  title: string;
  author: string;
  year?: number;
  condition: PaperCondition;
  edition?: string;
  spine: SpineSpec;
  cover?: CoverRef;
  addedOn: ISODate;
}

/** Put on the shelf from the Add_Paper_Screen (57.5) or the Add_Own_Screen (57.10). */
export interface NewPaperBook {
  catalogueId?: BookId;
  title: string;
  author: string;
  condition: PaperCondition;
  edition?: string;
  openToSwap: boolean;
  /** The 240 × 360 cover crop of an own book (57.8). */
  coverUri?: string;
  /** Spine colours from the Spine_Colourist, or the 57.9 defaults. */
  spineColours?: { cloth: Hex; title: Hex };
}

/** The Own_Book_Sheet changes (56.3). */
export interface PaperBookUpdate {
  condition?: PaperCondition;
  openToSwap?: boolean;
}

/** How a member is connected to the User; their shelf is visible only then (56.9). */
export type ShelfRelation = 'friend' | 'club';

/** The last part of a "Shelves to browse" row ("2 on your Up next", "wants your Dracula", "you asked for one"). */
export type PaperShelfTag =
  | { kind: 'onYourUpNext'; count: number }
  | { kind: 'asksForYours'; bookId: PaperBookId }
  | { kind: 'youAsked' };

/** A member whose Paper_Shelf the User may browse (56.9, 58.1). */
export interface PaperShelfOwner {
  reader: ReaderSummary;
  relation: ShelfRelation;
  onPaper: number;
  openToSwap: number;
  swapsDone: number;
  tag?: PaperShelfTag;
}

/** A member's Paper_Shelf as the Their_Shelf_Screen shows it (58.1). */
export interface TheirShelf {
  owner: PaperShelfOwner;
  books: PaperBook[];
}
/**
 * An open Swap_Request with the readers and the book it names, for the Exchange_Screen offers (56.6), the
 * Their_Shelf_Screen (58.4) and the Swap_Offer_Screen (59.1).
 */
export interface SwapRequestView {
  request: SwapRequest;
  from: ReaderSummary;
  to: ReaderSummary;
  book: PaperBook;
  /** The requester's note, shown on the Swap_Offer_Screen's scrap. */
  message?: string;
}
/** An agreed Swap from the User's side: the other member, the User's book and the book coming back (56.5, 59.5). */
export interface SwapView {
  swap: Swap;
  with: ReaderSummary;
  given: PaperBook;
  received: PaperBook;
}
/** Answering a Swap_Request on the Swap_Offer_Screen (59.3, 59.4). */
export type SwapAnswer = { accept: true; pickedBookId: PaperBookId } | { accept: false };

/** "I have it" (their book reached the User) and "I gave it" (the User's book changed hands), 59.10. */
export type HandoverWho = 'me' | 'them';
