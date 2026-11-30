import { QueryClient } from '@tanstack/react-query';

import { createMemoryReadingOutbox } from '@/data/readingOutbox';
import type { Repositories } from '@/data/repositories';
import { RepoError, unreachableError } from '@/data/repositories/errors';
import type { ReadingState, StreakInfo, TodaySummary } from '@/domain';
import { toISODate } from '@/engines/calendarDay';
import { computeStreak } from '@/engines/streak';

import { DEMO_NOW } from '../../jest/demoDate';
import { keys } from './keys';
import { createReadingOutbox } from './outbox';

const BOOK = 'crime';
const today = toISODate(DEMO_NOW);

function setup() {
  let online = true;
  const sent: unknown[][] = [];
  const reach = <T>(call: unknown[], value: T): Promise<T> => {
    if (!online) return Promise.reject(unreachableError());
    sent.push(call);
    return Promise.resolve(value);
  };
  const repos = {
    reading: {
      recordPageTurn: (bookId: string, page: number, at?: number) =>
        reach(at === undefined ? ['turn', page] : ['turn', page, at], { bookId, furthestPage: page, positionOffset: 0 }),
      savePosition: (bookId: string, offset: number) => reach(['position', offset], { bookId, furthestPage: 0, positionOffset: offset }),
    },
    shelf: {
      markFinished: (bookId: string) =>
        online && bookId === 'gone' ? Promise.reject(new RepoError('not_found', 'gone')) : reach(['finished', bookId], { bookId, finishedOn: today }),
    },
  } as unknown as Repositories;
  // no garbage-collection timers, so the test run ends
  const client = new QueryClient({ defaultOptions: { queries: { gcTime: Infinity } } });
  client.setQueryData<ReadingState>(keys.reading.state(BOOK), { bookId: BOOK, furthestPage: 4, positionOffset: 0 });
  client.setQueryData<TodaySummary>(keys.reading.today(), {
    date: today,
    pagesRead: 8,
    currentBookId: BOOK,
    activeMinutes: 10,
    xpEarned: 0,
    readingPace: 1.5,
  });
  client.setQueryData<StreakInfo>(keys.streak.info(), computeStreak({ lit: [], frozen: [], freezes: 0, longest: 0, xpBalance: 0 }, DEMO_NOW));
  const db = createMemoryReadingOutbox();
  let now = DEMO_NOW;
  const outbox = createReadingOutbox(client, {
    db,
    owner: () => 'me',
    repositories: () => Promise.resolve(repos),
    now: () => now,
    dailyGoal: () => 10,
  });
  return {
    outbox,
    client,
    sent,
    setOnline: (on: boolean) => {
      online = on;
    },
    tick: (ms: number) => {
      now += ms;
    },
  };
}

describe('reading outbox (UI review: reading offline)', () => {
  it('sends straight through while the server answers, keeping nothing', async () => {
    const t = setup();
    await t.outbox.recordPageTurn(BOOK, 5);
    expect(t.sent).toEqual([['turn', 5]]);
    expect(t.outbox.waiting()).toBe(0);
  });

  it('keeps turns made offline, and moves the goal ring and the streak at once', async () => {
    const t = setup();
    t.setOnline(false);
    expect((await t.outbox.recordPageTurn(BOOK, 5)).furthestPage).toBe(5);
    expect(t.client.getQueryData<StreakInfo>(keys.streak.info())?.litToday).toBe(false);
    await t.outbox.recordPageTurn(BOOK, 6);
    expect(t.outbox.waiting()).toBe(2);
    expect(t.client.getQueryData<TodaySummary>(keys.reading.today())?.pagesRead).toBe(10);
    expect(t.client.getQueryData<StreakInfo>(keys.streak.info())).toMatchObject({ litToday: true, current: 1 });
    expect(t.client.getQueryData<ReadingState>(keys.reading.state(BOOK))?.furthestPage).toBe(6);
    expect(t.sent).toEqual([]);
  });

  it('sends what waits in order, with when each page was read, once the server answers', async () => {
    const t = setup();
    t.setOnline(false);
    await t.outbox.recordPageTurn(BOOK, 5);
    t.tick(60_000);
    await t.outbox.savePosition(BOOK, 100);
    await t.outbox.savePosition(BOOK, 200);
    await t.outbox.recordPageTurn(BOOK, 6);
    await t.outbox.flush();
    expect(t.outbox.waiting()).toBe(3);
    t.setOnline(true);
    await t.outbox.flush();
    expect(t.sent).toEqual([
      ['turn', 5, DEMO_NOW],
      ['position', 200],
      ['turn', 6, DEMO_NOW + 60_000],
    ]);
    expect(t.outbox.waiting()).toBe(0);
  });

  it('queues a turn behind waiting ones even when the server answers, so no page counts on the wrong day', async () => {
    const t = setup();
    t.setOnline(false);
    await t.outbox.recordPageTurn(BOOK, 5);
    t.setOnline(true);
    await t.outbox.recordPageTurn(BOOK, 6);
    await t.outbox.flush();
    expect(t.sent).toEqual([
      ['turn', 5, DEMO_NOW],
      ['turn', 6, DEMO_NOW],
    ]);
  });

  it('drops an action the server refuses for good', async () => {
    const t = setup();
    t.setOnline(false);
    await t.outbox.markFinished('gone');
    t.setOnline(true);
    await t.outbox.flush();
    expect(t.outbox.waiting()).toBe(0);
  });
});
