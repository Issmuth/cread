/**
 * FriendRepo on the Mock_Backend (Requirements 53, 55, 61, 65.5, 65.6, 80.5).
 *
 * Accepting a request makes the reader a friend with a Friends_Screen row whose status comes from
 * the reader's days on the Mock_Clock (61.5). Blocking adds the reader to the blocked readers and
 * calls off any Swap with them (55.6, 60.17); blocked readers drop out of friends, the feed and the
 * notes. An invite link is `cread://invite/{code}` with a new random code (80.5).
 */
import type {
    BlockedReader,
    FriendListItem,
    FriendProfile,
    FriendRequest,
    FriendRequestId,
    FriendStatus,
    ReaderId,
    ReaderStamp,
    ReaderSuggestion,
    ReaderSummary,
} from '@/domain';
import { daysBetween, toISODate } from '@/engines/calendarDay';
import { currentStreak, friendStreak } from '@/engines/streak';
import type { FriendRepo } from '../../repositories';
import { settleChats } from '../chatSim';
import { fail, found, mutate, type MockContext } from '../context';
import { friendIds, isFriend, rankedLeague, readerSummary } from '../derive';
import type { FriendRequestRecord, MockGraph } from '../graph';
import { callOffIn } from './swap';
const INVITE_CODE_LENGTH = 8;
/**
 * A profile's stamps with the streak ones read from the days on the Mock_Clock, so a card agrees
 * with the Streak_Screen after a missed day; a streak stamp at 0 days is dropped. The league stamp is
 * the reader's place in this week's ranking.
 */
