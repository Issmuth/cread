/**
 * The two building blocks of every Query_Layer hook. `useRepoQuery` reads a repository once the
 * registry is ready, and listens to the cache only while its screen is in view (`useQueryScreenInView`);
 * `useRepoMutation` writes through one and, on success, applies the mutation's
 * entry of the invalidation table (74.7). No hook calls `useQuery` or `useMutation` directly.
 */
import {
  useMutation,
  useQuery,
  type QueryKey,
  type UseMutationOptions,
  type UseMutationResult,
  type UseQueryOptions,
  type UseQueryResult,
} from '@tanstack/react-query';

import type { Repositories } from '@/data/repositories';

import { invalidateAfter, type MutationName } from './invalidation';
import { repositories } from './ready';
import { useQueryScreenInView } from './screenSubscribed';

export type RepoQueryOptions<T> = Omit<UseQueryOptions<T, Error, T, QueryKey>, 'queryKey' | 'queryFn'>;

export function useRepoQuery<T>(
  queryKey: QueryKey,
  read: (repos: Repositories) => Promise<T>,
  options?: RepoQueryOptions<T>,
): UseQueryResult<T, Error> {
  const inView = useQueryScreenInView();
  return useQuery({
    ...options,
    subscribed: options?.subscribed ?? inView,
    queryKey,
    queryFn: async () => read(await repositories()),
  });
}

export type RepoMutationOptions<TData, TVars, TContext = unknown> = Omit<
  UseMutationOptions<TData, Error, TVars, TContext>,
  'mutationFn' | 'mutationKey'
>;

export function useRepoMutation<TVars, TData, TContext = unknown>(
  name: MutationName,
  write: (repos: Repositories, vars: TVars) => Promise<TData>,
  options?: RepoMutationOptions<TData, TVars, TContext>,
): UseMutationResult<TData, Error, TVars, TContext> {
  return useMutation({
    ...options,
    mutationKey: [name],
    mutationFn: async (vars: TVars) => write(await repositories(), vars),
    onSuccess: async (data, vars, onMutateResult, context) => {
      await invalidateAfter(context.client, name);
      await options?.onSuccess?.(data, vars, onMutateResult, context);
    },
  });
}
