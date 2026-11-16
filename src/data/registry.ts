/**
 * The repository registry (74.4): chooses the Repository_Layer implementations once at start-up.
 * The Mock_Backend is the only implementation in this feature. Screens and components reach the
 * repositories only through the Query_Layer, which reads them from here (74.5).
 */
import { useOnboardingStore } from '@/state/onboarding';

import { createMockClock } from './mock/clock';
import { createMockBackend } from './mock/createMockBackend';
import type { Repositories } from './repositories';
import { appKeyValueStore } from './sqliteKeyValueStore';

let current: Repositories | null = null;
let starting: Promise<Repositories> | null = null;

/** Builds the repositories once; later calls return the same ones. Called at start-up. */
export function initRepositories(): Promise<Repositories> {
  if (current) return Promise.resolve(current);
  starting ??= createMockBackend({
    kv: appKeyValueStore,
    clock: createMockClock(),
    dailyGoal: () => useOnboardingStore.getState().dailyGoal,
  })
    .then((backend) => {
      current = backend.repositories;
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
