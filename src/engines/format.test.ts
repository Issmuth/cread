import { coverCropRect, squareCropRect } from './crop';
import { isValidEmail, ordinal, relativeTime, shelfPlateRange } from './format';
import { rng } from './rng';

describe('rng', () => {
  it('matches the Prototype sequence for a seed', () => {
    const r77 = rng(77);
    expect([r77(), r77(), r77()]).toEqual([0.4256013557314873, 0.0422197578009218, 0.6960067297331989]);
    const r4201 = rng(4201);
    expect([r4201(), r4201(), r4201()]).toEqual([0.24928799900226295, 0.6998602580279112, 0.6480658093933016]);
  });
});

describe('ordinal', () => {
  it('follows the English rule', () => {
    expect([1, 2, 3, 4, 7, 11, 12, 13, 21, 22, 23, 101, 111, 112].map(ordinal)).toEqual(
      ['1st', '2nd', '3rd', '4th', '7th', '11th', '12th', '13th', '21st', '22nd', '23rd', '101st', '111th', '112th'],
    );
  });
});

describe('relativeTime', () => {
  const now = new Date(2027, 3, 13, 9, 41).getTime(); // Demo_Date
  const min = 60_000;
  it('gives the Seed_Data wordings', () => {
    expect(relativeTime(now - 10 * min, now)).toBe('10 min ago');
    expect(relativeTime(now - 20 * 1000, now)).toBe('1 min ago');
    expect(relativeTime(now - 60 * min, now)).toBe('1 h ago');
    expect(relativeTime(now - 3 * 60 * min, now)).toBe('3 h ago');
    expect(relativeTime(new Date(2027, 3, 12, 8, 0).getTime(), now)).toBe('Yesterday');
    expect(relativeTime(new Date(2027, 3, 11, 12, 0).getTime(), now)).toBe('2 days ago');
  });
  it('keeps the hour form under 24 hours even across midnight', () => {
    expect(relativeTime(new Date(2027, 3, 12, 22, 0).getTime(), now)).toBe('11 h ago');
  });
});

describe('isValidEmail', () => {
  it('accepts valid addresses, trimmed', () => {
    expect(isValidEmail('corvid@mail.example')).toBe(true);
    expect(isValidEmail('  a@b-c.d1  ')).toBe(true);
  });
  it('rejects malformed addresses', () => {
    for (const bad of ['', 'corvid', 'a@b', 'a@@b.c', 'a@b@c.d', '@b.c', 'a b@c.d', 'a@-b.c', 'a@b-.c', 'a@b..c', 'a@.b.c', 'a@b.c.', 'a@b_c.d']) {
      expect(isValidEmail(bad)).toBe(false);
    }
    expect(isValidEmail('a'.repeat(65) + '@b.c')).toBe(false);
    expect(isValidEmail('a@' + 'b'.repeat(64) + '.c')).toBe(false);
    expect(isValidEmail('a@' + 'b'.repeat(63) + '.c')).toBe(true);
    expect(isValidEmail('a@' + ('b'.repeat(63) + '.').repeat(4) + 'c')).toBe(false); // 259 characters
  });
});

describe('shelfPlateRange', () => {
  const book = (t: string, a: string, d: string) => ({ t, a, d });
  it('labels Newest planks by finishing month, newest book first', () => {
    expect(shelfPlateRange([book('Emma', 'Austen', '2027-04'), book('Carol', 'Dickens', '2027-04')], 'recent')).toBe('Apr 2027');
    expect(shelfPlateRange([book('Emma', 'Austen', '2027-04'), book('Carol', 'Dickens', '2027-03')], 'recent')).toBe('Mar – Apr 2027');
    expect(shelfPlateRange([book('Emma', 'Austen', '2028-01'), book('Carol', 'Dickens', '2027-12')], 'recent')).toBe('Dec 2027 – Jan 2028');
  });
  it('labels Author and Title planks by their first letters', () => {
    const plank = [book('The Time Machine', 'Austen', '2027-04'), book('Carol', 'Dickens', '2027-04')];
    expect(shelfPlateRange(plank, 'author')).toBe('AUS – DIC');
    expect(shelfPlateRange(plank, 'title')).toBe('T – C');
    expect(shelfPlateRange([book('The Hound', 'Doyle', '2027-04'), book('Hyde', 'Dickens', '2027-04')], 'title')).toBe('H');
  });
});

describe('crop rectangles', () => {
  it('crops a tall face photo near the top and a wide one from the middle', () => {
    expect(squareCropRect(100, 200)).toEqual({ x: 0, y: 30, width: 100, height: 100 });
    expect(squareCropRect(300, 200)).toEqual({ x: 50, y: 0, width: 200, height: 200 });
  });
  it('crops covers to a centred 2:3 rectangle', () => {
    expect(coverCropRect(300, 300)).toEqual({ x: 50, y: 0, width: 200, height: 300 });
    expect(coverCropRect(200, 600)).toEqual({ x: 0, y: 150, width: 200, height: 300 });
  });
});
