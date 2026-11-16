import { deal, type ShelfBook } from './shelfLayout';
import { BOOKEND_ROOM, plankEnded } from './spookyDress';

describe('spookyDress (68.5)', () => {
  const rows = [{ free: 200 }, { free: 40 }, { free: BOOKEND_ROOM }];

  test('only the last plank in Spines view with 134 pt or more free is ended', () => {
    expect(plankEnded(rows, 2, 'spines')).toBe(true);
    expect(plankEnded(rows, 0, 'spines')).toBe(false);
    expect(plankEnded([{ free: BOOKEND_ROOM - 1 }], 0, 'spines')).toBe(false);
    expect(plankEnded(rows, 2, 'covers')).toBe(false);
    expect(plankEnded([], 0, 'spines')).toBe(false);
  });

  test('reads the free room `deal()` leaves on the last plank', () => {
    const books: ShelfBook[] = Array.from({ length: 3 }, (_, i) => ({ key: `b${i}`, t: `Book ${i}`, a: 'Author', w: 30, h: 140 }));
    const dealt = deal(books, 353, 'spines');
    const last = dealt.length - 1;
    expect(plankEnded(dealt, last, 'spines')).toBe(dealt[last].free >= BOOKEND_ROOM);
    expect(plankEnded(dealt, last, 'spines')).toBe(true);
  });
});
