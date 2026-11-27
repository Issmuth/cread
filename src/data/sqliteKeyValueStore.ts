/**
 * The app's KeyValueStore: `expo-sqlite/kv-store`, whose default export `Storage` offers an
 * AsyncStorage-compatible async API plus `getItemSync` / `setItemSync` (SDK 58, design D5).
 *
 * Every call goes through the sync API, the async ones included. The persisted Zustand stores write
 * through it on the JS thread, and on device an async write to the same database could then wait
 * for ever (device check, 25 November 2026): the Mock_Backend's graph save never resolved, and as
 * its saves run one after another every later change hung behind it. The graph is about 70 KB, a
 * write of a few milliseconds.
 */
import Storage, { type SQLiteStorage } from 'expo-sqlite/kv-store';

import type { KeyValueStore } from './keyValueStore';

/** The part of `SQLiteStorage` the adapter uses. */
export type SqliteKvBackend = Pick<SQLiteStorage, 'getItemSync' | 'setItemSync' | 'removeItemSync'>;

export function createSqliteKeyValueStore(backend: SqliteKvBackend = Storage): KeyValueStore {
  return {
    getItemSync: (key) => backend.getItemSync(key),
    setItemSync: (key, value) => backend.setItemSync(key, value),
    removeItemSync: (key) => {
      backend.removeItemSync(key);
    },
    // async functions, so a failing call rejects rather than throws
    getItem: async (key) => backend.getItemSync(key),
    setItem: async (key, value) => {
      backend.setItemSync(key, value);
    },
    removeItem: async (key) => {
      backend.removeItemSync(key);
    },
  };
}

/** The KeyValueStore the app's persisted stores and the Mock_Backend share. */
export const appKeyValueStore: KeyValueStore = createSqliteKeyValueStore();
