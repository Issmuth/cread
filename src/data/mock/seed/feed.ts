/**
 * Seed_Data: the friends feed.
 *
 * Source: design/index.html lines 291-293 (#today, "Friends" block), newest first: PixelPioneer
 * (34 pages today, 2 h ago, 3 kudos), Irisftw (this morning, 7 kudos), Marlow_reads (yesterday,
 * 1 kudos). The User has given no kudos.
 */
import type { FeedRecord } from '../graph';
import { R } from './readers';
import { DAY, HOUR, type SeedTime } from './seedTime';

export function seedFeed(time: SeedTime): FeedRecord[] {
  return [
    {
      id: 'feed-pixel-mummy',
      from: R.pixel,
      event: { kind: 'finishedPart', part: 1, bookId: 'mummy' },
      pagesToday: 34,
      at: time.hoursAgo(2),
      kudos: { count: 3, given: false },
    },
    {
      // "This morning": earlier today than the item above (06:41 on the Demo_Date).
      id: 'feed-iris-streak',
      from: R.iris,
      event: { kind: 'streak', days: 30 },
      at: time.hoursAgo(3),
      kudos: { count: 7, given: false },
    },
    {
      id: 'feed-marlow-rereading',
      from: R.marlow,
      event: { kind: 'rereading', checkpointPage: 30 },
      at: time.now - DAY - HOUR,
      kudos: { count: 1, given: false },
    },
  ];
}
