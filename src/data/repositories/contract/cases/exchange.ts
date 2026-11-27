/** Contract cases for the exchange, swaps, the swap chat and places (UI Requirements 56 to 60, 64). */
import type { Repositories } from '../../index';
import { expectRepoError } from '../expectRepoError';
import type { ContractCaseTable } from '../cases';
import { SEED } from '../seedFacts';

/** Agrees to Pixel's seeded request for the reader's Dracula, picking a book of Pixel's: the new Swap's id. */
async function agreeToPixel(repos: Repositories): Promise<string> {
  const theirs = await repos.exchange.theirShelf('pixel');
  const pick = theirs.books.find((b) => b.openToSwap);
  if (pick === undefined) throw new Error('Pixel has no book open to swap');
  const swap = await repos.exchange.answer(SEED.paper.incoming, {
    accept: true,
    pickedBookId: pick.id,
  });
  if (swap === null) throw new Error('the swap was not made');
  return swap.id;
}

export const EXCHANGE_CASES: ContractCaseTable = {
  exchange: (ctx) => {
    it('serves the Paper_Shelf and the open requests (56.1, 56.6)', async () => {
      expect((await ctx.repo().myShelf()).map((b) => b.id)).toContain(SEED.paper.mine);
      expect((await ctx.repo().incoming()).map((r) => r.request.id)).toEqual([SEED.paper.incoming]);
      expect((await ctx.repo().outgoing()).map((r) => r.request.id).sort()).toEqual([...SEED.paper.outgoing].sort());
    });

    it('adds, updates and removes a paper book (57.5, 56.3, 56.4)', async () => {
      const book = await ctx.repo().addPaperBook({
        title: 'The Moonstone',
        author: 'Wilkie Collins',
        condition: 'Worn',
        openToSwap: false,
      });
      expect((await ctx.repo().updatePaperBook(book.id, { openToSwap: true })).openToSwap).toBe(true);
      await ctx.repo().removePaperBook(book.id);
      expect((await ctx.repo().myShelf()).map((b) => b.id)).not.toContain(book.id);
      await expectRepoError(ctx.repo().updatePaperBook('no-such-paper', { condition: 'Good' }), 'not_found');
    });

    it('refuses a stranger’s shelf with not_found (56.9)', async () => {
      await expectRepoError(ctx.repo().theirShelf(SEED.stranger), 'not_found');
    });

    it('withdraws an open request once (56.7)', async () => {
      const [id] = SEED.paper.outgoing;
      await ctx.repo().withdraw(id);
      expect((await ctx.repo().outgoing()).map((r) => r.request.id)).not.toContain(id);
      await expectRepoError(ctx.repo().withdraw(id), 'not_found');
    });

    it('declines a request, which is then no longer open (59.4)', async () => {
      expect(await ctx.repo().answer(SEED.paper.incoming, { accept: false })).toBeNull();
      await expectRepoError(ctx.repo().getRequest(SEED.paper.incoming), 'not_found');
    });

    it('agrees to a swap, keeping the book on the shelf until both handovers (59.3, 59.11)', async () => {
      const swapId = await agreeToPixel(ctx.repos());
      await expectRepoError(ctx.repo().removePaperBook(SEED.paper.mine), 'conflict');
      await ctx.repo().recordHandover(swapId, 'me');
      const done = await ctx.repo().recordHandover(swapId, 'them');
      expect(done.id).toBe(swapId);
    });
  },

  swap: (ctx) => {
    it('lists a new Swap and calls it off (56.5, 60.17)', async () => {
      expect(await ctx.repo().list()).toEqual([]);
      const swapId = await agreeToPixel(ctx.repos());
      expect((await ctx.repo().list()).map((s) => s.swap.id)).toEqual([swapId]);
      expect((await ctx.repo().get(swapId)).swap.id).toBe(swapId);
      await ctx.repo().callOff(swapId);
      await expectRepoError(ctx.repo().get('no-such-swap'), 'not_found');
    });
  },

  chat: (ctx) => {
    it('sends 1 to 240 characters, and refuses an unknown chat (60.1, 60.4)', async () => {
      const swapId = await agreeToPixel(ctx.repos());
      const chat = await ctx.repo().send(swapId, 'Saturday morning?');
      expect(JSON.stringify(chat)).toContain('Saturday morning?');
      await expectRepoError(ctx.repo().send(swapId, ''), 'invalid_input');
      await expectRepoError(ctx.repo().send(swapId, 'x'.repeat(241)), 'invalid_input');
      await expectRepoError(ctx.repo().get('no-such-swap'), 'not_found');
    });

    it('closes once the swap is called off (60.17)', async () => {
      const swapId = await agreeToPixel(ctx.repos());
      await ctx.repos().swap.callOff(swapId);
      await expectRepoError(ctx.repo().send(swapId, 'Still on?'), 'conflict');
    });

    it('offers meeting places (60.10)', async () => {
      const swapId = await agreeToPixel(ctx.repos());
      expect(Array.isArray(await ctx.repo().meetPlaces(swapId))).toBe(true);
    });
  },

  place: (ctx) => {
    it('searches places, empty when none matches (60.12)', async () => {
      expect((await ctx.repo().search('library')).length).toBeGreaterThan(0);
      expect(await ctx.repo().search('zzzz qqqq')).toEqual([]);
    });

    it('saves a place once and removes it (64.3, 64.4)', async () => {
      const place = {
        name: 'Riverside Library',
        street: 'Quay Street',
        type: 'library' as const,
      };
      const saved = await ctx.repo().save(place);
      expect(saved).toMatchObject({ place, savedOn: SEED.today });
      await ctx.repo().save(place);
      expect((await ctx.repo().saved()).filter((p) => p.place.name === place.name)).toHaveLength(1);
      await ctx.repo().remove(place.name);
      await expectRepoError(ctx.repo().remove(place.name), 'not_found');
      expect((await ctx.repo().saved()).map((p) => p.place.name)).toEqual([SEED.savedPlace]);
    });

    it('lists the clubs’ meeting places (64.1)', async () => {
      expect((await ctx.repo().clubPlaces()).map((p) => p.clubId)).toEqual([SEED.clubs.mine]);
    });
  },
};
