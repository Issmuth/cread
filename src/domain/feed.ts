/** The friends feed, kudos and nudges (Requirements 27.7, 27.12, 50.3). */
import type { BookId } from './bundledBook';
import type { Kudos } from './common';
import type { ReaderId } from './exchange';
import type { FeedItemId } from './ids';
import type { ReaderSummary } from './readers';
import type { Instant } from './time';

/** The event text of a Feed_Item ("finished Part 1 of The Green Mummy", "reached a 30-day streak", ...). */
export type FeedEvent =
  | { kind: 'finishedPart'; part: number; bookId: BookId }
  | { kind: 'streak'; days: number }
  | { kind: 'rereading'; checkpointPage: number };

/** A Feed_Item: an Other_Reader, the event, its detail and time, and its kudos. */
export interface FeedItem {
  id: FeedItemId;
  from: ReaderSummary;
  event: FeedEvent;
  /** "34 pages today" in the detail line, where the item has one. */
  pagesToday?: number;
  at: Instant;
  kudos: Kudos;
}

/** "Send a nudge" (50.3, 52.2, 55.1). */
export interface Nudge {
  to: ReaderId;
  bookId?: BookId;
}
