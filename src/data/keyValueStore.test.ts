import Storage from 'expo-sqlite/kv-store';

import { createMemoryKeyValueStore } from './keyValueStore';
import { appKeyValueStore, createSqliteKeyValueStore } from './sqliteKeyValueStore';

describe('KeyValueStore', () => {
  test('the in-memory store reads its seed and shares values between sync and async calls', async () => {
    const kv = createMemoryKeyValueStore({ a: '1' });
    expect(kv.getItemSync('a')).toBe('1');
    await kv.setItem('b', '2');
    expect(kv.getItemSync('b')).toBe('2');
    kv.removeItemSync('a');
    expect(await kv.getItem('a')).toBeNull();
  });

  test('the kv-store adapter writes through to expo-sqlite/kv-store', async () => {
    appKeyValueStore.setItemSync('cread.x', 'sync');
    expect(Storage.getItemSync('cread.x')).toBe('sync');
    const kv = createSqliteKeyValueStore(Storage);
    await kv.setItem('cread.y', 'async');
    expect(kv.getItemSync('cread.y')).toBe('async');
    await kv.removeItem('cread.y');
    expect(Storage.getItemSync('cread.y')).toBeNull();
  });
});
