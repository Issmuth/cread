/**
 * ChatRepo on the Mock_Backend (Requirement 60, 76.8).
 *
 * Only the two members of an agreed Swap reach its chat (60.1). The other member's side is
 * simulated on the Mock_Clock and, under a pinned one, the device clock (`chatSim.ts`): after a
 * message the chat shows the typing indicator for 1.5 s and then the next of the seeded replies (60.5); after a proposal it agrees 1.5 s later,
 * replies "Works for me. See you there." and sets the Meet_Up (60.14). Every change is refused with
 * `conflict` once the chat is closed (60.17, 60.18).
 */
import type { ChatEntryId, MeetPlaceOption, MeetUpProposal, SwapChat, SwapId } from '@/domain';
import type { ChatRepo } from '../../repositories';
import { addEntry, chatOf, findProposal, otherMember, setMeetUp, swapOf } from '../chatSim';
import { fail, found, mutate, type MockContext } from '../context';
import { settled } from '../exchangeState';
import type { MockGraph } from '../graph';
import { ANOTHER_TIME_MESSAGE, TYPING_MS } from '../seed/exchange';
import { checkPublicPlace, savePlaceIn } from './place';
/** A message's length limit (60.4). */
export const MAX_MESSAGE = 240;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const CLOCK_TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
/** The chat and its Swap, when the User is one of the Swap's members (60.1). */
function chatIn(g: MockGraph, swapId: SwapId) {
  const swap = found(swapOf(g, swapId), `Swap "${swapId}"`);
  if (swap.a !== g.userId && swap.b !== g.userId) fail('not_found', `Swap "${swapId}" is not the User's`);
  const chat = found(chatOf(g, swapId), `The chat of swap "${swapId}"`);
  return { swap, chat };
}
/** As `chatIn`, refusing a closed chat. */
function openChatIn(g: MockGraph, swapId: SwapId) {
  const pair = chatIn(g, swapId);
  if (!pair.chat.open) fail('conflict', 'The chat is closed');
  return pair;
}
function proposalToUser(g: MockGraph, swapId: SwapId, proposalId: ChatEntryId) {
  const { swap, chat } = openChatIn(g, swapId);
  const proposal = found(findProposal(chat, proposalId), `Proposal "${proposalId}"`);
  if (proposal.from === g.userId) fail('invalid_input', 'The proposal is the User’s own');
  if (proposal.state !== 'open') fail('conflict', 'The proposal is no longer open');
  return { swap, chat, proposal };
}
export function createChatRepo(ctx: MockContext): ChatRepo {
  /** Runs a change on an open chat after the clock step and returns the chat. */
  const change = async (swapId: SwapId, recipe: (g: MockGraph, chat: SwapChat, now: number, releaseAt: number) => void): Promise<SwapChat> => {
    await settled(ctx);
    const now = ctx.clock.now();
    return mutate(ctx, (g) => {
      const { chat } = openChatIn(g, swapId);
      recipe(g, chat, now, ctx.deviceNow() + TYPING_MS);
      return chat;
    });
  };
  return {
    async get(swapId: SwapId): Promise<SwapChat> {
      const g = await settled(ctx);
      return chatIn(g, swapId).chat;
    },
    async send(swapId: SwapId, text: string): Promise<SwapChat> {
      const message = text.trim();
      if (message.length === 0 || text.length > MAX_MESSAGE) fail('invalid_input', `A message of 1 to ${MAX_MESSAGE} characters`);
      return change(swapId, (g, chat, now, releaseAt) => {
        addEntry(chat, { kind: 'message', from: g.userId, text: message, at: now });
        g.chat.pending.push({ kind: 'reply', swapId, dueAt: now + TYPING_MS, releaseAt });
        chat.typing = true;
      });
    },
    async propose(swapId: SwapId, proposal: MeetUpProposal): Promise<SwapChat> {
      if (!ISO_DATE.test(proposal.day)) fail('invalid_input', 'The day is a date');
      if (!CLOCK_TIME.test(proposal.time)) fail('invalid_input', 'The time is HH:MM');
      checkPublicPlace(proposal.place);
      const today = ctx.clock.today();
      if (proposal.day < today) fail('invalid_input', 'The day has passed');
      return change(swapId, (g, chat, now, releaseAt) => {
        if (proposal.saveToMyPlaces) savePlaceIn(g, proposal.place, today);
        const meetUp = { day: proposal.day, time: proposal.time, place: { ...proposal.place } };
        const card = addEntry(chat, { kind: 'proposal', from: g.userId, meetUp, state: 'open', at: now });
        g.chat.pending.push({ kind: 'agree', swapId, proposalId: card.id, dueAt: now + TYPING_MS, releaseAt });
        chat.typing = true;
      });
    },
    async agree(swapId: SwapId, proposalId: ChatEntryId): Promise<SwapChat> {
      await settled(ctx);
      const now = ctx.clock.now();
      return mutate(ctx, (g) => {
        const { swap, chat, proposal } = proposalToUser(g, swapId, proposalId);
        setMeetUp(g, chat, swap, proposal, now);
        return chat;
      });
    },
    async declineProposal(swapId: SwapId, proposalId: ChatEntryId): Promise<SwapChat> {
      await settled(ctx);
      const now = ctx.clock.now();
      return mutate(ctx, (g) => {
        const { chat, proposal } = proposalToUser(g, swapId, proposalId);
        proposal.state = 'past';
        addEntry(chat, { kind: 'message', from: g.userId, text: ANOTHER_TIME_MESSAGE, at: now });
        return chat;
      });
    },
    async meetPlaces(swapId: SwapId): Promise<MeetPlaceOption[]> {
      const g = await settled(ctx);
      const { swap } = chatIn(g, swapId);
      const other = otherMember(g, swap);
      const shared = new Set(
        g.clubs.mine.filter((clubId) => (g.clubs.members[clubId] ?? []).some((m) => m.readerId === other))
      );
      const clubs: MeetPlaceOption[] = g.places.clubPlaces
        .filter((c) => shared.has(c.clubId))
        .map((c) => ({ source: 'club', place: { ...c.place }, clubName: c.clubName }));
      const saved: MeetPlaceOption[] = g.places.saved.map((p) => ({ source: 'saved', place: { ...p.place } }));
      return [...clubs, ...saved];
    },
  };
}
