/**
 * Kudos on a Feed_Item: the one optimistic mutation (27.7). The pressed state and count change in every
 * cached feed list on the press; if the Repository_Layer rejects the change, that item returns to the
 * state and count it had before the press (27.13) and `kudosFailedOn` names it for the error line.
 * The line lasts until the next kudos press (which starts a new mutation) or until the Today_Screen
 * unmounts the hook.
 */
import type { QueryClient, UseMutationResult } from '@tanstack/react-query';

import type { FeedItem, FeedItemId, Kudos } from '@/domain';

import { keys } from '../keys';
import { useRepoMutation } from '../repoHooks';

export interface KudosChange {
  readonly id: FeedItemId;
  readonly given: boolean;
}

/** The kudos of the item before the press; absent when no cached list held the item. */
interface KudosRollback {
  readonly before?: Kudos;
}

/** `kudos` after changing `given` to `next`: the count moves by 1 only when the state changes. */
export function toggledKudos(kudos: Kudos, next: boolean): Kudos {
  if (kudos.given === next) return kudos;
  return { given: next, count: Math.max(0, kudos.count + (next ? 1 : -1)) };
}

function setItemKudos(client: QueryClient, id: FeedItemId, change: (kudos: Kudos) => Kudos): void {
  client.setQueriesData<FeedItem[]>({ queryKey: keys.feed.all }, (list) =>
    list?.map((item) => (item.id === id ? { ...item, kudos: change(item.kudos) } : item)),
  );
}

function cachedKudos(client: QueryClient, id: FeedItemId): Kudos | undefined {
  for (const [, list] of client.getQueriesData<FeedItem[]>({ queryKey: keys.feed.all })) {
    const item = list?.find((x) => x.id === id);
    if (item) return item.kudos;
  }
  return undefined;
}

export type FeedKudosMutation = UseMutationResult<Kudos, Error, KudosChange, KudosRollback>;

export function useFeedKudosMutation(): FeedKudosMutation {
  return useRepoMutation<KudosChange, Kudos, KudosRollback>('feed.setKudos', (r, v) => r.feed.setKudos(v.id, v.given), {
    onMutate: async ({ id, given }, { client }) => {
      // A feed refetch in flight would overwrite the optimistic state with the old one.
      await client.cancelQueries({ queryKey: keys.feed.all });
      const before = cachedKudos(client, id);
      setItemKudos(client, id, (kudos) => toggledKudos(kudos, given));
      return { before };
    },
    onError: (_error, { id }, rollback, { client }) => {
      const before = rollback?.before;
      if (before) setItemKudos(client, id, () => before);
    },
  });
}

/** The Feed_Item whose last kudos change was rejected, for its error line (27.13); else null. */
export function kudosFailedOn(mutation: Pick<FeedKudosMutation, 'isError' | 'variables'>): FeedItemId | null {
  return mutation.isError && mutation.variables ? mutation.variables.id : null;
}
