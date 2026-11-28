/**
 * ProfileRepo on the Mock_Backend (Requirements 22, 26.8, 61).
 *
 * The Name_Check reports a Trimmed_Name as taken exactly when, ignoring letter case, it is one of
 * the seeded members' names (22.4); the User's own saved name counts as free (26.8).
 */
import type { MyProfile, NameCheckResult, ReaderCard, ReaderCardUpdate } from '@/domain';
import { computeStreak } from '@/engines/streak';
import { isDue } from '@/engines/wordScheduler';

import type { ProfileRepo } from '../../repositories';
import { fail, mutate, type MockContext } from '../context';
import { friendIds, leagueStanding } from '../derive';
import type { MockGraph } from '../graph';

/** The shortest Trimmed_Name the Name_Check answers for (22.3). */
export const MIN_NAME_LENGTH = 3;

function checkTrimmed(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length < MIN_NAME_LENGTH) fail('invalid_input', `A reader name needs ${MIN_NAME_LENGTH} or more characters`);
  return trimmed;
}

function isTaken(g: MockGraph, trimmed: string): boolean {
  const key = trimmed.toLowerCase();
  if (key === g.account.card.name.toLowerCase()) return false;
  return g.takenNames.some((n) => n.toLowerCase() === key);
}

export function createProfileRepo(ctx: MockContext): ProfileRepo {
  return {
    async checkName(trimmed: string): Promise<NameCheckResult> {
      const name = checkTrimmed(trimmed);
      return { free: !isTaken(ctx.store.get(), name) };
    },

    async saveCard(card: ReaderCardUpdate): Promise<void> {
      const name = checkTrimmed(card.name);
      await mutate(ctx, (g) => {
        if (isTaken(g, name)) fail('conflict', 'Another member has this name');
        g.account.card = { ...g.account.card, name, face: card.face };
        const me = g.readers.find((r) => r.id === g.userId);
        if (me) me.name = name;
      });
    },

    async getCard(): Promise<ReaderCard> {
      return ctx.store.get().account.card;
    },

    // the Mock_Backend treats every log-in as onboarded, so there is nothing to record
    async finishOnboarding(): Promise<void> {},

    async getMyProfile(): Promise<MyProfile> {
      const g = ctx.store.get();
      const today = ctx.clock.today();
      return {
        card: g.account.card,
        league: leagueStanding(g),
        streak: computeStreak(g.streak, ctx.clock.now()).current,
        booksFinished: g.library.finished.length,
        pagesRead: g.totals.pagesRead,
        checkpointsPassedPct: g.totals.checkpointsPassedPct,
        friends: friendIds(g).length,
        wordsDueToday: g.savedWords.filter((w) => isDue(w.due, today)).length,
        suggestions: g.suggestions.length,
      };
    },
  };
}
