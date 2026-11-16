import type { CatalogueBook } from '../domain/books';

import { bookHours, bookPageView, singleCheckpointLine } from './bookPage';
import { stampDate } from './format';
import { deal } from './shelfLayout';
import { plankPlate, shelvedBooks, shelveDelay } from './shelfView';

describe('Book_Screen numbers (34.2)', () => {
  it('rounds P / 45 to whole hours, at least 1', () => {
    expect(bookHours(476)).toBe(11); // Pride and Prejudice, index.html:528
    expect(bookHours(12)).toBe(1);
    expect(bookHours(67)).toBe(1); // app.js: pages < 68 reads "hour"
    expect(bookHours(68)).toBe(2);
  });

  it('words the checkpoint line in the singular below 30 pages', () => {
    expect(singleCheckpointLine(29)).toBe(true);
    expect(singleCheckpointLine(30)).toBe(false);
  });
});

describe('bookPageView (34.3 to 34.6)', () => {
  it('reading: the bar at p / P, "Continue at page p" and Daily parts', () => {
    expect(bookPageView({ kind: 'reading', page: 14 }, 476)).toEqual({
      pct: 3,
      main: 'continue',
      side: 'dailyParts',
      checkpoints: 24,
      hours: 11,
    });
  });

  it('finished: the bar full, "Read it again" and Share my card', () => {
    expect(bookPageView({ kind: 'finished', finishedOn: '2027-04-09' }, 28)).toMatchObject({
      pct: 100,
      main: 'again',
      side: 'shareCard',
    });
  });

  it('on Up next or only in the catalogue: no bar, "Start reading"', () => {
    expect(bookPageView({ kind: 'upNext' }, 418)).toMatchObject({ pct: null, main: 'start', side: 'offUpNext' });
    expect(bookPageView({ kind: 'catalogue' }, 418)).toMatchObject({ pct: null, main: 'start', side: 'addUpNext' });
  });
});

describe('stampDate (34.10)', () => {
  it('writes day, month and year as the borrow card does', () => {
    expect(stampDate('2026-03-02')).toBe('02 Mar 2026');
    expect(stampDate('2027-04-11')).toBe('11 Apr 2027');
  });
});

/** A catalogue book with only what the shelf reads. */
function book(id: string, t: string, a: string, w: number): CatalogueBook {
  return {
    id,
    title: t,
    author: a,
    surname: a,
    year: 1900,
    pages: 100,
    readMinutes: 150,
    cover: { kind: 'catalogue', key: id, ext: 'jpg' },
    spine: { w, h: 140, title: t, cloth: '#555442', titleColour: '#b4b194' },
    bundled: false,
    description: '',
  };
}

describe('Shelf_Screen plates and drops (32.7, 32.9)', () => {
  const shelf = shelvedBooks(
    [book('sleepyhollow', 'Sleepy Hollow', 'Irving', 34), book('carol', 'Christmas Carol', 'Dickens', 32), book('wallpaper', 'Yellow Wallpaper', 'Gilman', 28)],
    ['2027-03-30', '2027-04-06', '2027-04-09'],
  );

  it('names the months of a Newest plank, newest first', () => {
    const [row] = deal([...shelf].reverse(), 353, 'spines');
    expect(plankPlate(row, 'newest')).toBe('Mar – Apr 2027');
  });

  it('names the surnames and the initials of the Author and Title planks', () => {
    const [row] = deal(shelf, 353, 'spines');
    expect(plankPlate(row, 'author')).toBe('IRV – GIL');
    expect(plankPlate(row, 'title')).toBe('S – Y');
  });

  it('has no Newest plate for books without finish dates (Up next)', () => {
    const [row] = deal(shelvedBooks([book('emma', 'Emma', 'Austen', 36)]), 353, 'spines');
    expect(plankPlate(row, 'newest')).toBeNull();
    expect(plankPlate(row, 'title')).toBe('E');
  });

  it('drops the k-th object of plank r after (3r + k) × 24 ms', () => {
    expect(shelveDelay(0, 0)).toBe(0);
    expect(shelveDelay(0, 4)).toBe(96);
    expect(shelveDelay(2, 1)).toBe(168);
  });
});
