import { DEMO_NOW } from '../../../../jest/demoDate';
import { createLiveClock, createPinnedClock } from '../clock';
import { COVER_KEYS } from '@/data/assets/covers';
import { relativeTime } from '@/engines/format';
import { computeStreak, friendStreak } from '@/engines/streak';
import { spineWidth } from '@/engines/bookArt';

import { BOOKS, META } from './books';
import { CASE } from './case';
import { buildSeedGraph } from './index';
import { DAY } from './seedTime';

describe('seed tables', () => {
  it("holds the Prototype's 47 BOOKS and the 17 of the user's photographs with META, in the cover order", () => {
    expect(Object.keys(BOOKS)).toHaveLength(64);
    expect(Object.keys(META)).toEqual(Object.keys(BOOKS));
    expect(Object.keys(BOOKS)).toEqual([...COVER_KEYS]);
  });

  it('holds all 36 CASE books, each a catalogue book, once', () => {
    expect(CASE).toHaveLength(36);
    expect(new Set(CASE.map(([k]) => k)).size).toBe(36);
    for (const [key] of CASE) expect(BOOKS).toHaveProperty(key);
  });
});

describe('buildSeedGraph at the Demo_Date', () => {
  const graph = buildSeedGraph(createPinnedClock(DEMO_NOW));

  it('seeds the streak of 28.18: 14 days, Friend_Streak 9 with PixelPioneer', () => {
    const info = computeStreak(graph.streak, DEMO_NOW);
    expect(info.current).toBe(14);
    expect(info.longest).toBe(14);
    expect(info.freezes).toBe(2);
    expect(info.xpBalance).toBe(388);
    expect(graph.streak.frozen).toEqual(['2027-04-07']);
    expect(friendStreak(graph.streak, graph.readerDays.pixel, DEMO_NOW)).toBe(9);
  });

  it('seeds the nine Inbox_Items of 30.2 newest first, three unread (30.8)', () => {
    expect(graph.inbox.map((i) => relativeTime(i.createdAt, DEMO_NOW))).toEqual([
      '10 min ago',
      '1 h ago',
      '2 h ago',
      '3 h ago',
      '3 h ago',
      'Yesterday',
      'Yesterday',
      'Yesterday',
      '2 days ago',
    ]);
    const times = graph.inbox.map((i) => i.createdAt);
    expect([...times].sort((a, b) => b - a)).toEqual(times);
    expect(graph.inbox.filter((i) => !i.read).map((i) => i.kind)).toEqual(['checkpoint', 'nudge', 'swap_request']);
  });

  it("seeds Irisftw's Checkpoint at page 120 of Crime and Punishment (41.7)", () => {
    const [cp] = graph.checkpoints.all;
    expect(cp).toMatchObject({ bookId: 'crime', page: 120, setBy: 'iris', rightIndex: 1, answerPage: 117 });
    expect(cp.answers[cp.rightIndex]).toBe("Razumikhin's");
  });

  it('seeds the User of 77.1', () => {
    const page = (id: string) => graph.reading.find((r) => r.bookId === id)?.furthestPage;
    // Dracula is Night Shift's book, so it is on Reading (UI review)
    expect(graph.library.reading).toEqual(['crime', 'mummy', 'pride', 'dracula']);
    expect([page('crime'), page('mummy'), page('pride')]).toEqual([112, 160, 14]);
    expect(graph.library.finished).toHaveLength(5);
    expect(graph.library.upNext.day).toHaveLength(8);
    expect(graph.library.upNext.night).toHaveLength(9);
    expect(graph.exchange.paperBooks.filter((b) => b.owner === graph.userId)).toHaveLength(6);
    expect(graph.clubs.mine).toEqual(['nightshift']);
    const ranked = [...graph.league.rows].sort((a, b) => b.xp - a.xp);
    expect(ranked).toHaveLength(30);
    expect(ranked.findIndex((r) => r.readerId === graph.userId) + 1).toBe(7);
    expect(graph.exchange.nextSwapNo).toBe(7);
  });

  it('is plain JSON', () => {
    expect(JSON.parse(JSON.stringify(graph))).toEqual(graph);
  });
});

describe('buildSeedGraph', () => {
  it('is deterministic for a pinned clock', () => {
    expect(buildSeedGraph(createPinnedClock(DEMO_NOW))).toEqual(buildSeedGraph(createPinnedClock(DEMO_NOW)));
  });

  it('keeps relative ages on a live clock (77.4)', () => {
    const later = DEMO_NOW + 10 * DAY;
    const live = buildSeedGraph(createLiveClock(() => later));
    const pinned = buildSeedGraph(createPinnedClock(DEMO_NOW));
    expect(live.inbox.map((i) => later - i.createdAt)).toEqual(pinned.inbox.map((i) => DEMO_NOW - i.createdAt));
    expect(computeStreak(live.streak, later).current).toBe(14);
    expect(live.account.card.admitted).toBe('2027-04-09');
  });

  it('offers the year-on Finished shelf of the 36 CASE books (77.5)', () => {
    const finished = buildSeedGraph(createPinnedClock(DEMO_NOW), { yearOn: true }).library.finished;
    expect(finished.map((f) => f.bookId)).toEqual(CASE.map(([k]) => k));
    expect(finished[0].finishedOn).toBe('2027-03-01');
    expect(finished[35].finishedOn).toBe('2028-04-01');
  });
});

describe('spineWidth', () => {
  it('widens a Spine with the book: 12 + 0.9 √pages within 16 to 44 pt', () => {
    expect(spineWidth(28)).toBe(17);
    expect(spineWidth(430)).toBe(31);
    expect(spineWidth(1463)).toBe(44);
    expect(spineWidth(0)).toBe(16);
  });
});
