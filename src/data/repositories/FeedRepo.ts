import type { FeedItem, FeedItemId, Kudos, Nudge } from '@/domain';

/** The friends feed, kudos and nudges (Requirements 27.7, 27.12, 50.3, 52.2, 55.1). */
export interface FeedRepo {
  /** Feed_Items newest first; at most `limit` of them when given (27.12). */
  list(limit?: number): Promise<FeedItem[]>;
  /** Gives or takes back kudos on a Feed_Item (27.7). */
  setKudos(id: FeedItemId, given: boolean): Promise<Kudos>;
  /** "Send a nudge" (50.3). */
  nudge(nudge: Nudge): Promise<void>;
}
