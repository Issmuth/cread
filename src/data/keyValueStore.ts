/**
 * Device key-value storage behind one interface (design D5, 78.2, 81.3).
 *
 * The app's implementation wraps `expo-sqlite/kv-store` (see `sqliteKeyValueStore.ts`). The
 * sync calls let the persisted Zustand stores hydrate before the first render (78.5); the async
 * calls suit larger writes such as the Mock_Backend graph. Tests use the in-memory store below.
 */
export interface KeyValueStore {
  getItemSync(key: string): string | null;
  setItemSync(key: string, value: string): void;
  removeItemSync(key: string): void;
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

/** An in-memory KeyValueStore, optionally seeded with raw stored strings. */
export function createMemoryKeyValueStore(seed: Readonly<Record<string, string>> = {}): KeyValueStore {
  const items = new Map<string, string>(Object.entries(seed));
  const store: KeyValueStore = {
    getItemSync: (key) => items.get(key) ?? null,
    setItemSync: (key, value) => {
      items.set(key, value);
    },
    removeItemSync: (key) => {
      items.delete(key);
    },
    getItem: async (key) => store.getItemSync(key),
    setItem: async (key, value) => store.setItemSync(key, value),
    removeItem: async (key) => store.removeItemSync(key),
  };
  return store;
}
