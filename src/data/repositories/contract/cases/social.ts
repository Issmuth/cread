/** Contract cases for races, checkpoints, the league, notes, clubs, friends and the feed (UI Requirements 41 to 61). */
import { expectRepoError } from '../expectRepoError';
import type { ContractCaseTable } from '../cases';
import { SEED } from '../seedFacts';

export const SOCIAL_CASES: ContractCaseTable = {
  race: (ctx) => {
    it('lists the seeded races and refuses an unknown one (47.1)', async () => {
      const races = await ctx.repo().list();
      expect(races.map((r) => r.id)).toEqual(expect.arrayContaining([SEED.races.running, SEED.races.invite]));
      expect((await ctx.repo().get(SEED.races.running)).state).toBe('running');
      await expectRepoError(ctx.repo().get('no-such-race'), 'not_found');
    });

    it('refuses a race with no reader, and creates one with a friend (48.7)', async () => {
      await expectRepoError(
        ctx.repo().create({
          bookId: 'dracula',
          readers: [],
          length: 'twoWeeks',
          rules: { evenStart: true, ghostPace: false },
        }),
        'invalid_input'
      );
      const race = await ctx.repo().create({
        bookId: 'dracula',
        readers: ['iris'],
        length: 'twoWeeks',
        rules: { evenStart: true, ghostPace: false },
      });
      expect(race.bookId).toBe('dracula');
      expect((await ctx.repo().list()).map((r) => r.id)).toContain(race.id);
    });

    it('joins an invite (30.3) and has no result while the race runs (49.1)', async () => {
      const joined = await ctx.repo().join(SEED.races.invite);
      expect(joined.id).toBe(SEED.races.invite);
      await expectRepoError(ctx.repo().result(SEED.races.running), 'not_found');
    });

    it('declines an invite (UI review)', async () => {
      await ctx.repo().decline(SEED.races.invite);
      const after = await ctx.repo().list();
      const race = after.find((r) => r.id === SEED.races.invite);
      expect(race === undefined || race.state !== 'running').toBe(true);
    });
  },

  checkpoint: (ctx) => {
    it('serves a book’s Checkpoints in page order, and refuses an unknown one (41.6)', async () => {
      const list = await ctx.repo().forBook(SEED.books.bundled);
      const pages = list.map((c) => c.checkpoint.page);
      expect(pages).toEqual([...pages].sort((a, b) => a - b));
      expect((await ctx.repo().get(SEED.checkpoint.setByIris)).page).toBe(120);
      await expectRepoError(ctx.repo().get('no-such-checkpoint'), 'not_found');
    });

    it('passes a Checkpoint on the right answer, a miss costing nothing (43.2, 43.4)', async () => {
      const open = (await ctx.repo().forBook(SEED.books.bundled)).find((c) => !c.passed);
      expect(open).toBeDefined();
      // a backend never sends the answer before a pass (backend Requirement 15.2), so try each in turn
      const outcomes = [];
      for (const answer of [0, 1, 2] as const) {
        const outcome = await ctx.repo().answer(open?.checkpoint.id ?? '', answer);
        outcomes.push(outcome);
        if (outcome.right) break;
      }
      expect(outcomes.filter((o) => o.right)).toHaveLength(1);
      for (const o of outcomes) if (!o.right) expect(o.answerPage).toBeGreaterThan(0);
      expect((await ctx.repo().forBook(SEED.books.bundled)).find((c) => c.checkpoint.id === open?.checkpoint.id)?.passed).toBe(true);
    });

    it('sets a draft exactly when it verifies, at the passage’s end (44.4, 44.8)', async () => {
      const [passage] = await ctx.repo().passages(SEED.races.running);
      if (passage === undefined) return;
      const draft = {
        raceId: SEED.races.running,
        bookId: SEED.books.bundled,
        passage,
        question: 'What did he owe?',
        rightAnswer: 'rent',
        wrongAnswers: ['a horse', 'a debt of honour'] as [string, string],
      };
      const verified = await ctx.repo().verify(draft);
      if (verified.found) {
        // it stands at the passage's last page, with the answer where it was found
        expect(await ctx.repo().set(draft)).toMatchObject({ page: passage.to, answerPage: verified.page, question: draft.question });
      } else await expectRepoError(ctx.repo().set(draft), 'invalid_input');
    });
  },

  league: (ctx) => {
    it('serves the standing and this week’s global ranking by weekly XP (49.4, UI review)', async () => {
      expect(await ctx.repo().getStanding()).toEqual(SEED.league);
      const league = await ctx.repo().getLeague();
      expect(league.size).toBe(SEED.league.size);
      // the top ten, the readers around the User and friends, by rank
      expect(league.rows.slice(0, 10).map((r) => r.rank)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
      const xp = league.rows.map((r) => r.xp);
      expect(xp).toEqual([...xp].sort((a, b) => b - a));
      expect(league.rows.find((r) => r.you)?.rank).toBe(SEED.league.rank);
    });
  },

  note: (ctx) => {
    it('leaves a note the author then sees, and refuses an empty one (51.4, 51.5)', async () => {
      await expectRepoError(
        ctx.repo().add({
          bookId: SEED.books.bundled,
          page: 10,
          audience: 'friends',
          text: '   ',
        }),
        'invalid_input'
      );
      const note = await ctx.repo().add({
        bookId: SEED.books.bundled,
        page: 10,
        audience: 'friends',
        text: '  A fine page.  ',
      });
      expect(note.text).toBe('A fine page.');
      const { shown } = await ctx.repo().forBook(SEED.books.bundled);
      expect(shown.map((v) => v.note.id)).toContain(note.id);
    });

    it('gives and takes back kudos (50.4)', async () => {
      const other = (await ctx.repo().forBook(SEED.books.bundled)).shown.find((v) => v.note.author !== 'corvid');
      expect(other).toBeDefined();
      const given = await ctx.repo().setKudos(other?.note.id ?? '', true);
      expect(given).toEqual({
        count: (other?.kudos.count ?? 0) + 1,
        given: true,
      });
      expect(await ctx.repo().setKudos(other?.note.id ?? '', false)).toEqual({
        count: other?.kudos.count ?? 0,
        given: false,
      });
    });
  },

  club: (ctx) => {
    it('lists the reader’s clubs and the open ones, and refuses an unknown club (50.5, 53.1)', async () => {
      expect((await ctx.repo().listMine()).map((c) => c.id)).toEqual([SEED.clubs.mine]);
      expect((await ctx.repo().listOpen()).map((c) => c.id)).toContain(SEED.clubs.open);
      await expectRepoError(ctx.repo().get('no-such-club'), 'not_found');
    });

    it('joins and leaves an open club (53.3, 52.4)', async () => {
      await ctx.repo().join(SEED.clubs.open);
      expect((await ctx.repo().listMine()).map((c) => c.id)).toContain(SEED.clubs.open);
      await ctx.repo().leave(SEED.clubs.open);
      expect((await ctx.repo().listMine()).map((c) => c.id)).not.toContain(SEED.clubs.open);
    });

    it('refuses a club without a name or a reader, and creates one (53.6)', async () => {
      const club = {
        name: 'Lamp Readers',
        bookId: 'dracula',
        pace: 'chapterADay' as const,
        readers: ['iris'],
        openToAnyone: false,
      };
      await expectRepoError(ctx.repo().create({ ...club, name: ' ' }), 'invalid_input');
      await expectRepoError(ctx.repo().create({ ...club, readers: [] }), 'invalid_input');
      const made = await ctx.repo().create(club);
      expect((await ctx.repo().listMine()).map((c) => c.id)).toContain(made.id);
    });

    it('serves the joined read-along under way first, and joins another, joining its club (54.2)', async () => {
      const next = await ctx.repo().nextReadAlong();
      expect(next).toMatchObject({ id: SEED.runningReadAlong, joined: true });
      const upcoming = await ctx.repo().getReadAlong(SEED.readAlong);
      expect(upcoming.joined).toBe(false);
      expect((await ctx.repo().joinReadAlong(SEED.readAlong)).joined).toBe(true);
      expect((await ctx.repo().listMine()).map((c) => c.id)).toContain(upcoming.clubId);
      await expectRepoError(ctx.repo().getReadAlong('no-such-read-along'), 'not_found');
    });
  },

  friend: (ctx) => {
    it('lists the friends and refuses an unknown reader’s profile (55.1)', async () => {
      expect((await ctx.repo().list()).map((f) => f.reader.id).sort()).toEqual([...SEED.friends].sort());
      expect((await ctx.repo().profile('iris')).reader.id).toBe('iris');
      await expectRepoError(ctx.repo().profile('no-such-reader'), 'not_found');
    });

    it('accepts a request once (61.4)', async () => {
      const answered = await ctx.repo().answerRequest(SEED.friendRequest, true);
      expect(answered.id).toBe(SEED.friendRequest);
      expect((await ctx.repo().list()).map((f) => f.reader.id)).toContain('clerval');
      await expectRepoError(ctx.repo().answerRequest(SEED.friendRequest, false), 'conflict');
    });

    it('searches readers ignoring case (53.2)', async () => {
      expect((await ctx.repo().searchReaders('IRIS')).map((r) => r.id)).toContain('iris');
    });

    it('blocks and unblocks a reader, who leaves the friends while blocked (55.6, 65.6)', async () => {
      await ctx.repo().block('pixel');
      expect((await ctx.repo().blocked()).map((b) => b.id)).toEqual(['pixel']);
      expect((await ctx.repo().list()).map((f) => f.reader.id)).not.toContain('pixel');
      await ctx.repo().unblock('pixel');
      expect(await ctx.repo().blocked()).toEqual([]);
    });

    it('makes an invite link (80.5)', async () => {
      expect(await ctx.repo().createInviteLink()).toMatch(/^cread:\/\/invite\/\S+$/);
    });
  },

  feed: (ctx) => {
    it('serves newest first up to the limit, and gives kudos (27.7, 27.12)', async () => {
      const items = await ctx.repo().list(3);
      expect(items.length).toBeLessThanOrEqual(3);
      const times = items.map((i) => i.at);
      expect(times).toEqual([...times].sort((a, b) => b - a));
      const first = items[0];
      expect(first).toBeDefined();
      const kudos = await ctx.repo().setKudos(first?.id ?? '', !first?.kudos.given);
      expect(kudos.given).toBe(!first?.kudos.given);
    });

    it('sends a nudge to a friend (50.3)', async () => {
      await expect(ctx.repo().nudge({ to: 'iris' })).resolves.toBeUndefined();
    });
  },
};
