/**
 * The app's reading outbox (`./outbox`) against the Cread_API, kept in `cread-cache.db`. The Mock_Backend
 * lives on the phone and is never out of reach, so with it every action goes straight through.
 */
import { appClock, BACKEND } from '@/data/registry';
import { appReadingOutbox } from '@/data/sqliteReadingOutbox';
import { useOnboardingStore } from '@/state/onboarding';
import { useSessionStore } from '@/state/session';

import { appQueryClient } from './client';
import { createReadingOutbox, type ReadingOutbox } from './outbox';
import { repositories } from './ready';

/** The account the outbox belongs to: its email, while signed in against the Cread_API. */
export function outboxOwner(s: { signedIn: boolean; email: string | null }): string | null {
  return BACKEND.kind === 'http' && s.signedIn ? (s.email ?? 'me') : null;
}

let outbox: ReadingOutbox | null = null;

export function appOutbox(): ReadingOutbox {
  outbox ??= createReadingOutbox(appQueryClient, {
    db: appReadingOutbox,
    owner: () => outboxOwner(useSessionStore.getState()),
    repositories,
    now: () => appClock().now(),
    dailyGoal: () => useOnboardingStore.getState().dailyGoal,
  });
  return outbox;
}
