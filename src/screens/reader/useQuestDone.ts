/**
 * `useQuestDone`: the quests finished while the Reader_Screen is open (device review, 30 Nov: "a small
 * indicator animation in the reader when I complete quests"). The quest board the screen opened with
 * is the baseline; a daily quest or the month quest that reaches its target after that is queued, and
 * the queue plays one at a time (`QuestDone`). The board refetches after page turns (coalesced, about
 * 2 s) and after a Checkpoint is answered, so a quest shows shortly after the page that finished it.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import type { QuestBoard } from '@/domain';
import { useCopy } from '@/copy';
import { toISODate } from '@/engines/calendarDay';
import { monthName } from '@/engines/progressViews';
import { useQuestBoard } from '@/query';
import { useClock } from '@/query/clock';

export interface FinishedQuest {
  readonly key: string;
  readonly title: string;
}

type Copy = ReturnType<typeof useCopy>;

/** Every quest on the board that has reached its target, keyed, with its row's title. */
function finished(board: QuestBoard, t: Copy, now: number): FinishedQuest[] {
  const out: FinishedQuest[] = [];
  for (const q of board.daily) {
    if (q.progress < q.target) continue;
    const title =
      q.kind === 'readGoal'
        ? t('quests.readGoal', { n: q.target })
        : q.kind === 'passCheckpoint'
          ? t('quests.passCheckpoint')
          : q.partner === undefined
            ? t('quests.readTogetherFriend', { n: q.target })
            : t('quests.readTogether', { n: q.target, name: q.partner.name });
    out.push({ key: `daily:${q.kind}`, title });
  }
  if (board.month.pagesRead >= board.month.target) {
    out.push({
      key: 'month',
      title: t('quests.monthRead', {
        target: board.month.target,
        month: monthName(toISODate(now)),
      }),
    });
  }
  return out;
}

export function useQuestDone() {
  const t = useCopy();
  const clock = useClock();
  const board = useQuestBoard().data;
  const seen = useRef<Set<string> | null>(null);
  const [queue, setQueue] = useState<readonly FinishedQuest[]>([]);

  useEffect(() => {
    if (board === undefined) return;
    const done = finished(board, t, clock.now());
    if (seen.current === null) {
      seen.current = new Set(done.map((q) => q.key));
      return;
    }
    const known = seen.current;
    const fresh = done.filter((q) => !known.has(q.key));
    if (fresh.length === 0) return;
    for (const q of fresh) known.add(q.key);
    setQueue((list) => [...list, ...fresh]);
  }, [board, t, clock]);

  const shown = queue[0] ?? null;
  const done = useCallback(() => setQueue((list) => list.slice(1)), []);
  return { shown, done };
}
