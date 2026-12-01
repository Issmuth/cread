/**
 * `useGoalLit`: the moment, on the Reader_Screen, that today's pages reach the Daily_Goal and the
 * candle is lit (device review, 30 Nov: "an animation in the reader when the goal is met").
 *
 * Page turns are counted here as they are read, so the moment comes on the turn that meets the goal
 * and not ~2 s later, when the coalesced refetch (`invalidation.ts`) brings the new streak. That
 * refetch, or the outbox's offline patch, still lights it when the count here missed a page. It
 * plays once a visit, and only when the candle was unlit as the Reader_Screen opened.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

import type { StreakInfo } from '@/domain';
import { computeStreak, recordPagesRead } from '@/engines/streak';
import { useStreak, useTodaySummary } from '@/query';
import { useClock } from '@/query/clock';
import { useOnboardingStore } from '@/state/onboarding';

export interface GoalLit {
  /** The streak in days with today lit, while the moment plays; null otherwise. */
  readonly days: number | null;
  /** New Canonical_Pages read on this visit. */
  readonly read: (pages: number) => void;
  readonly done: () => void;
}

/** The streak once today is lit. */
function litStreak(info: StreakInfo, goal: number, now: number): number {
  if (info.litToday) return info.current;
  const kept = {
    lit: [...info.lit],
    frozen: [...info.frozen],
    freezes: info.freezes,
    longest: info.longest,
    xpBalance: info.xpBalance,
  };
  return computeStreak(recordPagesRead(kept, goal, goal, now), now).current;
}

export function useGoalLit(): GoalLit {
  const clock = useClock();
  const streak = useStreak().data;
  const today = useTodaySummary().data;
  const goal = useOnboardingStore((s) => s.dailyGoal);
  const [days, setDays] = useState<number | null>(null);
  const [added, setAdded] = useState(0);
  // the unlit streak the visit opened with, or false once lit at opening or once played
  const unlit = useRef<StreakInfo | false | null>(null);
  // today's pages and this visit's count when the summary first came
  const base = useRef<{ pages: number; added: number } | null>(null);

  useEffect(() => {
    if (unlit.current === null && streak !== undefined) unlit.current = streak.litToday ? false : streak;
    if (base.current === null && today !== undefined) base.current = { pages: today.pagesRead, added };
    const from = unlit.current;
    if (from === null || from === false) return;
    const counted = base.current === null ? 0 : base.current.pages + added - base.current.added;
    const pagesToday = Math.max(today?.pagesRead ?? 0, counted);
    const litNow = streak?.litToday === true;
    if (pagesToday < goal && !litNow) return;
    unlit.current = false;
    setDays(litStreak(litNow && streak !== undefined ? streak : from, goal, clock.now()));
  }, [streak, today, added, goal, clock]);

  const read = useCallback((pages: number) => {
    if (pages > 0) setAdded((n) => n + pages);
  }, []);
  const done = useCallback(() => setDays(null), []);
  return { days, read, done };
}
