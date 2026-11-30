import { QueryClient, QueryObserver, type QueryKey } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react-native';
import { readdirSync, readFileSync } from 'fs';
import { join } from 'path';

import { setRepositoriesForTesting } from '@/data/registry';
import type { Repositories } from '@/data/repositories';

import { useReaderCard, useSaveCardMutation } from './hooks/account';
import { useBuyFreezeMutation, useStreak } from './hooks/progress';
import { COALESCE_MS, INVALIDATES, invalidateAfter, MUTATION_NAMES, type MutationName } from './invalidation';
import { AREAS, keys, type Area } from './keys';
import { installTestRepositories, queryWrapper, testQueryClient } from './testing';
import { createMockBackend } from '@/data/mock/createMockBackend';
import { createMemoryKeyValueStore } from '@/data/keyValueStore';
import { createPinnedClock } from '@/data/mock/clock';
import { TEST_LATENCY } from '@/data/mock/latency';
import { rng } from '@/engines/rng';
import { DEMO_NOW } from '../../jest/demoDate';

const HOOKS_DIR = join(__dirname, 'hooks');

function hookSources(): string[] {
  return readdirSync(HOOKS_DIR)
    .filter((f) => f.endsWith('.ts') && !f.endsWith('.test.ts'))
    .map((f) => readFileSync(join(HOOKS_DIR, f), 'utf8'));
}

/** True when a query under `area` is matched by one of the mutation's keys. */
function covers(name: MutationName, area: Area): boolean {
  return INVALIDATES[name].some((key) => key.length === 1 && key[0] === area);
}

afterEach(() => setRepositoriesForTesting(null));

