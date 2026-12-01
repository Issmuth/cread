/**
 * QuestRepo on the Mock_Backend (Requirement 29): the daily quests counted since the last local
 * midnight, the week's hunt and the month quest, all on the Mock_Clock.
 *
 * Finding a Hunt_Line moves the Current_Hunt_Line on to the week's first line not found yet, as the
 * Cread_API does (user review, 30 Nov: a found line stayed the hunt); once every line is found the
 * last stays current.
 */
import type { HuntLineId, QuestBoard, WeeklyHunt } from '@/domain';

import type { QuestRepo } from '../../repositories';
import { fail, mutate, type MockContext } from '../context';
import { dailyQuests } from '../derive';

/** "Read 300 pages in {Month}" (29.3). */
export const MONTH_QUEST_PAGES = 300;

export function createQuestRepo(ctx: MockContext): QuestRepo {
  return {
    async getBoard(): Promise<QuestBoard> {
      const g = ctx.store.get();
      const month = ctx.clock.today().slice(0, 7);
      const pagesRead = g.pageLog.filter((l) => l.date.startsWith(month)).reduce((n, l) => n + l.pages, 0);
      return {
        daily: dailyQuests(g, ctx.clock.now(), ctx.dailyGoal()),
        hunt: g.hunt,
        month: { pagesRead, target: MONTH_QUEST_PAGES },
      };
    },

    async markHuntLineFound(id: HuntLineId): Promise<WeeklyHunt> {
      return mutate(ctx, (g) => {
        const line = g.hunt.lines.find((l) => l.id === id);
        if (!line) fail('not_found', `Hunt line "${id}" is not in this week's hunt`);
        line.found = true;
        g.hunt.currentId = (g.hunt.lines.find((l) => !l.found) ?? g.hunt.lines[g.hunt.lines.length - 1]).id;
        return g.hunt;
      });
    },
  };
}
