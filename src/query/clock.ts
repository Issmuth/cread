/**
 * The Mock_Clock for screens (76.3, 79.1): the clock the repositories read, so the times a screen
 * shows agree with its data. `useClock().now` is stable and reads the clock on each call (the
 * Candle's 60 s refresh, 12.2); `useNow` is the current instant, read again every `everyMs`.
 */
import { useEffect, useState } from 'react';

import { appClock, onAppClockMoved } from '@/data/registry';
import type { Instant } from '@/domain';

export interface ScreenClock {
  readonly now: () => Instant;
}

const clockNow = (): Instant => appClock().now();
const SCREEN_CLOCK: ScreenClock = { now: clockNow };

export function useClock(): ScreenClock {
  return SCREEN_CLOCK;
}

/** One minute: every time the screens print moves by whole minutes at the finest. */
export const NOW_REFRESH_MS = 60_000;

/** Every mounted `useNow`, so a jump of the Mock_Clock reaches them at once. */
const readers = new Set<() => void>();

/** The Mock_Clock has jumped (the Screen_Gallery's Next day): every `useNow` reads it again now. */
export function clockMoved(): void {
  for (const read of readers) read();
}

// the app clock jumps when it first meets the server's (Staging's pinned Demo_Date)
onAppClockMoved(clockMoved);

export function useNow(everyMs: number = NOW_REFRESH_MS): Instant {
  const [now, setNow] = useState(clockNow);
  useEffect(() => {
    const read = () => setNow(clockNow());
    const timer = setInterval(read, everyMs);
    readers.add(read);
    return () => {
      clearInterval(timer);
      readers.delete(read);
    };
  }, [everyMs]);
  return now;
}
