/**
 * Exchange_Rules (Requirements 58 and 59): Swap_Requests and Swaps.
 *
 * A member may have 3 requests out at a time and 1 to any one other member. A request is
 * open for 7 days; it frees its place when it is answered, withdrawn or lapses (the
 * `asked` map and `LIMIT` of `app.js`). An agreed Swap with no handover 7 days after it was
 * agreed lapses and leaves both books with their owners.
 *
 * Pure: every step takes the Mock_Clock's time. Each step first lapses whatever is 7 days
 * old at `now`, so the state it returns, refused or not, satisfies `holds(state, now)`.
 * Refusals are typed results; the Repository_Layer maps them to `RepoError` codes.
 */
import type {
    ExchangeBook,
    ExchangeState,
    PaperBookId,
    ReaderId,
    RequestId,
    Swap,
    SwapId,
    SwapRequest,
} from '../domain/exchange';
import type { Instant } from '../domain/time';

/** Open Swap_Requests a member may have at a time (58.7). */
export const REQUEST_LIMIT = 3;
/** A Swap_Request lapses, and an untouched Swap lapses, 7 days on (58.9, 59.12). */
export const LAPSE_MS = 7 * 86_400_000;
const DAY_MS = 86_400_000;

export type ExchangeAction =
  | { type: 'ask'; id: RequestId; from: ReaderId; book: PaperBookId }
  | { type: 'withdraw'; id: RequestId; by: ReaderId }
  | { type: 'answer'; id: RequestId; by: ReaderId; accept: false }
  | {
      type: 'answer';
      id: RequestId;
      by: ReaderId;
      accept: true;
      /** The requester's book picked in return (59.2). */
      picked: PaperBookId;
      swapId: SwapId;
      no: string;
    }
  /** `giver` is the member whose book has changed hands ("I gave it" / "I have it", 59.10). */
  | { type: 'handover'; swapId: SwapId; giver: ReaderId }
  | { type: 'tick' };

/** Events for the Mock_Backend, which turns `request_lapsed` into an inbox item (58.13). */
export type ExchangeEvent =
  | { type: 'request_lapsed'; request: SwapRequest; at: Instant }
  | { type: 'swap_lapsed'; swap: Swap; at: Instant };

export type AskRefusal =
  | 'duplicate_id'
  | 'unknown_book'
  | 'own_book'
  | 'closed_to_swaps'
  | 'not_connected'
  | 'already_asked'
  | 'limit_reached';
export type WithdrawRefusal = 'unknown_request' | 'not_yours';
export type AnswerRefusal =
  | 'unknown_request'
  | 'not_yours'
  | 'duplicate_id'
  | 'book_unavailable'
  | 'unknown_book'
  | 'not_theirs'
  | 'closed_to_swaps'
  | 'book_in_swap';
export type HandoverRefusal = 'unknown_swap' | 'swap_closed' | 'not_in_swap';
export type ExchangeRefusal = AskRefusal | WithdrawRefusal | AnswerRefusal | HandoverRefusal;

/**
 * A step's outcome. A refused step returns its reason with the state after the clock
 * step only (lapses applied, the action itself not).
 */
export type ExchangeResult<B extends ExchangeBook, R extends string = ExchangeRefusal> =
  | { ok: true; state: ExchangeState<B>; events: ExchangeEvent[] }
  | { ok: false; reason: R; state: ExchangeState<B>; events: ExchangeEvent[] };

type Step<B extends ExchangeBook, R extends string> =
  | { ok: true; state: ExchangeState<B> }
  | { ok: false; reason: R };

// ---------------------------------------------------------------- queries

/** Friends, or members of a club the two share (58.11). */
export function connected(state: ExchangeState<ExchangeBook>, x: ReaderId, y: ReaderId): boolean {
  if (x === y) return false;
  const friends = state.friends.some(([p, q]) => (p === x && q === y) || (p === y && q === x));
  return friends || state.clubs.some((club) => club.includes(x) && club.includes(y));
}

export function openRequestsFrom(
  state: ExchangeState<ExchangeBook>,
  member: ReaderId
): SwapRequest[] {
  return state.requests.filter((r) => r.from === member);
}

/** Places left of the member's 3 (the pips and "{n} of 3 requests out", 58.6). */
export function requestsLeft(state: ExchangeState<ExchangeBook>, member: ReaderId): number {
  return Math.max(0, REQUEST_LIMIT - openRequestsFrom(state, member).length);
}

/** Whole days, rounded up, before something made at `madeAt` lapses ("{d} days left"). */
export function daysLeft(madeAt: Instant, now: Instant): number {
  return Math.max(0, Math.ceil((madeAt + LAPSE_MS - now) / DAY_MS));
}

function isOld(madeAt: Instant, now: Instant): boolean {
  return now - madeAt >= LAPSE_MS;
}

// ---------------------------------------------------------------- invariant

export type InvariantBreach =
  | { kind: 'too_many'; member: ReaderId; count: number }
  | { kind: 'two_to_one'; from: ReaderId; to: ReaderId }
  | { kind: 'too_old'; request: SwapRequest };

