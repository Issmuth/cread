import type {
  HandoverWho,
  NewPaperBook,
  PaperBook,
  PaperBookId,
  PaperBookUpdate,
  PaperShelfOwner,
  ReaderId,
  RequestId,
  Swap,
  SwapAnswer,
  SwapId,
  SwapRequest,
  SwapRequestView,
  TheirShelf,
} from '@/domain';

/** Paper_Shelves, Swap_Requests and handovers under the Exchange_Rules (Requirements 56 to 59, 63.7). */
export interface ExchangeRepo {
  /** The User's Paper_Shelf (56.1). */
  myShelf(): Promise<PaperBook[]>;
  /** "Put it on my shelf" from the Add_Paper_Screen or the Add_Own_Screen (57.5, 57.10). */
  addPaperBook(book: NewPaperBook): Promise<PaperBook>;
  /** The Own_Book_Sheet's condition and "Open to swap" (56.3). Rejects `not_found` for a book not the User's. */
  updatePaperBook(id: PaperBookId, update: PaperBookUpdate): Promise<PaperBook>;
  /** "Remove from my shelf" (56.4). Rejects `conflict` while the book is in a Swap. */
  removePaperBook(id: PaperBookId): Promise<void>;
  /** Friends and club members with a Paper_Shelf the User may browse (56.9). */
  shelvesToBrowse(): Promise<PaperShelfOwner[]>;
  /** A member's Paper_Shelf (58.1). Rejects `not_found` unless the member is a friend or shares a club (56.9). */
  theirShelf(ownerId: ReaderId): Promise<TheirShelf>;
  /** Open Swap_Requests to the User (56.6). */
  incoming(): Promise<SwapRequestView[]>;
  /** The User's own open Swap_Requests (56.6, 58.6). */
  outgoing(): Promise<SwapRequestView[]>;
  /** The Swap_Offer_Screen's request (59.1). Rejects `not_found` once it is no longer open. */
  getRequest(id: RequestId): Promise<SwapRequestView>;
  /**
   * "Ask for this book", replacing an open request to the same owner with a fresh 7-day period (58.5).
   * Rejects `limit_reached` at 3 open requests (58.7) and `conflict` for a book not open to swap, not
   * shown, or not on the shelf of a friend or club member (58.11, 63.7).
   */
  ask(ownerId: ReaderId, bookId: PaperBookId): Promise<SwapRequest>;
  /** "Withdraw" (56.7). Rejects `not_found` for a request that is not open. */
  withdraw(id: RequestId): Promise<void>;
  /**
   * "Agree to the swap" resolves with the new Swap (59.3); "Decline" resolves with null (59.4).
   * Rejects `not_found` for a request that is not open and `conflict` for a picked book that cannot be swapped.
   */
  answer(id: RequestId, answer: SwapAnswer): Promise<Swap | null>;
  /** "I have it" or "I gave it" (59.10); the second handover moves both books (59.11). */
  recordHandover(swapId: SwapId, who: HandoverWho): Promise<Swap>;
}
