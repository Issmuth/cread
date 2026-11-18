/**
 * The Exchange_Rules on the Mock_Backend's graph (58, 59, 63.7, 76.6).
 *
 * `rulesState` reads what the rules decide on: every Paper_Shelf book, the open Swap_Requests and
 * Swaps, the friendships and the club memberships, without the User's blocked readers. While
 * "Show my paper shelf" is off the User's books count as closed to swaps, so the rules refuse any
 * request for them (63.7); the stored setting of each book is kept.
 *
 * `settle` is the clock step: it lapses what is 7 days old (58.9, 59.12), turns each lapsed request
 * of the User's into an inbox item (58.13) and settles the swap chats (`chatSim.ts`). Repositories
 * call `settled` before reading or changing exchange data, so a refused call (whose change is
 * dropped) never loses a lapse.
 */
import type { ExchangeState, InboxItem, Instant, PaperBook, ReaderId } from '@/domain';
import { tick, type ExchangeEvent, type ExchangeRefusal, type ExchangeResult } from '@/engines/exchangeRules';
import { chatsDue, settleChats } from './chatSim';
import { fail, mutate, type MockContext } from './context';
import { readerSummary } from './derive';
import type { MockGraph } from './graph';
/** The members of each club, the User included in the User's clubs. */
function clubMembers(g: MockGraph): ReaderId[][] {
  return g.clubs.all.map((club) => {
    const ids = (g.clubs.members[club.id] ?? []).map((m) => m.readerId);
    if (g.clubs.mine.includes(club.id) && !ids.includes(g.userId)) ids.push(g.userId);
    return ids.filter((id) => !g.blocked.includes(id));
  });
}
export function rulesState(g: MockGraph): ExchangeState<PaperBook> {
  const hidden = !g.settings.privacy.showPaperShelf;
  const allowed = (id: ReaderId) => !g.blocked.includes(id);
  return {
    books: hidden
      ? g.exchange.paperBooks.map((b) => (b.owner === g.userId ? { ...b, openToSwap: false } : b))
      : g.exchange.paperBooks,
    requests: g.exchange.requests,
    swaps: g.exchange.swaps,
    friends: g.friendships.filter(([a, b]) => allowed(a) && allowed(b)),
    clubs: clubMembers(g),
  };
}
/** Stores the rules' state, keeping each of the User's books' own open setting while the shelf is hidden. */
export function writeBack(g: MockGraph, state: ExchangeState<PaperBook>): void {
  const before = new Map(g.exchange.paperBooks.map((b) => [b.id, b]));
  g.exchange.paperBooks = state.books.map((book) => {
    const was = before.get(book.id);
    const untouched = was !== undefined && was.owner === g.userId && book.owner === g.userId;
    return untouched ? { ...book, openToSwap: was.openToSwap } : { ...book };
  });
  const messages = new Map(g.exchange.requests.map((r) => [r.id, r.message]));
  g.exchange.requests = state.requests.map((r) => {
    const message = messages.get(r.id);
    return message === undefined ? { ...r } : { ...r, message };
  });
  g.exchange.swaps = state.swaps.map((s) => ({ ...s }));
}
/** "{name} did not answer your request for {title} in 7 days." (58.13), as the seeded item reads. */
function lapsedItem(g: MockGraph, event: Extract<ExchangeEvent, { type: 'request_lapsed' }>): InboxItem | undefined {
  const book = g.exchange.paperBooks.find((b) => b.id === event.request.book);
  const owner = g.readers.find((r) => r.id === event.request.to);
  if (!book || !owner) return undefined;
  return {
    id: `inbox-lapsed-${event.request.id}`,
    from: readerSummary(g, owner.id),
    kind: 'request_lapsed',
    message: [{ text: owner.name, bold: true }, { text: ` did not answer your request for ${book.title} in 7 days.` }],
    detail: 'Your request place is free again',
    createdAt: event.at,
    read: false,
    action: { kind: 'open', style: 'icon', to: { screen: 'exchange' } },
  };
}
export function recordEvents(g: MockGraph, events: readonly ExchangeEvent[]): void {
  for (const event of events) {
    if (event.type !== 'request_lapsed' || event.request.from !== g.userId) continue;
    const item = lapsedItem(g, event);
    if (item && !g.inbox.some((i) => i.id === item.id)) g.inbox.push(item);
  }
}
/** The clock step on the graph at `now` (`device` on the device clock, for the chats). */
export function settle(g: MockGraph, now: Instant, device: Instant): void {
  const { state, events } = tick(rulesState(g), now);
  if (events.length > 0) {
    writeBack(g, state);
    recordEvents(g, events);
  }
  settleChats(g, now, device);
}
export function isDue(g: MockGraph, now: Instant, device: Instant): boolean {
  return tick(rulesState(g), now).events.length > 0 || chatsDue(g, now, device);
}
/** Runs the clock step when anything is due and returns the graph. */
export async function settled(ctx: MockContext): Promise<MockGraph> {
  const now = ctx.clock.now();
  const device = ctx.deviceNow();
  if (isDue(ctx.store.get(), now, device)) await mutate(ctx, (g) => settle(g, now, device));
  return ctx.store.get();
}
/** The RepoError code of each refusal of the Exchange_Rules. */
const REFUSAL_CODES = {
  duplicate_id: 'conflict',
  unknown_book: 'not_found',
  own_book: 'invalid_input',
  closed_to_swaps: 'conflict',
  not_connected: 'conflict',
  already_asked: 'conflict',
  limit_reached: 'limit_reached',
  unknown_request: 'not_found',
  not_yours: 'invalid_input',
  book_unavailable: 'conflict',
  not_theirs: 'conflict',
  book_in_swap: 'conflict',
  unknown_swap: 'not_found',
  swap_closed: 'conflict',
  not_in_swap: 'not_found',
} as const satisfies Record<ExchangeRefusal, string>;
/**
 * Stores an accepted step and its events, or rejects a refused one with its RepoError code.
 * Call inside `mutate`, so a refusal leaves the graph unchanged.
 */
export function commit(g: MockGraph, result: ExchangeResult<PaperBook>): ExchangeState<PaperBook> {
  if (!result.ok) fail(REFUSAL_CODES[result.reason], `The Exchange_Rules refused: ${result.reason}`);
  writeBack(g, result.state);
  recordEvents(g, result.events);
  return result.state;
}