describe('every mutation goes through the invalidation table (74.7)', () => {
  test('each table entry has exactly one hook, and hooks never call useMutation or useQuery directly', () => {
    const sources = hookSources();
    const used = sources.flatMap((src) =>
      [...src.matchAll(/useRepoMutation(?:<[^>]*>)?\(\s*'([\w.]+)'/g)].map((m) => m[1]),
    );
    expect([...used].sort()).toEqual([...MUTATION_NAMES].sort());
    for (const src of sources) expect(src).not.toMatch(/\buse(Mutation|Query)\(/);
  });

  test('each table entry names a repository method', async () => {
    const repos = await installTestRepositories();
    for (const name of MUTATION_NAMES) {
      const [repo, method] = name.split('.') as [keyof Repositories, string];
      expect([name, typeof (repos[repo] as unknown as Record<string, unknown>)[method]]).toEqual([name, 'function']);
    }
  });

  test('every key in the table is under a known area', () => {
    for (const name of MUTATION_NAMES) {
      for (const key of INVALIDATES[name]) expect(AREAS).toContain(key[0]);
    }
  });

  test.each(MUTATION_NAMES)('invalidateAfter(%s) invalidates exactly the listed areas', async (name) => {
    const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
    const probe = (area: Area): QueryKey => [area, 'probe'];
    for (const area of AREAS) client.setQueryData(probe(area), 1);
    await invalidateAfter(client, name);
    for (const area of AREAS) {
      const listed = INVALIDATES[name].some((key) => key[0] === area);
      expect([area, client.getQueryState(probe(area))?.isInvalidated]).toEqual([area, listed]);
    }
    client.clear();
  });
});

describe('cross-screen consistency rules are in the table (Requirement 75)', () => {
  const rules: readonly [string, readonly MutationName[], readonly Area[]][] = [
    ['75.1 face or photo', ['profile.saveCard'], ['profile', 'friend', 'feed', 'race', 'league', 'club', 'note', 'exchange', 'swap', 'chat']],
    [
      '75.2 Paper_Shelf',
      ['exchange.addPaperBook', 'exchange.updatePaperBook', 'exchange.removePaperBook', 'exchange.answer', 'exchange.recordHandover'],
      ['exchange', 'shelf', 'friend'],
    ],
    ['75.3 Swap_Requests', ['exchange.ask', 'exchange.withdraw', 'exchange.answer'], ['exchange', 'inbox']],
    [
      '75.4 Swaps, Meet_Ups, handovers',
      ['exchange.answer', 'chat.propose', 'chat.agree', 'chat.declineProposal', 'exchange.recordHandover', 'swap.callOff'],
      ['swap', 'chat', 'exchange', 'inbox'],
    ],
    ['75.5 clubs', ['club.join', 'club.create', 'club.leave'], ['club']],
    ['75.6 reading', ['reading.recordPageTurn'], ['reading', 'streak', 'quest', 'race', 'catalogue', 'shelf']],
    ['75.7 block and unblock', ['friend.block', 'friend.unblock'], ['friend', 'feed', 'race', 'league', 'club', 'note', 'exchange', 'swap', 'chat']],
  ];

  test.each(rules)('%s', (_rule, names, areas) => {
    for (const name of names) for (const area of areas) expect([name, area, covers(name, area)]).toEqual([name, area, true]);
  });

  test('a new or ended session refreshes every area', () => {
    for (const name of ['auth.signUp', 'auth.logIn', 'auth.signInWithProvider', 'auth.deleteAccount'] as const) {
      for (const area of AREAS) expect([name, area, covers(name, area)]).toEqual([name, area, true]);
    }
  });
});

describe('a mutation shows on every query of the data at once (74.7, 75)', () => {
  test('buying a freeze refetches the shown streak', async () => {
    // the seeded store is full (2, UI review): spend one so there is room to buy
    const backend = await createMockBackend({ kv: createMemoryKeyValueStore(), clock: createPinnedClock(DEMO_NOW), latency: TEST_LATENCY, rng: rng(7) });
    await backend.store.update((g) => ({ ...g, streak: { ...g.streak, freezes: 1 } }));
    await installTestRepositories(backend.repositories);
    const client = testQueryClient();
    const { result } = await renderHook(() => ({ streak: useStreak(), buy: useBuyFreezeMutation() }), {
      wrapper: queryWrapper(client),
    });
    await waitFor(() => expect(result.current.streak.data).toBeDefined());
    const before = result.current.streak.data?.freezes ?? 0;
    await act(async () => {
      await result.current.buy.mutateAsync();
    });
    expect(result.current.streak.data?.freezes).toBe(before + 1);
    client.clear();
  });

  test('a saved card shows its new name and face (75.1)', async () => {
    await installTestRepositories();
    const client = testQueryClient();
    const { result } = await renderHook(() => ({ card: useReaderCard(), save: useSaveCardMutation() }), {
      wrapper: queryWrapper(client),
    });
    await waitFor(() => expect(result.current.card.data).toBeDefined());
    const face = { kind: 'colour', colour: 'moss' } as const;
    await act(async () => {
      await result.current.save.mutateAsync({ name: 'night_owl', face });
    });
    expect(result.current.card.data).toMatchObject({ name: 'night_owl', face });
    expect(client.getQueryState(keys.profile.card())?.isInvalidated).toBe(false);
    client.clear();
  });
});

describe('page turns refetch once they pause (found on a device)', () => {
  test('five turns mark the reading queries stale at once and refetch the shown ones once', async () => {
    jest.useFakeTimers();
    const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity, staleTime: Infinity, retry: false } } });
    let fetches = 0;
    const observer = new QueryObserver(client, { queryKey: ['reading', 'probe'], queryFn: async () => ++fetches });
    const stop = observer.subscribe(() => {});
    await jest.advanceTimersByTimeAsync(0);
    expect(fetches).toBe(1);
    for (let i = 0; i < 5; i++) {
      await invalidateAfter(client, 'reading.recordPageTurn');
      await invalidateAfter(client, 'reading.savePosition');
      await jest.advanceTimersByTimeAsync(COALESCE_MS / 2);
    }
    expect(client.getQueryState(['reading', 'probe'])?.isInvalidated).toBe(true);
    expect(fetches).toBe(1);
    await jest.advanceTimersByTimeAsync(COALESCE_MS);
    expect(fetches).toBe(2);
    stop();
    client.clear();
    jest.useRealTimers();
  });
});
