/**
 * ExchangeRepo on the Mock_Backend (Requirements 56 to 59, 63.7).
 *
 * Every request step runs through the Exchange_Rules (`@/engines/exchangeRules`) after the clock
 * step (`settled`), and each refusal becomes a RepoError (`commit`). A request of the User's that
 * lapses adds an inbox item (58.13). Agreeing makes the Swap with the next swap number and opens
 * its chat with the seeded opening, if any; the second handover moves both books (59.11).
 * `HandoverWho` names the giver: "me" when the User's book changed hands ("I gave it"), "them"
 * when their book reached the User ("I have it").
 */
import type {
    HandoverWho,
    NewPaperBook,
    PaperBook,
    PaperBookId,
    PaperBookUpdate,
    PaperShelfOwner,
    PaperShelfTag,
    ReaderId,
    RequestId,
    SpineSpec,
    Swap,
    SwapAnswer,
    SwapId,
    SwapRequest,
    SwapRequestView,
    TheirShelf,
} from '@/domain';
import { PAPER_CONDITIONS } from '@/domain';
import { answer as answerRule, ask as askRule, handover, withdraw as withdrawRule } from '@/engines/exchangeRules';
import type { ExchangeRepo } from '../../repositories';
import { addEntry, chatOf, openChat } from '../chatSim';
import { fail, found, mutate, newId, type MockContext } from '../context';
import { catalogueBook, isFriend, readerSummary } from '../derive';
import { commit, rulesState, settled } from '../exchangeState';
import type { MockGraph, SwapRequestRecord } from '../graph';
/** The Add_Own_Screen's field limits (57.6). */
const MAX_TITLE = 60;
const MAX_AUTHOR = 40;
/** The Add_Own_Screen's Spine: `#ownSpine` (design/index.html line 1300) and its colours without a picture (57.9). */
const OWN_SPINE = { w: 32, h: 146, cloth: '#4f3f31', title: '#eadcbf' } as const;
const swapNo = (n: number): string => String(n).padStart(4, '0');
/** How the User reaches a member's Paper_Shelf, or null when the shelf is not the User's to see (56.9). */
function relationTo(g: MockGraph, id: ReaderId): PaperShelfOwner['relation'] | null {
  if (id === g.userId || g.blocked.includes(id)) return null;
  if (isFriend(g, id)) return 'friend';
  const shares = g.clubs.mine.some((clubId) => (g.clubs.members[clubId] ?? []).some((m) => m.readerId === id));
  return shares ? 'club' : null;
}
function tagFor(g: MockGraph, id: ReaderId, books: readonly PaperBook[]): PaperShelfTag | undefined {
  const toMe = g.exchange.requests.find((r) => r.from === id && r.to === g.userId);
  if (toMe) return { kind: 'asksForYours', bookId: toMe.book };
  if (g.exchange.requests.some((r) => r.from === g.userId && r.to === id)) return { kind: 'youAsked' };
  const upNext = new Set([...g.library.upNext.day, ...g.library.upNext.night]);
  const count = books.filter((b) => b.catalogueId !== undefined && upNext.has(b.catalogueId)).length;
  return count > 0 ? { kind: 'onYourUpNext', count } : undefined;
}
function ownerView(g: MockGraph, id: ReaderId): PaperShelfOwner | null {
  const relation = relationTo(g, id);
  const record = g.exchange.owners.find((o) => o.readerId === id);
  if (!relation || !record) return null;
  const books = g.exchange.paperBooks.filter((b) => b.owner === id);
  const tag = tagFor(g, id, books);
  return {
    reader: readerSummary(g, id),
    relation,
    onPaper: books.length,
    openToSwap: books.filter((b) => b.openToSwap).length,
    swapsDone: record.swapsDone,
    ...(tag ? { tag } : {}),
  };
}
function requestView(g: MockGraph, r: SwapRequestRecord): SwapRequestView {
  const request: SwapRequest = { id: r.id, from: r.from, to: r.to, book: r.book, madeAt: r.madeAt };
  return {
    request,
    from: readerSummary(g, r.from),
    to: readerSummary(g, r.to),
    book: found(
      g.exchange.paperBooks.find((b) => b.id === r.book),
      `Paper book "${r.book}"`
    ),
    ...(r.message !== undefined ? { message: r.message } : {}),
  };
}
const myBook = (g: MockGraph, id: PaperBookId): PaperBook =>
  found(
    g.exchange.paperBooks.find((b) => b.id === id && b.owner === g.userId),
    `Paper book "${id}" on the User's shelf`
  );
