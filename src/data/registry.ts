/**
 * The repository registry (74.4): chooses the Repository_Layer implementations once at start-up.
 * The Mock_Backend is the only implementation in this feature. Screens and components reach the
 * repositories only through the Query_Layer, which reads them from here (74.5).
 */
import { useOnboardingStore } from '@/state/onboarding';

import { createMockClock, type ClockMode, type MockClock } from './mock/clock';
import { createMockBackend, type MockBackend } from './mock/createMockBackend';
import { DEFAULT_LATENCY } from './mock/latency';
import type { Repositories } from './repositories';
import { appKeyValueStore } from './sqliteKeyValueStore';

let current: Repositories | null = null;
let starting: Promise<Repositories> | null = null;
let clock: MockClock | null = null;
let backend: MockBackend | null = null;

/**
 * The Mock_Clock the repositories read (76.3), and the one source of "now" for screens, so a screen's
 * times ("14 h left", "10 min ago", the Candle's wax) agree with its data. Screens reach it through
 * the Query_Layer's `useClock`.
 */
export function appClock(): MockClock {
  clock ??= createMockClock();
  return clock;
}

/** Builds the repositories once; later calls return the same ones. Called at start-up. */
export function initRepositories(): Promise<Repositories> {
  if (current) return Promise.resolve(current);
  starting ??= createMockBackend({
    kv: appKeyValueStore,
    clock: appClock(),
    dailyGoal: () => useOnboardingStore.getState().dailyGoal,
  })
    .then((made) => {
      backend = made;
      current = made.repositories;
      return current;
    })
    .finally(() => {
      starting = null;
    });
  return starting;
}

/** The repositories chosen at start-up. Throws before `initRepositories` has finished. */
export function getRepositories(): Repositories {
  if (!current) throw new Error('The repositories are not ready: await initRepositories() at start-up');
  return current;
}

/** Test only: puts repositories in place of the registry's, or clears them with null. */
export function setRepositoriesForTesting(repositories: Repositories | null): void {
  current = repositories;
  starting = null;
}

/** The Mock_Backend switches the Screen_Gallery offers (84.3). */
export interface GalleryBackendSettings {
  readonly clockMode: ClockMode;
  readonly yearOn: boolean;
  /** The share of calls, from 0 to 1, that reject with `unavailable`. */
  readonly failureShare: number;
}

let gallery: GalleryBackendSettings | null = null;

/** The switches as they are: the start-up clock, the usual seed and no failures until changed. */
export function galleryBackendSettings(): GalleryBackendSettings {
  return gallery ?? { clockMode: appClock().mode, yearOn: false, failureShare: DEFAULT_LATENCY.failureShare };
}

/**
 * Development only (84.3): applies the Screen_Gallery's switches. A new clock mode or seed builds a
 * new Mock_Backend on that clock and puts Seed_Data in place; a new failure share changes the running
 * one. `reset` puts Seed_Data back either way.
 */
export async function applyGalleryBackendSettings(next: GalleryBackendSettings, reset = false): Promise<void> {
  const was = galleryBackendSettings();
  await initRepositories();
  if (next.clockMode !== was.clockMode || next.yearOn !== was.yearOn || backend === null) {
    clock = createMockClock(next.clockMode);
    backend = await createMockBackend({
      kv: appKeyValueStore,
      clock,
      dailyGoal: () => useOnboardingStore.getState().dailyGoal,
      yearOn: next.yearOn,
      latency: { ...DEFAULT_LATENCY, failureShare: next.failureShare },
    });
    current = backend.repositories;
    reset = true;
  }
  backend.dev.setFailureShare(next.failureShare);
  if (reset) await backend.dev.reset();
  gallery = next;
}

/**
 * Development only (UI review): the Screen_Gallery's "Next day". A pinned clock moves on a day and the
 * other readers live it (`nextDay.ts`); with the live clock it does nothing. The day lasts until the
 * app restarts, when the pinned clock is back at the Demo_Date.
 */
export async function galleryNextDay(): Promise<void> {
  await applyGalleryBackendSettings(galleryBackendSettings());
  await backend?.dev.nextDay();
}
