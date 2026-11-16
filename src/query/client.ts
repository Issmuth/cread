/**
 * The QueryClient. The defaults suit the in-process Mock_Backend: data changes only through mutations,
 * which invalidate what they change (74.7), so cached data stays fresh for a while; a failure is shown
 * at once with "Try again" (74.9) instead of being retried behind a placeholder; and queries run
 * whether or not the device is online, because the Mock_Backend needs no network.
 */
import { QueryClient } from '@tanstack/react-query';

/** How long a query's data counts as fresh before a newly mounted screen refetches it. */
export const STALE_TIME_MS = 30_000;

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: STALE_TIME_MS,
        retry: false,
        networkMode: 'always',
        refetchOnWindowFocus: false,
        refetchOnReconnect: false,
      },
      mutations: {
        retry: false,
        networkMode: 'always',
      },
    },
  });
}

/** The app's one QueryClient, provided by the root layout. */
export const appQueryClient = createQueryClient();
