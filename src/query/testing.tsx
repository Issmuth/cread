/**
 * Test_Suite helpers for the Query_Layer: a Mock_Backend on a pinned clock with 0 ms latency, put in
 * the registry, and a QueryClient with the app's defaults and no garbage-collection timers.
 * Imported by tests only.
 */
import { QueryClientProvider, type QueryClient } from '@tanstack/react-query';
import type { ReactNode } from 'react';

import { DEMO_NOW } from '../../jest/demoDate';

import { createMemoryKeyValueStore } from '@/data/keyValueStore';
import { createPinnedClock } from '@/data/mock/clock';
import { createMockBackend } from '@/data/mock/createMockBackend';
import { TEST_LATENCY } from '@/data/mock/latency';
import { setRepositoriesForTesting } from '@/data/registry';
import type { Repositories } from '@/data/repositories';
import { rng } from '@/engines/rng';
import { ThemeProvider } from '@/theme/ThemeProvider';

import { createQueryClient } from './client';

/** Fresh Seed_Data repositories with 0 ms latency and no failures. */
export async function seedRepositories(): Promise<Repositories> {
  const backend = await createMockBackend({
    kv: createMemoryKeyValueStore(),
    clock: createPinnedClock(DEMO_NOW),
    latency: TEST_LATENCY,
    rng: rng(7),
  });
  return backend.repositories;
}

/** Puts `repositories` (fresh Seed_Data by default) in the registry and returns them. */
export async function installTestRepositories(repositories?: Repositories): Promise<Repositories> {
  const repos = repositories ?? (await seedRepositories());
  setRepositoriesForTesting(repos);
  return repos;
}

export function testQueryClient(): QueryClient {
  const client = createQueryClient();
  const defaults = client.getDefaultOptions();
  client.setDefaultOptions({
    queries: { ...defaults.queries, gcTime: Infinity },
    mutations: { ...defaults.mutations, gcTime: Infinity },
  });
  return client;
}

/** The providers a screen section has in the app: the QueryClient and the theme. */
export function queryWrapper(client: QueryClient) {
  return function QueryWrapper({ children }: { readonly children: ReactNode }) {
    return (
      <QueryClientProvider client={client}>
        <ThemeProvider>{children}</ThemeProvider>
      </QueryClientProvider>
    );
  };
}