function liveStamps(g: MockGraph, id: ReaderId, stamps: readonly ReaderStamp[], now: number): ReaderStamp[] {
  const days = g.readerDays[id] ?? { lit: [], frozen: [] };
  return stamps.flatMap((stamp): ReaderStamp[] => {
    if (stamp.kind === 'league') {
      // their place in this week's ranking, read live
      const rank = rankedLeague(g).findIndex((r) => r.readerId === id) + 1;
      return rank > 0 ? [{ kind: 'league', rank }] : [];
    }
    const n =
      stamp.kind === 'streak'
        ? currentStreak(days.lit, days.frozen, toISODate(now))
        : friendStreak(g.streak, days, now);
    return n > 0 ? [{ ...stamp, days: n }] : [];
  });
}
/** A new friend's row status: their streak, or the days since they last read. */
function statusOf(g: MockGraph, id: ReaderId, today: string): FriendStatus {
  const days = g.readerDays[id];
  if (!days) return { kind: 'quiet', days: 0 };
  const streak = currentStreak(days.lit, days.frozen, today);
  if (streak > 0) return { kind: 'streak', days: streak };
  const last = [...days.lit].sort().pop();
  return { kind: 'quiet', days: last ? daysBetween(last, today) : 0 };
}
const requestView = (g: MockGraph, r: FriendRequestRecord): FriendRequest => ({
  id: r.id,
  from: readerSummary(g, r.from),
  at: r.at,
  xp: g.league.rows.find((row) => row.readerId === r.from)?.xp ?? 0,
  ...(r.friendOf ? { friendOf: readerSummary(g, r.friendOf) } : {}),
  ...(r.answer ? { answer: r.answer } : {}),
});
const knownReader = (g: MockGraph, id: ReaderId): ReaderSummary => {
  if (id === g.userId) fail('invalid_input', 'That is the User');
  return readerSummary(g, id);
};
export function createFriendRepo(ctx: MockContext): FriendRepo {
  return {
    async list(): Promise<FriendListItem[]> {
      const g = ctx.store.get();
      const friends = new Set(friendIds(g));
      return g.friendRows
        .filter((r) => friends.has(r.readerId))
        .map((r) => {
          // the latest book first, then how many others they have open (UI review)
          const open = (g.readerReading[r.readerId] ?? [])
            .filter((s) => s.furthestPage > 0 && s.finishedOn === undefined)
            .sort((a, b) => (b.lastTurnAt ?? 0) - (a.lastTurnAt ?? 0));
          const latest = open[0]?.bookId ?? r.readingBookId;
          const others = Math.max(0, open.length - 1);
          return {
            reader: readerSummary(g, r.readerId),
            status: r.status,
            ...(latest ? { readingBookId: latest } : {}),
            ...(others > 0 ? { otherBooks: others } : {}),
          };
        });
    },
    async requests(): Promise<FriendRequest[]> {
      const g = ctx.store.get();
      return g.friendRequests.filter((r) => !g.blocked.includes(r.from)).map((r) => requestView(g, r));
    },
    async answerRequest(id: FriendRequestId, accept: boolean): Promise<FriendRequest> {
      const today = ctx.clock.today();
      return mutate(ctx, (g) => {
        const request = found(
          g.friendRequests.find((r) => r.id === id),
          `Friend request "${id}"`
        );
        if (request.answer) fail('conflict', 'The request is already answered');
        request.answer = accept ? 'accepted' : 'declined';
        if (accept && !isFriend(g, request.from)) {
          g.friendships.push([g.userId, request.from]);
          if (!g.friendRows.some((r) => r.readerId === request.from)) {
            g.friendRows.push({ readerId: request.from, status: statusOf(g, request.from, today) });
          }
        }
        for (const item of g.inbox) {
          if (item.action.kind === 'answerFriend' && item.action.requestId === id) item.action.answer = request.answer;
        }
        return requestView(g, request);
      });
    },
    async profile(readerId: ReaderId): Promise<FriendProfile> {
      const g = ctx.store.get();
      const record = found(
        g.friendProfiles.find((p) => p.readerId === readerId),
        `The profile of "${readerId}"`
      );
      const reader = found(
        g.readers.find((r) => r.id === readerId),
        `Reader "${readerId}"`
      );
      return {
        reader: readerSummary(g, readerId),
        readerNo: found(reader.readerNo, `The reader number of "${readerId}"`),
        memberSince: found(reader.memberSince, `The membership date of "${readerId}"`),
        stamps: liveStamps(g, readerId, record.stamps, ctx.clock.now()),
        racesWon: record.racesWon,
        booksInCommon: record.booksInCommon,
        readingNow: record.readingNow,
        paper: record.paper,
        seals: record.seals,
        sealsPressed: record.sealsPressed,
        requestToYou: g.exchange.requests.some((r) => r.from === readerId && r.to === g.userId),
      };
    },
    async suggestions(): Promise<ReaderSuggestion[]> {
      const g = ctx.store.get();
      return g.suggestions
        .filter((s) => !g.blocked.includes(s.readerId) && !isFriend(g, s.readerId))
        .map((s) => ({
          reader: readerSummary(g, s.readerId),
          reason: s.reason,
          xp: g.league.rows.find((r) => r.readerId === s.readerId)?.xp ?? 0,
          requested: s.requested,
        }));
    },
    async searchReaders(query: string): Promise<ReaderSummary[]> {
      const q = query.trim().toLowerCase();
      if (q.length === 0) return [];
      const g = ctx.store.get();
      return g.readers
        .filter((r) => r.id !== g.userId && !g.blocked.includes(r.id) && r.name.toLowerCase().includes(q))
        .map((r) => readerSummary(g, r.id));
    },
    async sendRequest(readerId: ReaderId): Promise<void> {
      const g = ctx.store.get();
      knownReader(g, readerId);
      if (g.blocked.includes(readerId)) fail('conflict', 'The reader is blocked');
      if (isFriend(g, readerId)) return;
      await mutate(ctx, (draft) => {
        for (const s of draft.suggestions) if (s.readerId === readerId) s.requested = true;
      });
    },
    async remove(readerId: ReaderId): Promise<void> {
      const g = ctx.store.get();
      knownReader(g, readerId);
      if (!isFriend(g, readerId)) return;
      await mutate(ctx, (draft) => {
        draft.friendships = draft.friendships.filter(
          ([a, b]) => !((a === draft.userId && b === readerId) || (b === draft.userId && a === readerId))
        );
      });
    },
    async report(readerId: ReaderId): Promise<void> {
      knownReader(ctx.store.get(), readerId);
    },
    async block(readerId: ReaderId): Promise<void> {
      knownReader(ctx.store.get(), readerId);
      const now = ctx.clock.now();
      await mutate(ctx, (g) => {
        if (!g.blocked.includes(readerId)) g.blocked.push(readerId);
        for (const swap of g.exchange.swaps) {
          const withThem = (swap.a === g.userId && swap.b === readerId) || (swap.b === g.userId && swap.a === readerId);
          if (withThem && swap.state === 'open') callOffIn(g, swap.id);
        }
        settleChats(g, now, ctx.deviceNow());
      });
    },
    async unblock(readerId: ReaderId): Promise<void> {
      if (!ctx.store.get().blocked.includes(readerId)) return;
      await mutate(ctx, (g) => {
        g.blocked = g.blocked.filter((id) => id !== readerId);
      });
    },
    async blocked(): Promise<BlockedReader[]> {
      const g = ctx.store.get();
      return g.blocked.map((id) => readerSummary(g, id));
    },
    async createInviteLink(): Promise<string> {
      const code = Array.from({ length: INVITE_CODE_LENGTH }, () => Math.floor(ctx.rng() * 36).toString(36)).join('');
      return `cread://invite/${code}`;
    },
  };
}
