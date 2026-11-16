import type { Instant, ISODate } from './time';

/** A reader: the User or an Other_Reader. */
export type ReaderId = string;
/** A book on someone's Paper_Shelf. */
export type PaperBookId = string;
export type RequestId = string;
export type SwapId = string;

/**
 * What the Exchange_Rules need to know of a paper book. `PaperBook` (task 4.1) carries
 * these fields and more; the rules keep every other field as it is.
 */
export interface ExchangeBook {
  id: PaperBookId;
  owner: ReaderId;
  openToSwap: boolean;
}

/** An open request from `from` for `book`, which `to` owns (Requirement 58). */
export interface SwapRequest {
  id: RequestId;
  from: ReaderId;
  to: ReaderId;
  book: PaperBookId;
  madeAt: Instant;
}

export interface PublicPlace {
  name: string;
  street: string;
  type: 'café' | 'library' | 'bookshop' | 'museum';
}

export interface MeetUp {
  day: ISODate;
  time: string;
  place: PublicPlace;
}

export type SwapStatus = 'open' | 'done' | 'lapsed' | 'called_off';

/**
 * An agreed Swap (Requirement 59). Member `a` gives `bookA` and member `b` gives `bookB`.
 * The rules make `a` the member who was asked (the request's `to`) and `b` the requester.
 * `handover.a` is true once `bookA` has changed hands, `handover.b` once `bookB` has.
 */
export interface Swap {
  id: SwapId;
  no: string;
  a: ReaderId;
  b: ReaderId;
  bookA: PaperBookId;
  bookB: PaperBookId;
  agreedAt: Instant;
  meetUp?: MeetUp;
  handover: { a: boolean; b: boolean };
  state: SwapStatus;
  /** When the second handover was recorded; the swap chat closes a week later (60.18). */
  doneAt?: Instant;
}

/** Everything the Exchange_Rules decide on. */
export interface ExchangeState<B extends ExchangeBook = ExchangeBook> {
  /** Every Paper_Shelf book, of every member. */
  books: readonly B[];
  /** Open Swap_Requests only: answered, withdrawn and lapsed ones are removed. */
  requests: readonly SwapRequest[];
  swaps: readonly Swap[];
  /** Friendships, each pair once in either order. */
  friends: readonly (readonly [ReaderId, ReaderId])[];
  /** The members of each club. */
  clubs: readonly (readonly ReaderId[])[];
}
