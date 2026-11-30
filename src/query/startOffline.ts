/**
 * Starts the offline copy of the app's QueryClient (`./offline`) against the Cread_API. The
 * Mock_Backend keeps its whole graph on the phone already, so it needs no copy.
 */
import { BACKEND } from '@/data/registry';
import { appReadingOutbox } from '@/data/sqliteReadingOutbox';
import { appQueryCacheDb } from '@/data/sqliteQueryCacheDb';
import { useSessionStore } from '@/state/session';

import { appQueryClient } from './client';
import { appOutbox } from './appOutbox';
import { startOfflineCache, useOfflineStore } from './offline';

/** The account the copy belongs to: its email, while signed in. */
const ownerOf = (s: { signedIn: boolean; email: string | null }): string | null => (s.signedIn ? (s.email ?? 'me') : null);

let started = false;

export function startAppOfflineCache(): void {
  if (started || BACKEND.kind !== 'http') return;
  started = true;
  startOfflineCache(appQueryClient, {
    db: appQueryCacheDb,
    owner: () => ownerOf(useSessionStore.getState()),
    onOwnerChange: (listener) =>
      useSessionStore.subscribe((now, before) => {
        const who = ownerOf(now);
        if (who !== ownerOf(before)) listener(who);
      }),
  });
  // reading kept offline: another account's is forgotten, and it is sent at start and on coming back online
  useSessionStore.subscribe((now, before) => {
    const who = ownerOf(now);
    if (who === ownerOf(before)) return;
    appReadingOutbox.clearExcept(who);
    if (who !== null) void appOutbox().flush();
  });
  useOfflineStore.subscribe((now, before) => {
    if (before.offline && !now.offline) void appOutbox().flush();
  });
  void appOutbox().flush();
}
