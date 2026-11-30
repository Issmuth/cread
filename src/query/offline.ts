/**
 * Offline reading of what the screens last showed (UI review).
 *
 * - Every query that succeeds is written to the phone's SQLite copy (`QueryCacheDb`), under the
 *   signed-in account, a moment later and in one transaction with whatever else succeeded meanwhile.
 * - At start-up the copy is read back into the QueryClient before the first screen mounts, so every
 *   screen draws its last data at once; the data counts as stale, so each screen still asks the server.
 * - A call that never reached the server marks the app offline (`useOffline`): screens keep showing
 *   the kept data, a stamp says so, and the app asks again every so often and when it comes back to the
 *   foreground. The first call that gets through marks it online and refreshes what is on screen.
 * - Signing out, or in as someone else, forgets the copy of the account before.
 *
 * Searches and checks of what is typed are not kept: they are only worth having fresh.
 */
import { hydrate, type DehydratedState, type Query, type QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';
import { create } from 'zustand';

import type { QueryCacheDb, QueryCacheRow } from '@/data/queryCacheDb';
import { isOfflineError } from '@/data/repositories/errors';

/** How long kept data stays usable: a month. */
export const KEEP_MS = 30 * 24 * 60 * 60 * 1000;
/** Queries kept in memory this long after their screen closes, so screens opened offline find them. */
export const OFFLINE_GC_MS = 24 * 60 * 60 * 1000;
/** Writes wait this long, to go together. */
const WRITE_DELAY_MS = 1000;
/** While offline, ask again this often. */
export const OFFLINE_RETRY_MS = 20_000;
/** The largest data kept for one query (a dictionary or a long list). */
const MAX_ROW_CHARS = 512 * 1024;
/** Key parts that mark a query not worth keeping. */
const NOT_KEPT = new Set(['search', 'bestMatch', 'nameCheck', 'deletionSummary', 'draft']);

interface OfflineState {
  /** True since a call failed to reach the server, until one gets through. */
  readonly offline: boolean;
}

export const useOfflineStore = create<OfflineState>(() => ({ offline: false }));

/** Whether the phone could not reach the server on its last try. */
export function useOffline(): boolean {
  return useOfflineStore((s) => s.offline);
}

/** True for a query whose data is worth keeping on the phone. */
export function isKept(query: Pick<Query, 'queryKey'>): boolean {
  return !query.queryKey.some((part) => typeof part === 'string' && NOT_KEPT.has(part));
}

/** The kept rows as a DehydratedState for `hydrate`. */
export function rowsToState(rows: readonly QueryCacheRow[]): DehydratedState {
  const queries: DehydratedState['queries'] = [];
  for (const row of rows) {
    try {
      queries.push({
        queryKey: JSON.parse(row.key) as unknown[],
        queryHash: row.hash,
        dehydratedAt: row.updatedAt,
        state: {
          data: JSON.parse(row.data) as unknown,
          dataUpdateCount: 1,
          dataUpdatedAt: row.updatedAt,
          error: null,
          errorUpdateCount: 0,
          errorUpdatedAt: 0,
          fetchFailureCount: 0,
          fetchFailureReason: null,
          fetchMeta: null,
          // the server has the last word: a screen that mounts asks again
          isInvalidated: true,
          status: 'success',
          fetchStatus: 'idle',
        },
      });
    } catch {
      // a row that does not parse is skipped; the next success writes it again
    }
  }
  return { mutations: [], queries };
}

/** The query's row, or null when its data does not go to JSON or is too large. */
function rowOf(query: Query): QueryCacheRow | null {
  try {
    const data = JSON.stringify(query.state.data);
    if (data === undefined || data.length > MAX_ROW_CHARS) return null;
    return { hash: query.queryHash, key: JSON.stringify(query.queryKey), data, updatedAt: query.state.dataUpdatedAt };
  } catch {
    return null;
  }
}

export interface OfflineCacheOptions {
  readonly db: QueryCacheDb;
  /** The signed-in account, or null while signed out. */
  readonly owner: () => string | null;
  /** Calls `listener` when the signed-in account changes; returns the unsubscribe. */
  readonly onOwnerChange: (listener: (owner: string | null) => void) => () => void;
  readonly now?: () => number;
}

/**
 * Restores the kept copy into `client` and keeps it up to date; returns the stop. Call before the
 * first screen mounts.
 */
export function startOfflineCache(client: QueryClient, options: OfflineCacheOptions): () => void {
  const { db, owner } = options;
  const now = options.now ?? Date.now;
  // what the phone kept is only useful if it stays in memory for screens opened later
  client.setDefaultOptions({
    ...client.getDefaultOptions(),
    queries: { ...client.getDefaultOptions().queries, gcTime: OFFLINE_GC_MS },
  });

  const restore = (who: string | null) => {
    if (who === null) return;
    try {
      hydrate(client, rowsToState(db.read(who, now() - KEEP_MS)));
    } catch {
      // a copy that cannot be read is no worse than none
    }
  };
  restore(owner());

  // writes, batched
  const pending = new Map<string, QueryCacheRow>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  const flush = () => {
    timer = null;
    const who = owner();
    if (who === null || pending.size === 0) return pending.clear();
    const rows = [...pending.values()];
    pending.clear();
    try {
      db.write(who, rows);
    } catch {
      // the copy is a convenience: a failed write leaves the screens as they are
    }
  };

  const setOffline = (offline: boolean) => {
    if (useOfflineStore.getState().offline !== offline) useOfflineStore.setState({ offline });
  };

  const unsubscribeQueries = client.getQueryCache().subscribe((event) => {
    if (event.type !== 'updated') return;
    const { action } = event;
    if (action.type === 'success') {
      // a reply from the server: the phone is online (a `manual` success is a setQueryData)
      if (action.manual !== true) {
        const was = useOfflineStore.getState().offline;
        setOffline(false);
        if (was) void client.refetchQueries({ type: 'active', stale: true });
      }
      if (!isKept(event.query)) return;
      const row = rowOf(event.query);
      if (row === null) return;
      pending.set(row.hash, row);
      timer ??= setTimeout(flush, WRITE_DELAY_MS);
    } else if (action.type === 'error' && isOfflineError(action.error)) {
      setOffline(true);
    }
  });
  const unsubscribeMutations = client.getMutationCache().subscribe((event) => {
    if (event.type !== 'updated') return;
    if (event.action.type === 'error' && isOfflineError(event.action.error)) setOffline(true);
    else if (event.action.type === 'success') setOffline(false);
  });

  // while offline, ask again now and then and on coming back to the app
  const tryAgain = () => {
    if (useOfflineStore.getState().offline) void client.refetchQueries({ type: 'active' });
  };
  const retry = setInterval(tryAgain, OFFLINE_RETRY_MS);
  const appState = AppState.addEventListener('change', (state) => {
    if (state === 'active') tryAgain();
  });

  // a new account: forget the last one's copy and read this one's
  const unsubscribeOwner = options.onOwnerChange((who) => {
    pending.clear();
    try {
      db.clearExcept(who);
    } catch {
      // nothing to forget
    }
    restore(who);
  });

  return () => {
    if (timer !== null) clearTimeout(timer);
    flush();
    clearInterval(retry);
    appState.remove();
    unsubscribeQueries();
    unsubscribeMutations();
    unsubscribeOwner();
  };
}
