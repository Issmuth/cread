/** Contract cases for the catalogue, shelves, reading, streaks, quests, inbox and words (UI Requirements 25 to 46). */
import type { IndexCard } from '@/domain';

import { expectRepoError } from '../expectRepoError';
import type { ContractCaseTable } from '../cases';
import { SEED } from '../seedFacts';

/** Shortest first: by pages, then reading minutes (31.8, 33.1). */
function expectShortestFirst(cards: readonly IndexCard[]): void {
  for (let i = 1; i < cards.length; i += 1) {
    const [a, b] = [cards[i - 1], cards[i]];
    expect(a.pages < b.pages || (a.pages === b.pages && a.readMinutes <= b.readMinutes)).toBe(true);
  }
}

export const READING_CASES: ContractCaseTable = {
  catalogue: (ctx) => {
    it('serves a book and refuses an unknown one with not_found', async () => {
      expect(await ctx.repo().getBook(SEED.books.bundled)).toMatchObject({
        id: SEED.books.bundled,
        pages: SEED.books.crimePages,
      });
      await expectRepoError(ctx.repo().getBook('no-such-book'), 'not_found');
    });

    it('serves books in the order asked, refusing any unknown id', async () => {
      const books = await ctx.repo().getBooks(['dracula', 'crime']);
      expect(books.map((b) => b.id)).toEqual(['dracula', 'crime']);
      await expectRepoError(ctx.repo().getBooks(['crime', 'no-such-book']), 'not_found');
    });

    it('searches titles and authors, shortest first (31.8)', async () => {
      const cards = await ctx.repo().search('drac');
      expect(cards.map((c) => c.bookId)).toContain('dracula');
      const all = await ctx.repo().search('the');
      expectShortestFirst(all);
    });

    it('lists every book, oldest published first', async () => {
      const all = await ctx.repo().listAll();
      expect(all.length).toBeGreaterThan(SEED.library.reading.length);
      expect(all.some((b) => b.id === 'dracula')).toBe(true);
      expect(all.map((b) => b.year)).toEqual([...all.map((b) => b.year)].sort((p, q) => p - q));
    });

    it('finds the best match, or null (57.2)', async () => {
      expect((await ctx.repo().bestMatch('dracula'))?.id).toBe('dracula');
      expect(await ctx.repo().bestMatch('zzzz qqqq xxxx')).toBeNull();
    });

    it('serves the drawers shortest first and three first-book options (33.1, 5.6)', async () => {
      const cards = await ctx.repo().drawer('gothic', 'day');
      expect(cards.length).toBeGreaterThan(0);
      expectShortestFirst(cards);
      expect(await ctx.repo().firstBookOptions('day')).toHaveLength(3);
      expect((await ctx.repo().featured('day')).books.length).toBeGreaterThan(0);
    });
  },

  shelf: (ctx) => {
    it('serves the seeded shelves', async () => {
      const library = await ctx.repo().getLibrary('day');
      expect(library.reading).toEqual(SEED.library.reading);
      expect(library.finished).toHaveLength(SEED.library.finishedCount);
      expect(library.upNext).toEqual(SEED.library.upNextDay);
    });

    it('puts a book on Up next and takes it off again (33.4, 34.5)', async () => {
      const added = await ctx.repo().addToUpNext(SEED.books.notOnAnyShelf);
      expect(added.upNext).toContain(SEED.books.notOnAnyShelf);
      const removed = await ctx.repo().removeFromUpNext(SEED.books.notOnAnyShelf);
      expect(removed.upNext).not.toContain(SEED.books.notOnAnyShelf);
    });

    it('starts reading a book and marks it finished today (25.7, 45.9)', async () => {
      const started = await ctx.repo().addToReading(SEED.books.notOnAnyShelf);
      expect(started.reading).toContain(SEED.books.notOnAnyShelf);
      const finished = await ctx.repo().markFinished(SEED.books.notOnAnyShelf);
      expect(finished).toEqual({
        bookId: SEED.books.notOnAnyShelf,
        finishedOn: SEED.today,
      });
      expect((await ctx.repo().getLibrary('day')).finished.map((f) => f.bookId)).toContain(SEED.books.notOnAnyShelf);
    });

    it('takes a book off Up next when it is started (UI review, 30 Nov)', async () => {
      await ctx.repo().addToUpNext(SEED.books.notOnAnyShelf);
      expect((await ctx.repo().getLibrary('day')).upNext).toContain(SEED.books.notOnAnyShelf);
      const started = await ctx.repo().addToReading(SEED.books.notOnAnyShelf);
      expect(started.reading).toContain(SEED.books.notOnAnyShelf);
      expect(started.upNext).not.toContain(SEED.books.notOnAnyShelf);
      expect((await ctx.repo().getLibrary('night')).upNext).not.toContain(SEED.books.notOnAnyShelf);
    });

    it('refuses an unknown book with not_found', async () => {
      await expectRepoError(ctx.repo().addToReading('no-such-book'), 'not_found');
    });
  },

  reading: (ctx) => {
    it('records a first turn past the Furthest_Page and counts it today (37.9)', async () => {
      const before = await ctx.repo().getState(SEED.books.bundled);
      const today = await ctx.repo().todaySummary();
      const after = await ctx.repo().recordPageTurn(SEED.books.bundled, before.furthestPage + 1);
      expect(after.furthestPage).toBe(before.furthestPage + 1);
      expect((await ctx.repo().todaySummary()).pagesRead).toBe(today.pagesRead + 1);
    });

    it('counts a turn kept offline on the day it was read (UI review)', async () => {
      const before = await ctx.repo().getState(SEED.books.bundled);
      const today = await ctx.repo().todaySummary();
      // noon of the day before the seed's today, in the phone's zone
      const [y, m, d] = SEED.today.split('-').map(Number);
      const yesterdayNoon = new Date(y, m - 1, d - 1, 12).getTime();
      const after = await ctx.repo().recordPageTurn(SEED.books.bundled, before.furthestPage + 2, yesterdayNoon);
      expect(after.furthestPage).toBe(before.furthestPage + 2);
      expect((await ctx.repo().todaySummary()).pagesRead).toBe(today.pagesRead);
    });

    it('refuses a page outside the book with invalid_input', async () => {
      await expectRepoError(ctx.repo().recordPageTurn(SEED.books.bundled, SEED.books.crimePages + 50), 'invalid_input');
    });

    it('saves the position and keeps it (37.10)', async () => {
      await ctx.repo().savePosition(SEED.books.bundled, 1234);
      expect((await ctx.repo().getState(SEED.books.bundled)).positionOffset).toBe(1234);
    });

    it('makes a book on Reading the current book when its position is saved, before any page counts (user, 4 Dec)', async () => {
      const other = SEED.library.reading.find((id) => id !== SEED.books.bundled) ?? SEED.books.bundled;
      const before = await ctx.repo().todaySummary();
      expect(before.currentBookId).not.toBe(other);
      await ctx.repo().savePosition(other, 0);
      const after = await ctx.repo().todaySummary();
      expect(after.currentBookId).toBe(other);
      expect(after.pagesRead).toBe(before.pagesRead);
    });

    it('turns Daily parts on and serves today’s part (UI review)', async () => {
      expect(await ctx.repo().dailyPart(SEED.books.bundled)).toBeNull();
      expect((await ctx.repo().setDailyParts(SEED.books.bundled, true)).dailyParts).toBe(true);
      expect(await ctx.repo().dailyPart(SEED.books.bundled)).not.toBeNull();
    });

    it('lists every book started and today’s summary', async () => {
      const states = await ctx.repo().listStates();
      expect(states.map((s) => s.bookId)).toEqual(expect.arrayContaining([...SEED.library.reading]));
      expect((await ctx.repo().todaySummary()).date).toBe(SEED.today);
    });
  },

  streak: (ctx) => {
    it('serves the seeded streak (28.2)', async () => {
      expect(await ctx.repo().getStreak()).toMatchObject({
        today: SEED.today,
        current: SEED.streak.current,
        freezes: SEED.streak.freezes,
      });
    });

    it('refuses a Freeze with no Open_Missed_Day, and a purchase while the store is full (28.4, 28.7)', async () => {
      await expectRepoError(ctx.repo().spendFreeze(), 'invalid_input');
      await expectRepoError(ctx.repo().buyFreeze(), 'limit_reached');
    });

    it('serves a Friend_Streak in days (28.10)', async () => {
      expect(await ctx.repo().friendStreak('pixel')).toBeGreaterThanOrEqual(0);
    });
  },

  quest: (ctx) => {
    it('serves three daily quests and marks a hunt line found once (29.1, 29.6)', async () => {
      const board = await ctx.repo().getBoard();
      expect(board.daily).toHaveLength(3);
      const line = board.hunt.lines.find((l) => !l.found);
      expect(line).toBeDefined();
      const hunt = await ctx.repo().markHuntLineFound(line?.id ?? '');
      expect(hunt.lines.find((l) => l.id === line?.id)?.found).toBe(true);
      await expectRepoError(ctx.repo().markHuntLineFound('no-such-line'), 'not_found');
    });
  },

  inbox: (ctx) => {
    it('lists newest first and counts the unread (30.1, 30.7)', async () => {
      const items = await ctx.repo().list();
      const times = items.map((i) => i.createdAt);
      expect(times).toEqual([...times].sort((a, b) => b - a));
      expect(await ctx.repo().unreadCount()).toBe(SEED.unreadInbox);
    });

    it('marks items read, ignoring unknown ids (30.6)', async () => {
      const unread = (await ctx.repo().list()).filter((i) => !i.read).map((i) => i.id);
      await ctx.repo().markRead([...unread.slice(0, 2), 'no-such-item']);
      expect(await ctx.repo().unreadCount()).toBe(SEED.unreadInbox - 2);
    });
  },

  word: (ctx) => {
    it('looks a word up, refusing one with no entry (38.1)', async () => {
      expect((await ctx.repo().lookup(SEED.dictionaryWord)).word).toBe(SEED.dictionaryWord);
      await expectRepoError(ctx.repo().lookup('qwertyuiop'), 'not_found');
      expect((await ctx.repo().dictionary()).length).toBeGreaterThan(0);
    });

    it('refuses saving a saved word, removes it, and saves it due the next day (38.4, 46.1)', async () => {
      expect(await ctx.repo().listSaved()).toHaveLength(SEED.savedWords);
      await expectRepoError(ctx.repo().save(SEED.dictionaryWord, SEED.books.bundled, 1), 'conflict');
      await ctx.repo().remove(SEED.dictionaryWord);
      expect(await ctx.repo().listSaved()).toHaveLength(SEED.savedWords - 1);
      const saved = await ctx.repo().save(SEED.dictionaryWord, SEED.books.bundled, 1);
      expect(saved).toMatchObject({
        word: SEED.dictionaryWord,
        savedOn: SEED.today,
        due: '2027-04-14',
      });
    });

    it('rates a saved word, refusing one not saved (46.2, 46.3)', async () => {
      const rated = await ctx.repo().rate(SEED.dictionaryWord, 'known');
      expect(rated.word).toBe(SEED.dictionaryWord);
      await expectRepoError(ctx.repo().rate('not-saved-word', 'learning'), 'not_found');
    });
  },
};
