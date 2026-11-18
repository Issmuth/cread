/**
 * The swap chat simulation (60.5, 60.14, 60.18, 76.8), driven by the Mock_Clock.
 *
 * The other member's answers wait in `chat.pending` with the moment they arrive: until then the
 * chat shows the typing indicator, and the first read at or after that moment adds the answer
 * (`settleChats`). An answer also arrives once the device clock passes its `releaseAt`, so a
 * pinned Mock_Clock, which never reaches the moment, still answers after 1.5 s (76.4). A reply is the next of the seeded `REPLIES`, in turn; an agreement sets the
 * Meet_Up. A chat is open while its Swap is under way and for 7 days after both handovers, and
 * closes for good when the Swap is called off or lapses or the other member is blocked (60.17,
 * 60.18). Every function here changes the graph it is given, so call it inside `mutate`.
 */
import type { ChatEntry, ChatEntryId, ISODate, Instant, MeetUp, ReaderId, Swap, SwapChat, SwapId, Weekday } from '@/domain';
import { addDays, toISODate } from '@/engines/calendarDay';
import { LAPSE_MS } from '@/engines/exchangeRules';
import { readerSummary } from './derive';
import type { MockGraph, OpeningSwapRecord } from './graph';
import { AGREE_REPLY } from './seed/exchange';
const MINUTE = 60_000;
type WithoutId<T> = T extends unknown ? Omit<T, 'id'> : never;
type Proposal = Extract<ChatEntry, { kind: 'proposal' }>;
/** The member of the Swap who is not the User. */
export function otherMember(g: MockGraph, swap: Swap): ReaderId {
  return swap.a === g.userId ? swap.b : swap.a;
}
export function chatOf(g: MockGraph, swapId: SwapId): SwapChat | undefined {
  return g.chat.chats.find((c) => c.swapId === swapId);
}
export function swapOf(g: MockGraph, swapId: SwapId): Swap | undefined {
  return g.exchange.swaps.find((s) => s.id === swapId);
}
/** Adds an entry with the chat's next id. */
export function addEntry(chat: SwapChat, entry: WithoutId<ChatEntry>): ChatEntry {
  const full = { ...entry, id: `${chat.swapId}-${chat.entries.length + 1}` } as ChatEntry;
  chat.entries.push(full);
  return full;
}
export function findProposal(chat: SwapChat, id: ChatEntryId): Proposal | undefined {
  return chat.entries.find((e): e is Proposal => e.kind === 'proposal' && e.id === id);
}
/** Whether the chat may stay open at `now` (60.17, 60.18). */
export function shouldBeOpen(g: MockGraph, swap: Swap, now: Instant): boolean {
  if (g.blocked.includes(otherMember(g, swap))) return false;
  if (swap.state === 'open') return true;
  if (swap.state === 'done') return swap.doneAt !== undefined && now < swap.doneAt + LAPSE_MS;
  return false;
}
const weekdayOf = (day: ISODate): Weekday => {
  const [y, m, d] = day.split('-').map(Number);
  return new Date(y, m - 1, d).getDay() as Weekday;
};
/** The first `weekday` after `from`. */
function nextWeekday(from: ISODate, weekday: Weekday): ISODate {
  let day = addDays(from, 1);
  while (weekdayOf(day) !== weekday) day = addDays(day, 1);
  return day;
}
/** Opens the chat of a newly agreed Swap with its intro line and the seeded opening, if any (60.1, 60.2). */
export function openChat(g: MockGraph, swap: Swap, opening?: OpeningSwapRecord): SwapChat {
  const chat: SwapChat = {
    swapId: swap.id,
    with: readerSummary(g, otherMember(g, swap)),
    entries: [],
    typing: false,
    open: true,
  };
  addEntry(chat, { kind: 'system', event: { kind: 'intro' }, at: swap.agreedAt });
  const agreedOn = toISODate(swap.agreedAt);
  for (const e of opening?.entries ?? []) {
    const at = swap.agreedAt + e.afterMin * MINUTE;
    if (e.kind === 'message') {
      addEntry(chat, { kind: 'message', from: e.from, text: e.text, at });
    } else {
      const meetUp: MeetUp = { day: nextWeekday(agreedOn, e.weekday), time: e.time, place: { ...e.place } };
      addEntry(chat, { kind: 'proposal', from: e.from, meetUp, state: 'open', at });
    }
  }
  g.chat.chats.push(chat);
  return chat;
}
/** Agrees a proposal: sets the Meet_Up, marks every other open proposal past and adds the system line (60.6, 60.15). */
export function setMeetUp(g: MockGraph, chat: SwapChat, swap: Swap, proposal: Proposal, at: Instant): void {
  for (const e of chat.entries) {
    if (e.kind === 'proposal' && e.state === 'open' && e.id !== proposal.id) e.state = 'past';
  }
  proposal.state = 'agreed';
  swap.meetUp = { ...proposal.meetUp, place: { ...proposal.meetUp.place } };
  addEntry(chat, { kind: 'system', event: { kind: 'meetUpSet', meetUp: swap.meetUp }, at });
}
type Pending = MockGraph['chat']['pending'][number];
/** Whether an answer has arrived at `now` on the Mock_Clock, `device` on the device clock. */
function arrived(p: Pending, now: Instant, device: Instant): boolean {
  return p.dueAt <= now || (p.releaseAt !== undefined && p.releaseAt <= device);
}
/** Whether a read at `now` (`device` on the device clock) would change any chat. */
export function chatsDue(g: MockGraph, now: Instant, device: Instant): boolean {
  if (g.chat.pending.some((p) => arrived(p, now, device))) return true;
  return g.chat.chats.some((c) => {
    const swap = swapOf(g, c.swapId);
    return c.open && (!swap || !shouldBeOpen(g, swap, now));
  });
}
function deliver(g: MockGraph, chat: SwapChat, swap: Swap, answer: Pending, at: Instant): void {
  const from = otherMember(g, swap);
  if (answer.kind === 'reply') {
    const { replies } = g.chat;
    if (replies.length === 0) return;
    addEntry(chat, { kind: 'message', from, text: replies[g.chat.repliesSent % replies.length], at });
    g.chat.repliesSent += 1;
    return;
  }
  const proposal = findProposal(chat, answer.proposalId);
  if (!proposal || proposal.state !== 'open') return;
  addEntry(chat, { kind: 'message', from, text: AGREE_REPLY, at });
  setMeetUp(g, chat, swap, proposal, at);
}
/** Adds the answers due by `now`, closes the chats that may no longer stay open and sets the typing indicators. */
export function settleChats(g: MockGraph, now: Instant, device: Instant): void {
  const due = g.chat.pending.filter((p) => arrived(p, now, device)).sort((a, b) => a.dueAt - b.dueAt);
  g.chat.pending = g.chat.pending.filter((p) => !arrived(p, now, device));
  for (const answer of due) {
    const chat = chatOf(g, answer.swapId);
    const swap = swapOf(g, answer.swapId);
    // an answer released by the device clock arrives now on a Mock_Clock short of its moment
    const at = Math.min(answer.dueAt, now);
    if (chat?.open && swap && shouldBeOpen(g, swap, at)) deliver(g, chat, swap, answer, at);
  }
  for (const chat of g.chat.chats) {
    const swap = swapOf(g, chat.swapId);
    if (chat.open && (!swap || !shouldBeOpen(g, swap, now))) {
      chat.open = false;
      if (swap?.state === 'done' && swap.doneAt !== undefined) {
        addEntry(chat, { kind: 'system', event: { kind: 'closed' }, at: swap.doneAt + LAPSE_MS });
      }
    }
  }
  const closed = new Set(g.chat.chats.filter((c) => !c.open).map((c) => c.swapId));
  g.chat.pending = g.chat.pending.filter((p) => !closed.has(p.swapId));
  for (const chat of g.chat.chats) chat.typing = g.chat.pending.some((p) => p.swapId === chat.swapId);
}
