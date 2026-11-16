import Storage from 'expo-sqlite/kv-store';

import { createMemoryKeyValueStore, type KeyValueStore } from '@/data/keyValueStore';
import { appKeyValueStore } from '@/data/sqliteKeyValueStore';

import { decodeGraph, encodeGraph, loadGraphStore, type GraphSchema } from './persistence';

interface TestGraph {
  shelf: string[];
  xp: number;
  /** Optional fields must survive a save and load. */
  yearOn?: boolean;
}

const isTestGraph = (v: unknown): v is TestGraph =>
  typeof v === 'object' &&
  v !== null &&
  Array.isArray((v as TestGraph).shelf) &&
  typeof (v as TestGraph).xp === 'number';

/** Version 1 stored `{ books, xp }`; version 2 renames `books` to `shelf`. */
const schema: GraphSchema<TestGraph> = {
  key: 'test.graph',
  version: 2,
  migrations: {
    1: (s) => {
      const { books, ...rest } = s as { books: string[]; xp: number };
      return { ...rest, shelf: books };
    },
  },
  isValid: isTestGraph,
};

const seed = (): TestGraph => ({ shelf: ['crime-and-punishment'], xp: 388 });

function stored(kv: KeyValueStore): unknown {
  const raw = kv.getItemSync(schema.key);
  return raw === null ? null : JSON.parse(raw);
}

describe('Mock_Backend graph persistence', () => {
  let log: jest.Mock;
  beforeEach(() => {
    log = jest.fn();
  });

  test('the first launch starts from the seed and saves it', async () => {
    const kv = createMemoryKeyValueStore();
    const graph = await loadGraphStore(schema, { kv, seed, log });
    expect(graph.get()).toEqual(seed());
    expect(stored(kv)).toEqual({ version: 2, state: seed() });
    expect(log).not.toHaveBeenCalled();
  });

  test('each change is saved, and the next launch loads the latest graph', async () => {
    const kv = createMemoryKeyValueStore();
    const graph = await loadGraphStore(schema, { kv, seed, log });
    await graph.update((g) => ({ ...g, xp: g.xp + 30 }));
    expect(stored(kv)).toEqual({ version: 2, state: { shelf: ['crime-and-punishment'], xp: 418 } });
    await graph.update((g) => ({ ...g, shelf: [...g.shelf, 'green-mummy'], yearOn: true }));

    const relaunched = await loadGraphStore(schema, { kv, seed: () => ({ shelf: [], xp: 0 }), log });
    expect(relaunched.get()).toEqual({ shelf: ['crime-and-punishment', 'green-mummy'], xp: 418, yearOn: true });
  });

  test('returning the same graph is no change and writes nothing', async () => {
    const kv = createMemoryKeyValueStore();
    const graph = await loadGraphStore(schema, { kv, seed, log });
    const setItem = jest.spyOn(kv, 'setItem');
    const before = graph.get();
    await expect(graph.update((g) => g)).resolves.toBe(before);
    expect(setItem).not.toHaveBeenCalled();
  });

  test('changes made together are saved in order, ending with the latest', async () => {
    const kv = createMemoryKeyValueStore();
    const graph = await loadGraphStore(schema, { kv, seed, log });
    void graph.update((g) => ({ ...g, xp: 1 }));
    void graph.update((g) => ({ ...g, xp: g.xp + 1 }));
    await graph.flush();
    expect(graph.get().xp).toBe(2);
    expect(stored(kv)).toEqual({ version: 2, state: { shelf: ['crime-and-punishment'], xp: 2 } });
  });

  test('an older graph migrates on load and is saved at the current version', async () => {
    const kv = createMemoryKeyValueStore({
      [schema.key]: JSON.stringify({ version: 1, state: { books: ['emma'], xp: 5 } }),
    });
    const graph = await loadGraphStore(schema, { kv, seed, log });
    expect(graph.get()).toEqual({ shelf: ['emma'], xp: 5 });
    expect(stored(kv)).toEqual({ version: 2, state: { shelf: ['emma'], xp: 5 } });
  });

  test.each([
    ['not JSON', '{oops'],
    ['no envelope', JSON.stringify({ shelf: [], xp: 0 })],
    ['a newer version', JSON.stringify({ version: 3, state: { shelf: [], xp: 0 } })],
    ['an invalid graph', JSON.stringify({ version: 2, state: { shelf: 'none' } })],
  ])('a stored graph with %s is replaced by the seed, with the error logged', async (_label, raw) => {
    const kv = createMemoryKeyValueStore({ [schema.key]: raw });
    const graph = await loadGraphStore(schema, { kv, seed, log });
    expect(graph.get()).toEqual(seed());
    expect(stored(kv)).toEqual({ version: 2, state: seed() });
    expect(log).toHaveBeenCalledTimes(1);
  });

  test('a failed save is logged and the change stays in memory', async () => {
    const kv = createMemoryKeyValueStore();
    const graph = await loadGraphStore(schema, { kv, seed, log });
    jest.spyOn(kv, 'setItem').mockRejectedValueOnce(new Error('disk full'));
    await graph.update((g) => ({ ...g, xp: 0 }));
    expect(graph.get().xp).toBe(0);
    expect(log).toHaveBeenCalledWith('could not save "test.graph"', expect.any(Error));
    await graph.update((g) => ({ ...g, xp: 7 }));
    expect(stored(kv)).toEqual({ version: 2, state: { shelf: ['crime-and-punishment'], xp: 7 } });
  });

  test('the app store saves the graph through expo-sqlite/kv-store', async () => {
    const graph = await loadGraphStore(schema, { kv: appKeyValueStore, seed, log });
    await graph.update((g) => ({ ...g, xp: 400 }));
    const raw = Storage.getItemSync(schema.key);
    expect(raw === null ? null : decodeGraph(schema, raw)).toEqual({
      ok: true,
      graph: { shelf: ['crime-and-punishment'], xp: 400 },
      fromVersion: 2,
    });
  });

  test('encode and decode give back the same graph', () => {
    const g: TestGraph = { shelf: ['a', 'b'], xp: 12, yearOn: false };
    expect(decodeGraph(schema, encodeGraph(schema, g))).toEqual({ ok: true, graph: g, fromVersion: 2 });
  });
});
