/**
 * The app's ReadingOutboxDb (`readingOutbox.ts`) on SQLite: the `reading_outbox` table of `cread-cache.db`,
 * beside the offline copy of the screens' data, on the same connection. Sync calls only, as
 * `sqliteQueryCacheDb.ts` explains.
 */
import type { SQLiteDatabase } from 'expo-sqlite';

import type { OutboxRow, ReadingOutboxDb } from './readingOutbox';
import { cacheDatabase } from './sqliteQueryCacheDb';

const SCHEMA = `
CREATE TABLE IF NOT EXISTS reading_outbox (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner TEXT NOT NULL,
  kind TEXT NOT NULL,
  book_id TEXT NOT NULL,
  value INTEGER NOT NULL,
  at INTEGER NOT NULL
);
`;

export function createSqliteReadingOutbox(open: () => SQLiteDatabase = cacheDatabase): ReadingOutboxDb {
  let db: SQLiteDatabase | null = null;
  const handle = (): SQLiteDatabase => {
    if (db === null) {
      db = open();
      db.execSync(SCHEMA);
    }
    return db;
  };
  return {
    list: (owner) =>
      handle().getAllSync<OutboxRow>(
        'SELECT id, kind, book_id AS bookId, value, at FROM reading_outbox WHERE owner = ? ORDER BY id',
        owner,
      ),
    add: (owner, row) => {
      const d = handle();
      d.withTransactionSync(() => {
        if (row.kind === 'position')
          d.runSync("DELETE FROM reading_outbox WHERE owner = ? AND kind = 'position' AND book_id = ?", owner, row.bookId);
        d.runSync(
          'INSERT INTO reading_outbox (owner, kind, book_id, value, at) VALUES (?, ?, ?, ?, ?)',
          owner,
          row.kind,
          row.bookId,
          row.value,
          row.at,
        );
      });
    },
    remove: (owner, ids) => {
      const d = handle();
      d.withTransactionSync(() => {
        for (const id of ids) d.runSync('DELETE FROM reading_outbox WHERE owner = ? AND id = ?', owner, id);
      });
    },
    clearExcept: (keep) => {
      if (keep === null) handle().runSync('DELETE FROM reading_outbox');
      else handle().runSync('DELETE FROM reading_outbox WHERE owner <> ?', keep);
    },
  };
}

/** The outbox the Query_Layer keeps. */
export const appReadingOutbox: ReadingOutboxDb = createSqliteReadingOutbox();
