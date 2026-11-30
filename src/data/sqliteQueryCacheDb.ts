/**
 * The app's QueryCacheDb (`queryCacheDb.ts`) on SQLite: the `query_cache` table of `cread-cache.db`.
 *
 * Sync calls only, as the key-value store does (`sqliteKeyValueStore.ts`): an async write on the JS
 * thread can wait for ever on device while the persisted stores hold the database.
 */
import { openDatabaseSync, type SQLiteDatabase } from 'expo-sqlite';

import type { QueryCacheDb, QueryCacheRow } from './queryCacheDb';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS query_cache (
  owner TEXT NOT NULL,
  hash TEXT NOT NULL,
  key TEXT NOT NULL,
  data TEXT NOT NULL,
  updated_at INTEGER NOT NULL,
  PRIMARY KEY (owner, hash)
);
`;

let shared: SQLiteDatabase | null = null;

/**
 * The one connection to `cread-cache.db`, shared by the offline copy and the reading outbox
 * (`sqliteReadingOutbox.ts`): a second connection's sync calls can wait for ever on this one's lock.
 */
export function cacheDatabase(): SQLiteDatabase {
  shared ??= openDatabaseSync('cread-cache.db');
  return shared;
}

export function createSqliteQueryCacheDb(open: () => SQLiteDatabase = cacheDatabase): QueryCacheDb {
  let db: SQLiteDatabase | null = null;
  const handle = (): SQLiteDatabase => {
    if (db === null) {
      db = open();
      db.execSync(`PRAGMA journal_mode = WAL;${SCHEMA}`);
    }
    return db;
  };
  return {
    read: (owner, since) =>
      handle().getAllSync<QueryCacheRow>(
        'SELECT hash, key, data, updated_at AS updatedAt FROM query_cache WHERE owner = ? AND updated_at >= ?',
        owner,
        since,
      ),
    write: (owner, rows) => {
      const d = handle();
      d.withTransactionSync(() => {
        for (const r of rows)
          d.runSync(
            'INSERT OR REPLACE INTO query_cache (owner, hash, key, data, updated_at) VALUES (?, ?, ?, ?, ?)',
            owner,
            r.hash,
            r.key,
            r.data,
            r.updatedAt,
          );
      });
    },
    clearExcept: (keep) => {
      if (keep === null) handle().runSync('DELETE FROM query_cache');
      else handle().runSync('DELETE FROM query_cache WHERE owner <> ?', keep);
    },
  };
}

/** The offline copy the Query_Layer keeps. */
export const appQueryCacheDb: QueryCacheDb = createSqliteQueryCacheDb();
