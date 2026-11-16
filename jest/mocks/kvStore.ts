/**
 * In-memory stand-in for `expo-sqlite/kv-store` (81.3). It mirrors the public
 * API of `SQLiteStorage` so the Local_Store and its KeyValueStore adapter run
 * unchanged in Jest, without SQLite.
 */
import type { SQLiteStorageSetItemUpdateFunction } from 'expo-sqlite/kv-store';

type JsonObject = Record<string, unknown>;

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function mergeDeep(target: JsonObject, source: JsonObject): JsonObject {
  const out: JsonObject = { ...target };
  for (const [key, value] of Object.entries(source)) {
    const prev = out[key];
    out[key] = isObject(prev) && isObject(value) ? mergeDeep(prev, value) : value;
  }
  return out;
}

export class MemoryKvStorage {
  private readonly items = new Map<string, string>();

  // Sync API
  getItemSync(key: string): string | null {
    return this.items.get(key) ?? null;
  }

  setItemSync(key: string, value: string | SQLiteStorageSetItemUpdateFunction): void {
    const next = typeof value === 'function' ? value(this.getItemSync(key)) : value;
    this.items.set(key, next);
  }

  removeItemSync(key: string): boolean {
    return this.items.delete(key);
  }

  getAllKeysSync(): string[] {
    return [...this.items.keys()];
  }

  clearSync(): boolean {
    this.items.clear();
    return true;
  }

  closeSync(): void {}

  getLengthSync(): number {
    return this.items.size;
  }

  getKeyByIndexSync(index: number): string | null {
    return this.getAllKeysSync()[index] ?? null;
  }

  // Async API
  async getItemAsync(key: string): Promise<string | null> {
    return this.getItemSync(key);
  }

  async setItemAsync(key: string, value: string | SQLiteStorageSetItemUpdateFunction): Promise<void> {
    this.setItemSync(key, value);
  }

  async removeItemAsync(key: string): Promise<boolean> {
    return this.removeItemSync(key);
  }

  async getAllKeysAsync(): Promise<string[]> {
    return this.getAllKeysSync();
  }

  async clearAsync(): Promise<boolean> {
    return this.clearSync();
  }

  async closeAsync(): Promise<void> {}

  async getLengthAsync(): Promise<number> {
    return this.getLengthSync();
  }

  async getKeyByIndexAsync(index: number): Promise<string | null> {
    return this.getKeyByIndexSync(index);
  }

  // AsyncStorage-compatible aliases
  getItem(key: string): Promise<string | null> {
    return this.getItemAsync(key);
  }

  setItem(key: string, value: string | SQLiteStorageSetItemUpdateFunction): Promise<void> {
    return this.setItemAsync(key, value);
  }

  async removeItem(key: string): Promise<void> {
    this.removeItemSync(key);
  }

  getAllKeys(): Promise<string[]> {
    return this.getAllKeysAsync();
  }

  async clear(): Promise<void> {
    this.clearSync();
  }

  async mergeItem(key: string, value: string): Promise<void> {
    const prev = this.getItemSync(key);
    if (prev === null) {
      this.setItemSync(key, value);
      return;
    }
    const a: unknown = JSON.parse(prev);
    const b: unknown = JSON.parse(value);
    const merged = isObject(a) && isObject(b) ? mergeDeep(a, b) : b;
    this.setItemSync(key, JSON.stringify(merged));
  }

  async multiGet(keys: string[]): Promise<[string, string | null][]> {
    return keys.map((key) => [key, this.getItemSync(key)]);
  }

  async multiSet(keyValuePairs: [string, string][]): Promise<void> {
    for (const [key, value] of keyValuePairs) this.setItemSync(key, value);
  }

  async multiRemove(keys: string[]): Promise<void> {
    for (const key of keys) this.removeItemSync(key);
  }

  async multiMerge(keyValuePairs: [string, string][]): Promise<void> {
    for (const [key, value] of keyValuePairs) await this.mergeItem(key, value);
  }

  close(): Promise<void> {
    return this.closeAsync();
  }
}

/** Module shape of `expo-sqlite/kv-store`, with one shared in-memory instance. */
export function createKvStoreModule() {
  const storage = new MemoryKvStorage();
  return {
    __esModule: true,
    default: storage,
    AsyncStorage: storage,
    Storage: storage,
    SQLiteStorage: MemoryKvStorage,
  };
}
