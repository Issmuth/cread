/**
 * The Query_Layer: the only way screens and components reach the Repository_Layer (74.5). Query keys
 * are in `keys`, the mutation-to-keys table in `INVALIDATES` (74.6, 74.7).
 */
export { appQueryClient, createQueryClient, STALE_TIME_MS } from './client';
export { errorCodeOf } from './errors';
export { useOffline } from './offline';
/** Log-out against the Cread_API (push token and session); nothing with the Mock_Backend. */
export { appSignOut } from '@/data/registry';
export * from './hooks/account';
export * from './hooks/books';
export * from './hooks/exchange';
export * from './hooks/feed';
export * from './hooks/progress';
export * from './hooks/races';
export * from './hooks/social';
export { invalidateAfter, INVALIDATES, MUTATION_NAMES, type MutationName } from './invalidation';
export { AREAS, EVERY_AREA, keys, type Area } from './keys';
export { useRepositoriesReady } from './ready';
export type { RepoMutationOptions, RepoQueryOptions } from './repoHooks';

