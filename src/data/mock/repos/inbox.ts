/**
 * InboxRepo on the Mock_Backend (Requirement 30). Reads run the exchange clock step first, so a
 * Swap_Request of the User's that lapsed shows as an inbox item (58.13).
 */
import type { InboxItem, InboxItemId } from '@/domain';

import type { InboxRepo } from '../../repositories';
import { mutate, type MockContext } from '../context';
import { settled } from '../exchangeState';

/** Newest first by creation time; items created at the same moment keep their stored order (30.1). */
export const newestFirst = (items: readonly InboxItem[]): InboxItem[] =>
  items
    .map((item, i) => ({ item, i }))
    .sort((a, b) => b.item.createdAt - a.item.createdAt || a.i - b.i)
    .map(({ item }) => item);

export function createInboxRepo(ctx: MockContext): InboxRepo {
  return {
    async list(): Promise<InboxItem[]> {
      return newestFirst((await settled(ctx)).inbox);
    },

    async unreadCount(): Promise<number> {
      return (await settled(ctx)).inbox.filter((i) => !i.read).length;
    },

    async markRead(ids: readonly InboxItemId[]): Promise<void> {
      const wanted = new Set(ids);
      if (!ctx.store.get().inbox.some((i) => wanted.has(i.id) && !i.read)) return;
      await mutate(ctx, (g) => {
        for (const item of g.inbox) if (wanted.has(item.id)) item.read = true;
      });
    },
  };
}
