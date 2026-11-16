/**
 * StreakRepo on the Mock_Backend (Requirement 28), on the Streak_Engine.
 *
 * Spending a Freeze is refused with `invalid_input` when no Open_Missed_Day exists (28.4) and with
 * `limit_reached` when the store holds no Freeze. Buying one costs 200 XP of the XP_Balance and
 * leaves the weekly league XP alone (28.7); it is refused with `limit_reached` below 200 XP.
 */
import type { FreezePurchase, ReaderId, StreakInfo } from '@/domain';
import { buyFreeze, computeStreak, friendStreak, spendFreeze, type FreezeRefusal } from '@/engines/streak';

import type { StreakRepo } from '../../repositories';
import { fail, mutate, type MockContext } from '../context';
import { readerSummary } from '../derive';

const FREEZE_REFUSALS: Readonly<Record<FreezeRefusal, () => never>> = {
  no_open_missed_day: () => fail('invalid_input', 'There is no Open_Missed_Day to freeze'),
  no_freeze_in_store: () => fail('limit_reached', 'The store holds no Freeze'),
};

export function createStreakRepo(ctx: MockContext): StreakRepo {
  return {
    async getStreak(): Promise<StreakInfo> {
      return computeStreak(ctx.store.get().streak, ctx.clock.now());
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
        if (!result.ok) fail('limit_reached', 'The XP_Balance is below 200');
        g.streak = result.state;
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