const inOpenSwap = (g: MockGraph, id: PaperBookId): boolean =>
  g.exchange.swaps.some((s) => s.state === 'open' && (s.bookA === id || s.bookB === id));
function checkCondition(condition: string | undefined): void {
  if (condition !== undefined && !PAPER_CONDITIONS.some((c) => c === condition)) fail('invalid_input', 'Unknown condition');
}
function newPaperBook(g: MockGraph, book: NewPaperBook, id: PaperBookId, today: string): PaperBook {
  const title = book.title.trim();
  const author = book.author.trim();
  const base = { id, owner: g.userId, title, author, condition: book.condition, openToSwap: book.openToSwap, addedOn: today };
  const edition = book.edition?.trim() ? { edition: book.edition.trim() } : {};
  if (book.catalogueId !== undefined) {
    const cat = catalogueBook(g, book.catalogueId);
    return { ...base, ...edition, catalogueId: cat.id, year: cat.year, spine: { ...cat.spine }, cover: { ...cat.cover } };
  }
  const spine: SpineSpec = {
    w: OWN_SPINE.w,
    h: OWN_SPINE.h,
    title,
    cloth: book.spineColours?.cloth ?? OWN_SPINE.cloth,
    titleColour: book.spineColours?.title ?? OWN_SPINE.title,
  };
  return { ...base, ...edition, spine, ...(book.coverUri ? { cover: { kind: 'photo', uri: book.coverUri } } : {}) };
}
export function createExchangeRepo(ctx: MockContext): ExchangeRepo {
  return {
    async myShelf(): Promise<PaperBook[]> {
      const g = await settled(ctx);
      return g.exchange.paperBooks.filter((b) => b.owner === g.userId);
    },
    async addPaperBook(book: NewPaperBook): Promise<PaperBook> {
      const title = book.title.trim();
      const author = book.author.trim();
      if (title.length === 0 || title.length > MAX_TITLE) fail('invalid_input', `A title of 1 to ${MAX_TITLE} characters`);
      if (author.length === 0 || author.length > MAX_AUTHOR) fail('invalid_input', `An author of 1 to ${MAX_AUTHOR} characters`);
      checkCondition(book.condition);
      const id = newId(ctx, 'paper');
      const today = ctx.clock.today();
      return mutate(ctx, (g) => {
        // An own book is added once (57.10): the same title and author again is the same book.
        if (book.catalogueId === undefined) {
          const same = g.exchange.paperBooks.find(
            (b) =>
              b.owner === g.userId &&
              b.catalogueId === undefined &&
              b.title.toLowerCase() === title.toLowerCase() &&
              b.author.toLowerCase() === author.toLowerCase()
          );
          if (same) return same;
        }
        const added = newPaperBook(g, book, id, today);
        g.exchange.paperBooks.push(added);
        return added;
      });
    },
    async updatePaperBook(id: PaperBookId, update: PaperBookUpdate): Promise<PaperBook> {
      checkCondition(update.condition);
      return mutate(ctx, (g) => {
        const book = myBook(g, id);
        if (update.condition !== undefined) book.condition = update.condition;
        if (update.openToSwap !== undefined) book.openToSwap = update.openToSwap;
        return book;
      });
    },
    async removePaperBook(id: PaperBookId): Promise<void> {
      await settled(ctx);
      await mutate(ctx, (g) => {
        myBook(g, id);
        if (inOpenSwap(g, id)) fail('conflict', 'The book is in a swap');
        g.exchange.paperBooks = g.exchange.paperBooks.filter((b) => b.id !== id);
        g.exchange.requests = g.exchange.requests.filter((r) => r.book !== id);
      });
    },
    async shelvesToBrowse(): Promise<PaperShelfOwner[]> {
      const g = await settled(ctx);
      return g.exchange.owners.flatMap((o) => ownerView(g, o.readerId) ?? []);
    },
    async theirShelf(ownerId: ReaderId): Promise<TheirShelf> {
      const g = await settled(ctx);
      const owner = found(ownerView(g, ownerId), `The Paper_Shelf of "${ownerId}"`);
      return { owner, books: g.exchange.paperBooks.filter((b) => b.owner === ownerId) };
    },
    async incoming(): Promise<SwapRequestView[]> {
      const g = await settled(ctx);
      return g.exchange.requests.filter((r) => r.to === g.userId && !g.blocked.includes(r.from)).map((r) => requestView(g, r));
    },
    async outgoing(): Promise<SwapRequestView[]> {
      const g = await settled(ctx);
      return g.exchange.requests.filter((r) => r.from === g.userId).map((r) => requestView(g, r));
    },
    async getRequest(id: RequestId): Promise<SwapRequestView> {
      const g = await settled(ctx);
      const r = found(
        g.exchange.requests.find((q) => q.id === id && (q.from === g.userId || q.to === g.userId)),
        `Open request "${id}"`
      );
      return requestView(g, r);
    },
    async ask(ownerId: ReaderId, bookId: PaperBookId): Promise<SwapRequest> {
      await settled(ctx);
      const id = newId(ctx, 'req');
      const now = ctx.clock.now();
      return mutate(ctx, (g) => {
        found(
          g.exchange.paperBooks.find((b) => b.id === bookId && b.owner === ownerId),
          `Paper book "${bookId}" of "${ownerId}"`
        );
        if (!relationTo(g, ownerId)) fail('conflict', 'The owner is not a friend or a club member');
        const state = commit(g, askRule(rulesState(g), { id, from: g.userId, book: bookId }, now));
        return found(
          state.requests.find((r) => r.id === id),
          `Request "${id}"`
        );
      });
    },
    async withdraw(id: RequestId): Promise<void> {
      await settled(ctx);
      const now = ctx.clock.now();
      await mutate(ctx, (g) => {
        commit(g, withdrawRule(rulesState(g), { id, by: g.userId }, now));
      });
    },
    async answer(id: RequestId, reply: SwapAnswer): Promise<Swap | null> {
      await settled(ctx);
      const swapId = newId(ctx, 'swap');
      const now = ctx.clock.now();
      return mutate(ctx, (g) => {
        const markInbox = (outcome: { agreed: SwapId } | { declined: true }) => {
          for (const item of g.inbox) {
            if (item.action.kind === 'answerSwap' && item.action.requestId === id) item.action.outcome = outcome;
          }
        };
        if (!reply.accept) {
          commit(g, answerRule(rulesState(g), { type: 'answer', id, by: g.userId, accept: false }, now));
          markInbox({ declined: true });
          return null;
        }
        const opening = g.exchange.openings.find((o) => o.requestId === id);
        const no = opening?.no ?? swapNo(g.exchange.nextSwapNo);
        const state = commit(
          g,
          answerRule(
            rulesState(g),
            { type: 'answer', id, by: g.userId, accept: true, picked: reply.pickedBookId, swapId, no },
            now
          )
        );
        const swap = found(
          g.exchange.swaps.find((s) => s.id === swapId),
          `Swap "${swapId}"`
        );
        g.exchange.nextSwapNo = Math.max(g.exchange.nextSwapNo, Number(no) || 0) + 1;
        openChat(g, swap, opening);
        markInbox({ agreed: swapId });
        return found(
          state.swaps.find((s) => s.id === swapId),
          `Swap "${swapId}"`
        );
      });
    },
    async recordHandover(swapId: SwapId, who: HandoverWho): Promise<Swap> {
      if (who !== 'me' && who !== 'them') fail('invalid_input', 'Unknown handover');
      await settled(ctx);
      const now = ctx.clock.now();
      return mutate(ctx, (g) => {
        const swap = found(
          g.exchange.swaps.find((s) => s.id === swapId && (s.a === g.userId || s.b === g.userId)),
          `Swap "${swapId}"`
        );
        const other = swap.a === g.userId ? swap.b : swap.a;
        commit(g, handover(rulesState(g), { swapId, giver: who === 'me' ? g.userId : other }, now));
        const after = found(
          g.exchange.swaps.find((s) => s.id === swapId),
          `Swap "${swapId}"`
        );
        if (swap.state === 'open' && after.state === 'done') {
          const owner = g.exchange.owners.find((o) => o.readerId === other);
          if (owner) owner.swapsDone += 1;
          const chat = chatOf(g, swapId);
          if (chat) addEntry(chat, { kind: 'system', event: { kind: 'handedOver' }, at: now });
        }
        return after;
      });
    },
  };
}
