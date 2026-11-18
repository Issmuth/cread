/**
 * The web build's KeyValueStore (85.1): the browser's `localStorage` in place of `expo-sqlite/kv-store`,
 * whose web worker needs a WebAssembly module and cross-origin isolation the quick-check build does
 * not set up. Where there is no `localStorage` (the server render of `web.output: "server"`, or a
 * browser that blocks it), the store lives in memory for the session.
 */
import { createMemoryKeyValueStore, type KeyValueStore } from './keyValueStore';

/** The browser's storage, or null where there is none or it refuses access. */
function browserStorage(): Storage | null {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
}

export function createWebKeyValueStore(storage: Storage | null = browserStorage()): KeyValueStore {
  if (storage === null) return createMemoryKeyValueStore();
  const store: KeyValueStore = {
    getItemSync: (key) => storage.getItem(key),
    setItemSync: (key, value) => storage.setItem(key, value),
    removeItemSync: (key) => storage.removeItem(key),
    getItem: async (key) => store.getItemSync(key),
    setItem: async (key, value) => store.setItemSync(key, value),
    removeItem: async (key) => store.removeItemSync(key),
  };
  return store;
}

/** The KeyValueStore the app's persisted stores and the Mock_Backend share. */
export const appKeyValueStore: KeyValueStore = createWebKeyValueStore();
