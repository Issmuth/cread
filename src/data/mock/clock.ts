/**
 * Mock_Clock (76.3, 76.4): the only source of time for the Mock_Backend and the engines it calls.
 *
 * Pinned mode stays at the Demo_Date (09:41 local time, Tuesday 13 April 2027, the moment the
 * Prototype's sample data describes) and is the default in development builds. Live mode follows
 * the device clock and is the default in production builds. Seeds are written as offsets from
 * `now()` (77.4), so they read the same in both modes.
 */
import { toISODate } from '@/engines/calendarDay';
import type { Instant, ISODate } from '@/domain/time';

export type ClockMode = 'pinned' | 'live';

export interface MockClock {
  readonly mode: ClockMode;
  /** The current instant. */
  now(): Instant;
  /** The local calendar date that holds `now()`. */
  today(): ISODate;
}

/** A pinned clock. Tests may move it, as `jest.setSystemTime` moves `Date`. */
export interface PinnedClock extends MockClock {
  readonly mode: 'pinned';
  set(at: Instant): void;
  advance(ms: number): void;
}

/** The Demo_Date as an Instant in the device's time zone: 09:41 local, Tuesday 13 April 2027. */
export function demoInstant(): Instant {
  return new Date(2027, 3, 13, 9, 41, 0, 0).getTime();
}

export function createPinnedClock(at: Instant = demoInstant()): PinnedClock {
  let current = at;
  return {
    mode: 'pinned',
    now: () => current,
    today: () => toISODate(current),
    set: (next) => {
      current = next;
    },
    advance: (ms) => {
      current += ms;
    },
  };
}

/** A live clock reading `deviceNow` (the device clock unless a test passes its own). */
export function createLiveClock(deviceNow: () => Instant = Date.now): MockClock {
  return {
    mode: 'live',
    now: () => deviceNow(),
    today: () => toISODate(deviceNow()),
  };
}

/** A live clock that follows the Cread_API's: the device clock plus the offset its last reply showed. */
export interface ServerFollowingClock extends MockClock {
  readonly mode: 'live';
  /** Takes the server's now from a reply; true when the clock moved by a minute or more. */
  observe(serverNow: Instant): boolean;
}

/** One minute: a smaller drift is network time, not a different clock. */
const CLOCK_MOVED_MS = 60_000;

/**
 * The app's clock against the Cread_API: the server stamps its now on every reply (`x-cread-now`), so
 * the screens read the clock its data was written on. Staging pins it at the Demo_Date; anywhere else
 * the offset is the phone's clock error (found on a device: real time on screens over Staging's pinned
 * data printed "November seal" and "1 min ago" for April 2027).
 */
export function createServerFollowingClock(deviceNow: () => Instant = Date.now): ServerFollowingClock {
  let offset = 0;
  const now = () => deviceNow() + offset;
  return {
    mode: 'live',
    now,
    today: () => toISODate(now()),
    observe(serverNow) {
      const next = serverNow - deviceNow();
      const moved = Math.abs(next - offset) >= CLOCK_MOVED_MS;
      offset = next;
      return moved;
    },
  };
}

/** Pinned in development builds, live in production builds (76.4). */
export function defaultClockMode(isDev: boolean = __DEV__): ClockMode {
  return isDev ? 'pinned' : 'live';
}

export function createMockClock(mode: ClockMode = defaultClockMode()): MockClock {
  return mode === 'pinned' ? createPinnedClock() : createLiveClock();
}
