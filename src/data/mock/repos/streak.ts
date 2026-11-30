/**
 * StreakRepo on the Mock_Backend (Requirement 28), on the Streak_Engine.
 *
 * Spending a Freeze is refused with `invalid_input` when no Open_Missed_Day exists (28.4) and with
 * `limit_reached` when the store holds no Freeze. UI review: XP is one currency, so buying a Freeze
 * costs 200 XP of the XP_Balance and the same of the weekly league XP; it is refused with
 * `limit_reached` below 200 XP or with 2 Freezes in store. A missed day with a Freeze in store is
 * covered by itself when the streak is next read, and today is lit when its pages already reach the
 * daily goal, as a goal lowered after the reading leaves it (the Cread_API does the same).
 */
import type { FreezePurchase, ReaderId, StreakInfo, StreakState } from '@/domain';
import {
  autoFreeze,
  buyFreeze,
  computeStreak,
  FREEZE_COST_XP,
  friendStreak,
  recordPagesRead,
  spendFreeze,
  type FreezeRefusal,
} from '@/engines/streak';

import type { StreakRepo } from '../../repositories';
import { fail, mutate, type MockContext } from '../context';
import { pagesOn, readerSummary } from '../derive';

const FREEZE_REFUSALS: Readonly<Record<FreezeRefusal, () => never>> = {
  no_open_missed_day: () => fail('invalid_input', 'There is no Open_Missed_Day to freeze'),
  no_freeze_in_store: () => fail('limit_reached', 'The store holds no Freeze'),
};

export function createStreakRepo(ctx: MockContext): StreakRepo {
  return {
    async getStreak(): Promise<StreakInfo> {
      const now = ctx.clock.now();
      const settle = (g: { readonly streak: StreakState }, pages: number) =>
        recordPagesRead(autoFreeze(g.streak, now), pages, ctx.dailyGoal(), now);
      const before = ctx.store.get().streak;
      if (settle({ streak: before }, pagesOn(ctx.store.get(), ctx.clock.today())) === before) return computeStreak(before, now);
      const g = await mutate(ctx, (draft) => {
        draft.streak = settle(draft, pagesOn(draft, ctx.clock.today()));
        return draft;
      });
      return computeStreak(g.streak, now);
    },

    async spendFreeze(): Promise<StreakInfo> {
      const now = ctx.clock.now();
      const g = await mutate(ctx, (draft) => {
        const result = spendFreeze(draft.streak, now);
        if (!result.ok) return FREEZE_REFUSALS[result.reason]();
        draft.streak = result.state;
        return draft;
      });
      return computeStreak(g.streak, now);
    },

    async buyFreeze(): Promise<FreezePurchase> {
      return mutate(ctx, (g) => {
        const result = buyFreeze(g.streak);
        if (!result.ok) fail('limit_reached', result.reason === 'store_full' ? 'The store is full' : 'The XP_Balance is below 200');
        g.streak = result.state;
        const row = g.league.rows.find((r) => r.readerId === g.userId);
        if (row) row.xp = Math.max(0, row.xp - FREEZE_COST_XP);
        return { freezes: result.state.freezes, xpBalance: result.state.xpBalance };
      });
    },

    async friendStreak(readerId: ReaderId): Promise<number> {
      const g = ctx.store.get();
      readerSummary(g, readerId);
      const days = g.readerDays[readerId] ?? { lit: [], frozen: [] };
      return friendStreak(g.streak, days, ctx.clock.now());
    },
  };
}