/**
 * Breaches of 58.12 at `now`: more than 3 open requests from a member, more than 1 from
 * a member to any one other member, or a request 7 days old or older.
 */
export function invariant(state: ExchangeState<ExchangeBook>, now: Instant): InvariantBreach[] {
  const breaches: InvariantBreach[] = [];
  const perMember = new Map<ReaderId, number>();
  const pairs = new Set<string>();
  const reported = new Set<string>();
  for (const r of state.requests) {
    perMember.set(r.from, (perMember.get(r.from) ?? 0) + 1);
    const pair = JSON.stringify([r.from, r.to]);
    if (pairs.has(pair) && !reported.has(pair)) {
      breaches.push({ kind: 'two_to_one', from: r.from, to: r.to });
      reported.add(pair);
    }
    pairs.add(pair);
    if (isOld(r.madeAt, now)) breaches.push({ kind: 'too_old', request: r });
  }
  for (const [member, count] of perMember) {
    if (count > REQUEST_LIMIT) breaches.push({ kind: 'too_many', member, count });
  }
  return breaches;
}

export function holds(state: ExchangeState<ExchangeBook>, now: Instant): boolean {
  return invariant(state, now).length === 0;
}

// ---------------------------------------------------------------- steps

/**
 * The clock step (58.9, 59.12): lapses every request 7 days old and every open Swap with
 * no handover 7 days after it was agreed, with one event each, stamped at the lapse moment.
 * Returns the same state object when nothing lapses.
 */
export function tick<B extends ExchangeBook>(
  state: ExchangeState<B>,
  now: Instant
): { state: ExchangeState<B>; events: ExchangeEvent[] } {
  const events: ExchangeEvent[] = [];
  const requests = state.requests.filter((request) => {
    if (!isOld(request.madeAt, now)) return true;
    events.push({ type: 'request_lapsed', request, at: request.madeAt + LAPSE_MS });
    return false;
  });
  let swapsChanged = false;
  const swaps = state.swaps.map((swap) => {
    const untouched = swap.state === 'open' && !swap.handover.a && !swap.handover.b;
    if (!untouched || !isOld(swap.agreedAt, now)) return swap;
    const lapsed: Swap = { ...swap, state: 'lapsed' };
    events.push({ type: 'swap_lapsed', swap: lapsed, at: swap.agreedAt + LAPSE_MS });
    swapsChanged = true;
    return lapsed;
  });
  if (events.length === 0) return { state, events };
  return {
    state: {
      ...state,
      requests: requests.length === state.requests.length ? state.requests : requests,
      swaps: swapsChanged ? swaps : state.swaps,
    },
    events,
  };
}

function askStep<B extends ExchangeBook>(
  state: ExchangeState<B>,
  a: { id: RequestId; from: ReaderId; book: PaperBookId },
  now: Instant
): Step<B, AskRefusal> {
  if (state.requests.some((r) => r.id === a.id)) return { ok: false, reason: 'duplicate_id' };
  const book = state.books.find((b) => b.id === a.book);
  if (!book) return { ok: false, reason: 'unknown_book' };
  if (book.owner === a.from) return { ok: false, reason: 'own_book' };
  if (!book.openToSwap) return { ok: false, reason: 'closed_to_swaps' };
  if (!connected(state, a.from, book.owner)) return { ok: false, reason: 'not_connected' };

  const request: SwapRequest = { id: a.id, from: a.from, to: book.owner, book: book.id, madeAt: now };
  const existing = state.requests.find((r) => r.from === a.from && r.to === book.owner);
  if (existing) {
    if (existing.book === book.id) return { ok: false, reason: 'already_asked' };
    // "Ask for this one instead" (58.5): the new book, with a new 7-day period.
    return {
      ok: true,
      state: { ...state, requests: state.requests.map((r) => (r === existing ? request : r)) },
    };
  }
  if (requestsLeft(state, a.from) === 0) return { ok: false, reason: 'limit_reached' };
  return { ok: true, state: { ...state, requests: [...state.requests, request] } };
}

function withdrawStep<B extends ExchangeBook>(
  state: ExchangeState<B>,
  a: { id: RequestId; by: ReaderId }
): Step<B, WithdrawRefusal> {
  const request = state.requests.find((r) => r.id === a.id);
  if (!request) return { ok: false, reason: 'unknown_request' };
  if (request.from !== a.by) return { ok: false, reason: 'not_yours' };
  return { ok: true, state: { ...state, requests: state.requests.filter((r) => r !== request) } };
}

function inOpenSwap(state: ExchangeState<ExchangeBook>, book: PaperBookId): boolean {
  return state.swaps.some((s) => s.state === 'open' && (s.bookA === book || s.bookB === book));
}

