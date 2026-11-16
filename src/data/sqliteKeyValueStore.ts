/**
 * The app's KeyValueStore: `expo-sqlite/kv-store`, whose default export `Storage` offers an
 * AsyncStorage-compatible async API plus `getItemSync` / `setItemSync` (SDK 58, design D5).
 */
import Storage, { type SQLiteStorage } from 'expo-sqlite/kv-store';

import type { KeyValueStore } from './keyValueStore';

/** The part of `SQLiteStorage` the adapter uses. */
export type SqliteKvBackend = Pick<
  SQLiteStorage,
  'getItemSync' | 'setItemSync' | 'removeItemSync' | 'getItemAsync' | 'setItemAsync' | 'removeItemAsync'
>;

export function createSqliteKeyValueStore(backend: SqliteKvBackend = Storage): KeyValueStore {
  return {
    getItemSync: (key) => backend.getItemSync(key),
    setItemSync: (key, value) => backend.setItemSync(key, value),
    removeItemSync: (key) => {
      backend.removeItemSync(key);
    },
    getItem: (key) => backend.getItemAsync(key),
    setItem: (key, value) => backend.setItemAsync(key, value),
    removeItem: async (key) => {
      await backend.removeItemAsync(key);
    },
  };
}

/** The KeyValueStore the app's persisted stores and the Mock_Backend share. */
export const appKeyValueStore: KeyValueStore = createSqliteKeyValueStore();
