/**
 * Registry readiness for the Query_Layer. The registry builds the repositories asynchronously at
 * start-up (74.4); every query and mutation function awaits it here, so a query started on the first
 * frame waits for the Mock_Backend to load instead of throwing. A failed start-up rejects the waiting
 * query (shown as "This did not load.", 74.9) and the next call tries again.
 */
import { useEffect, useState } from 'react';

import { initRepositories } from '@/data/registry';
import type { Repositories } from '@/data/repositories';

/** The repositories chosen at start-up, once they are ready. */
export function repositories(): Promise<Repositories> {
  return initRepositories();
}

/**
 * True once the registry's start-up has finished, whether it succeeded or failed (a failure counts as
 * finished, 2.4). For the start-up gate to compose with the store and font gates.
 */
export function useRepositoriesReady(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    const settle = () => {
      if (live) setReady(true);
    };
    repositories().then(settle, settle);
    return () => {
      live = false;
    };
  }, []);
  return ready;
}
