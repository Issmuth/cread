/**
 * FeedRepo on the Mock_Backend (Requirements 27.7, 27.12, 50.3).
 *
 * Feed_Items are listed newest first, without blocked readers. Kudos toggle once per item and add
 * to the "kudos given" seal (62.5). A nudge is checked and sent; the Mock_Backend keeps no record
 * of it, as no screen reads nudges sent back.
 */
import type { FeedItem, FeedItemId, Kudos, Nudge } from '@/domain';
import type { FeedRepo } from '../../repositories';
import { fail, found, mutate, type MockContext } from '../context';
import { catalogueBook, readerSummary } from '../derive';
import type { FeedRecord, MockGraph } from '../graph';
import { countKudosGiven } from './seal';
const item = (g: MockGraph, r: FeedRecord): FeedItem => ({
  id: r.id,
  from: readerSummary(g, r.from),
  event: r.event,
  ...(r.pagesToday !== undefined ? { pagesToday: r.pagesToday } : {}),
  at: r.at,
  kudos: { ...r.kudos },
});
export function createFeedRepo(ctx: MockContext): FeedRepo {
  return {
    async list(limit?: number): Promise<FeedItem[]> {
      if (limit !== undefined && (!Number.isInteger(limit) || limit < 0)) fail('invalid_input', 'The limit is a whole number');
      const g = ctx.store.get();
      const items = g.feed
        .filter((r) => !g.blocked.includes(r.from))
        .map((r, i) => ({ r, i }))
        .sort((a, b) => b.r.at - a.r.at || a.i - b.i)
        .map(({ r }) => item(g, r));
      return limit === undefined ? items : items.slice(0, limit);
    },
    async setKudos(id: FeedItemId, given: boolean): Promise<Kudos> {
      return mutate(ctx, (g) => {
        const record = found(
          g.feed.find((r) => r.id === id),
          `Feed item "${id}"`
        );
        if (record.kudos.given !== given) {
          record.kudos = { count: Math.max(0, record.kudos.count + (given ? 1 : -1)), given };
          countKudosGiven(g, given ? 1 : -1);
        }
        return { ...record.kudos };
      });
    },
    async nudge(nudge: Nudge): Promise<void> {
      const g = ctx.store.get();
      if (nudge.to === g.userId) fail('invalid_input', 'The User cannot nudge themselves');
      readerSummary(g, nudge.to);
      if (g.blocked.includes(nudge.to)) fail('conflict', 'The reader is blocked');
      if (nudge.bookId !== undefined) catalogueBook(g, nudge.bookId);
    },
  };
}
