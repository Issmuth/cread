import type { ExchangeBook, ExchangeState } from '../domain/exchange';
import { DEMO_NOW } from '../../jest/demoDate';
import {
  apply,
  ask,
  daysLeft,
  handover,
  holds,
  invariant,
  LAPSE_MS,
  requestsLeft,
  withdraw,
} from './exchangeRules';

const DAY = 86_400_000;
const book = (id: string, owner: string, openToSwap = true): ExchangeBook => ({ id, owner, openToSwap });

/** The Prototype's start: the User has asked Ishmael for Kidnapped and Marlow for The Beetle. */
const seed: ExchangeState = {
  books: [
    book('dracula', 'me'),
    book('frank', 'me', false),
    book('emma', 'iris'),
    book('persuasion', 'iris'),
    book('closed', 'iris', false),
    book('kidnapped', 'ishmael'),
    book('beetle', 'marlow'),
    book('moreau', 'pixel'),
    book('stranger', 'stranger'),
  ],
  requests: [
    { id: 'r1', from: 'me', to: 'ishmael', book: 'kidnapped', madeAt: DEMO_NOW - 2 * DAY },
    { id: 'r2', from: 'me', to: 'marlow', book: 'beetle', madeAt: DEMO_NOW - 5 * DAY },
  ],
  swaps: [],
  friends: [
    ['me', 'iris'],
    ['marlow', 'me'],
  ],
  clubs: [['me', 'ishmael', 'pixel', 'iris']],
};

describe('Exchange_Rules', () => {
  it('allows 3 requests out and refuses a fourth', () => {
    const r = ask(seed, { id: 'r3', from: 'me', book: 'emma' }, DEMO_NOW);
    if (!r.ok) throw new Error(r.reason);
    expect(requestsLeft(r.state, 'me')).toBe(0);
    expect(ask(r.state, { id: 'r4', from: 'me', book: 'moreau' }, DEMO_NOW)).toMatchObject({
      ok: false,
      reason: 'limit_reached',
    });
    expect(holds(r.state, DEMO_NOW)).toBe(true);
  });

  it('replaces the request to the same reader with a fresh 7-day period', () => {
    const later = DEMO_NOW + DAY;
    const first = ask(seed, { id: 'r3', from: 'me', book: 'emma' }, DEMO_NOW);
    if (!first.ok) throw new Error(first.reason);
    const instead = ask(first.state, { id: 'r4', from: 'me', book: 'persuasion' }, later);
    if (!instead.ok) throw new Error(instead.reason);
    const toIris = instead.state.requests.filter((r) => r.to === 'iris');
    expect(toIris).toEqual([{ id: 'r4', from: 'me', to: 'iris', book: 'persuasion', madeAt: later }]);
    expect(daysLeft(toIris[0].madeAt, later)).toBe(7);
    expect(ask(instead.state, { id: 'r5', from: 'me', book: 'persuasion' }, later)).toMatchObject({
      ok: false,
      reason: 'already_asked',
    });
  });

  it('accepts only open books of friends or shared-club members', () => {
    const refuse = (b: string) => ask(seed, { id: 'x', from: 'me', book: b }, DEMO_NOW);
    expect(refuse('closed')).toMatchObject({ ok: false, reason: 'closed_to_swaps' });
    expect(refuse('stranger')).toMatchObject({ ok: false, reason: 'not_connected' });
    expect(refuse('dracula')).toMatchObject({ ok: false, reason: 'own_book' });
    expect(refuse('nope')).toMatchObject({ ok: false, reason: 'unknown_book' });
  });

  it('frees a place on withdraw, only for the requester', () => {
    expect(withdraw(seed, { id: 'r1', by: 'ishmael' }, DEMO_NOW)).toMatchObject({
      ok: false,
      reason: 'not_yours',
    });
    const w = withdraw(seed, { id: 'r1', by: 'me' }, DEMO_NOW);
    expect(w.ok && requestsLeft(w.state, 'me')).toBe(2);
  });

  it('lapses a request 7 days after it was made and emits the inbox event', () => {
    const at = seed.requests[1].madeAt + LAPSE_MS;
    expect(apply(seed, { type: 'tick' }, at - 1).events).toEqual([]);
    const r = apply(seed, { type: 'tick' }, at);
    expect(r.events).toEqual([{ type: 'request_lapsed', request: seed.requests[1], at }]);
    expect(r.state.requests.map((q) => q.id)).toEqual(['r1']);
    expect(holds(r.state, at)).toBe(true);
    expect(invariant(seed, at)).toEqual([{ kind: 'too_old', request: seed.requests[1] }]);
  });

  describe('an agreed swap', () => {
    const offer: ExchangeState = {
      ...seed,
      requests: [{ id: 'p1', from: 'pixel', to: 'me', book: 'dracula', madeAt: DEMO_NOW }],
    };
    const agree = apply(
      offer,
      { type: 'answer', id: 'p1', by: 'me', accept: true, picked: 'moreau', swapId: 's1', no: '0042' },
      DEMO_NOW
    );
    if (!agree.ok) throw new Error(agree.reason);

    it('removes the request and opens the swap', () => {
      expect(agree.state.requests).toEqual([]);
      expect(agree.state.swaps[0]).toMatchObject({ a: 'me', b: 'pixel', bookA: 'dracula', bookB: 'moreau' });
    });

    it('moves both books, closed to swaps, after both handovers', () => {
      const one = handover(agree.state, { swapId: 's1', giver: 'me' }, DEMO_NOW + DAY);
      if (!one.ok) throw new Error(one.reason);
      expect(one.state.books).toBe(agree.state.books);
      const both = handover(one.state, { swapId: 's1', giver: 'pixel' }, DEMO_NOW + 2 * DAY);
      if (!both.ok) throw new Error(both.reason);
      expect(both.state.swaps[0]).toMatchObject({ state: 'done', doneAt: DEMO_NOW + 2 * DAY });
      expect(both.state.books.filter((b) => b.id === 'dracula' || b.id === 'moreau')).toEqual([
        { id: 'dracula', owner: 'pixel', openToSwap: false },
        { id: 'moreau', owner: 'me', openToSwap: false },
      ]);
    });

    it('lapses with no handover after 7 days, leaving the books with their owners', () => {
      const r = handover(agree.state, { swapId: 's1', giver: 'me' }, DEMO_NOW + LAPSE_MS);
      expect(r).toMatchObject({ ok: false, reason: 'swap_closed' });
      expect(r.events).toMatchObject([{ type: 'swap_lapsed', at: DEMO_NOW + LAPSE_MS }]);
      expect(r.state.swaps[0].state).toBe('lapsed');
      expect(r.state.books).toBe(seed.books);
    });
  });
});
