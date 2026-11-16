import type { HuntLineId, QuestBoard, WeeklyHunt } from '@/domain';

/** Daily quests, the weekly hunt and the month quest (Requirement 29). */
export interface QuestRepo {
  /** The three daily quests, the week's hunt and the month quest, counted on the Mock_Clock (29.1 to 29.3). */
  getBoard(): Promise<QuestBoard>;
  /** Adds a found Hunt_Line (29.6). Rejects `not_found` for a line not in this week's hunt. */
  markHuntLineFound(id: HuntLineId): Promise<WeeklyHunt>;
}
