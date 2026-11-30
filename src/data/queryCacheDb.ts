/**
 * The offline copy of what the screens last read (UI review): one SQLite table, `query_cache`, in its
 * own database beside the key-value store, holding each query's data as JSON under the query's hash
 * and the account it belongs to. The Query_Layer writes a row whenever a query succeeds and reads
 * them all back at start-up (`src/query/offline.ts`), so a reader without a connection still sees
 * their shelf, races, friends and the rest as they last were.
 *
 * The SQLite implementation is `sqliteQueryCacheDb.ts`; the web build keeps it in memory.
 */
/** One kept query. */
export interface QueryCacheRow {
  /** TanStack Query's hash of the key. */
  readonly hash: string;
  /** The key as JSON. */
  readonly key: string;
  /** The data as JSON. */
  readonly data: string;
  /** When the data was read, ms since the epoch. */
  readonly updatedAt: number;
}

export interface QueryCacheDb {
  /** The account's rows read since `since`. */
  read(owner: string, since: number): QueryCacheRow[];
  /** Puts the rows in place of any with the same hash, in one transaction. */
  write(owner: string, rows: readonly QueryCacheRow[]): void;
  /** Forgets every row of every account but `keep` (all of them for null). */
  clearExcept(keep: string | null): void;
}

/** An in-memory QueryCacheDb, for tests and the web build. */
export function createMemoryQueryCacheDb(): QueryCacheDb {
  const rows = new Map<string, QueryCacheRow & { readonly owner: string }>();
  return {
    read: (owner, since) =>
      [...rows.values()].filter((r) => r.owner === owner && r.updatedAt >= since).map(({ owner: _, ...r }) => r),
    write: (owner, list) => {
      for (const r of list) rows.set(`${owner}\u0000${r.hash}`, { ...r, owner });
    },
    clearExcept: (keep) => {
      for (const [k, r] of rows) if (r.owner !== keep) rows.delete(k);
    },
  };
}
