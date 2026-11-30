import { QueryClient } from '@tanstack/react-query';

import { createMemoryQueryCacheDb } from '@/data/queryCacheDb';
import { RepoError, unreachableError } from '@/data/repositories/errors';

import { isKept, startOfflineCache, useOfflineStore } from './offline';

function setup(owner: string | null = 'ann@example.com') {
  const db = createMemoryQueryCacheDb();
  let who = owner;
  const listeners = new Set<(o: string | null) => void>();
  const options = {
    db,
    owner: () => who,
    onOwnerChange: (l: (o: string | null) => void) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  };
  const switchTo = (o: string | null) => {
    who = o;
    for (const l of listeners) l(o);
  };
  return { db, options, switchTo };
}

const client = () => new QueryClient({ defaultOptions: { queries: { retry: false } } });

beforeEach(() => {
  jest.useFakeTimers();
  useOfflineStore.setState({ offline: false });
});
afterEach(() => jest.useRealTimers());

describe('the offline copy', () => {
  it('keeps what loaded and gives it back to the next start', async () => {
    const { db, options } = setup();
    const first = client();
    const stop = startOfflineCache(first, options);
    await first.fetchQuery({ queryKey: ['race', 'list'], queryFn: async () => [{ id: 'r1' }] });
    jest.advanceTimersByTime(1500);
    stop();

    const next = client();
    const stopNext = startOfflineCache(next, options);
    expect(next.getQueryData(['race', 'list'])).toEqual([{ id: 'r1' }]);
    // the kept data is stale, so screens still ask the server
    expect(next.getQueryCache().find({ queryKey: ['race', 'list'] })?.state.isInvalidated).toBe(true);
    stopNext();
    expect(db.read('ann@example.com', 0)).toHaveLength(1);
  });

  it('does not keep searches', async () => {
    expect(isKept({ queryKey: ['catalogue', 'search', 'dracula'] })).toBe(false);
    expect(isKept({ queryKey: ['shelf', 'library', 'day'] })).toBe(true);
  });

  it('forgets the last account’s copy when someone else signs in', async () => {
    const { db, options, switchTo } = setup();
    const c = client();
    const stop = startOfflineCache(c, options);
    await c.fetchQuery({ queryKey: ['friend', 'list'], queryFn: async () => ['bob'] });
    jest.advanceTimersByTime(1500);
    switchTo('cat@example.com');
    expect(db.read('ann@example.com', 0)).toHaveLength(0);
    stop();
  });

  it('marks the app offline when a call cannot reach the server, and online when one gets through', async () => {
    const { options } = setup();
    const c = client();
    const stop = startOfflineCache(c, options);
    await c.fetchQuery({ queryKey: ['inbox', 'list'], queryFn: async () => Promise.reject(unreachableError()) }).catch(() => undefined);
    expect(useOfflineStore.getState().offline).toBe(true);
    await c.fetchQuery({ queryKey: ['inbox', 'list'], queryFn: async () => [] });
    expect(useOfflineStore.getState().offline).toBe(false);
    stop();
  });

  it('does not count a server refusal as offline', async () => {
    const { options } = setup();
    const c = client();
    const stop = startOfflineCache(c, options);
    await c.fetchQuery({ queryKey: ['inbox', 'list'], queryFn: async () => Promise.reject(new RepoError('unavailable')) }).catch(() => undefined);
    expect(useOfflineStore.getState().offline).toBe(false);
    stop();
  });
});