function answerStep<B extends ExchangeBook>(
  state: ExchangeState<B>,
  a: Extract<ExchangeAction, { type: 'answer' }>,
  now: Instant
): Step<B, AnswerRefusal> {
  const request = state.requests.find((r) => r.id === a.id);
  if (!request) return { ok: false, reason: 'unknown_request' };
  if (request.to !== a.by) return { ok: false, reason: 'not_yours' };
  const requests = state.requests.filter((r) => r !== request);
  if (!a.accept) return { ok: true, state: { ...state, requests } };

  if (state.swaps.some((s) => s.id === a.swapId)) return { ok: false, reason: 'duplicate_id' };
  const asked = state.books.find((b) => b.id === request.book);
  if (!asked || asked.owner !== request.to) return { ok: false, reason: 'book_unavailable' };
  const picked = state.books.find((b) => b.id === a.picked);
  if (!picked) return { ok: false, reason: 'unknown_book' };
  if (picked.owner !== request.from) return { ok: false, reason: 'not_theirs' };
  if (!picked.openToSwap) return { ok: false, reason: 'closed_to_swaps' };
  if (inOpenSwap(state, asked.id) || inOpenSwap(state, picked.id)) {
    return { ok: false, reason: 'book_in_swap' };
  }

  const swap: Swap = {
    id: a.swapId,
    no: a.no,
    a: request.to,
    b: request.from,
    bookA: asked.id,
    bookB: picked.id,
    agreedAt: now,
    handover: { a: false, b: false },
    state: 'open',
  };
  return { ok: true, state: { ...state, requests, swaps: [...state.swaps, swap] } };
}

function handoverStep<B extends ExchangeBook>(
  state: ExchangeState<B>,
  a: { swapId: SwapId; giver: ReaderId },
  now: Instant
): Step<B, HandoverRefusal> {
  const swap = state.swaps.find((s) => s.id === a.swapId);
  if (!swap) return { ok: false, reason: 'unknown_swap' };
  if (swap.state !== 'open') return { ok: false, reason: 'swap_closed' };
  if (a.giver !== swap.a && a.giver !== swap.b) return { ok: false, reason: 'not_in_swap' };

  const side = a.giver === swap.a ? 'a' : 'b';
  if (swap.handover[side]) return { ok: true, state };
  const hands = side === 'a' ? { ...swap.handover, a: true } : { ...swap.handover, b: true };
  const done = hands.a && hands.b;
  const next: Swap = done
    ? { ...swap, handover: hands, state: 'done', doneAt: now }
    : { ...swap, handover: hands };
  const swaps = state.swaps.map((s) => (s === swap ? next : s));
  if (!done) return { ok: true, state: { ...state, swaps } };

  // Both books changed hands (59.11): each goes to the other member, closed to swaps.
  const books = state.books.map((book): B => {
    if (book.id === swap.bookA) return { ...book, owner: swap.b, openToSwap: false };
    if (book.id === swap.bookB) return { ...book, owner: swap.a, openToSwap: false };
    return book;
  });
  return { ok: true, state: { ...state, books, swaps } };
}

/**
 * The Exchange_Rules reducer: the clock step at `now`, then the action.
 * `tick` is the clock step alone.
 */
export function apply<B extends ExchangeBook>(
  state: ExchangeState<B>,
  action: ExchangeAction,
  now: Instant
): ExchangeResult<B> {
  const clock = tick(state, now);
  const step = run(clock.state, action, now);
  return step.ok
    ? { ok: true, state: step.state, events: clock.events }
    : { ok: false, reason: step.reason, state: clock.state, events: clock.events };
}

function run<B extends ExchangeBook>(
  state: ExchangeState<B>,
  action: ExchangeAction,
  now: Instant
): Step<B, ExchangeRefusal> {
  switch (action.type) {
    case 'ask':
      return askStep(state, action, now);
    case 'withdraw':
      return withdrawStep(state, action);
    case 'answer':
      return answerStep(state, action, now);
    case 'handover':
      return handoverStep(state, action, now);
    case 'tick':
      return { ok: true, state };
  }
}

/** Shorthands for one action each, with the clock step first. */
export function ask<B extends ExchangeBook>(
  state: ExchangeState<B>,
  a: Omit<Extract<ExchangeAction, { type: 'ask' }>, 'type'>,
  now: Instant
): ExchangeResult<B> {
  return apply(state, { type: 'ask', ...a }, now);
}

export function withdraw<B extends ExchangeBook>(
  state: ExchangeState<B>,
  a: Omit<Extract<ExchangeAction, { type: 'withdraw' }>, 'type'>,
  now: Instant
): ExchangeResult<B> {
  return apply(state, { type: 'withdraw', ...a }, now);
}

export function answer<B extends ExchangeBook>(
  state: ExchangeState<B>,
  a: Extract<ExchangeAction, { type: 'answer' }>,
  now: Instant
): ExchangeResult<B> {
  return apply(state, a, now);
}

export function handover<B extends ExchangeBook>(
  state: ExchangeState<B>,
  a: Omit<Extract<ExchangeAction, { type: 'handover' }>, 'type'>,
  now: Instant
): ExchangeResult<B> {
  return apply(state, { type: 'handover', ...a }, now);
}
