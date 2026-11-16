/**
 * `useCandleState`: the Streak_Screen and Chapter_Done_Screen Candle from the streak and the Mock_Clock
 * (12.2, 12.3, 12.9), recomputed every 60 s while the Candle is shown and whenever the streak changes.
 */
import { useEffect, useState } from 'react';

import type { CandleState, Instant, StreakInfo } from '@/domain';
import { candleState } from '@/engines/candle';

/** "recomputed at least once every 60 s" (12.2). */
export const CANDLE_REFRESH_MS = 60_000;

export function useCandleState(streak: Pick<StreakInfo, 'current' | 'litToday'>, now: () => Instant): CandleState {
  const { current, litToday } = streak;
  const [state, setState] = useState<CandleState>(() => candleState({ current, litToday }, now()));

  useEffect(() => {
    const refresh = () => {
      const next = candleState({ current, litToday }, now());
      setState((prev) => (prev.waxPct === next.waxPct && prev.lit === next.lit ? prev : next));
    };
    refresh();
    const timer = setInterval(refresh, CANDLE_REFRESH_MS);
    return () => clearInterval(timer);
  }, [current, litToday, now]);

  return state;
}
