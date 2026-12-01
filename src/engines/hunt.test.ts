import type { Heading } from '../domain/bundledBook';
import { chapterAt, goToLimit, huntReach, nextHuntLine, placeAt } from './hunt';
import { bodyHeadings, type ChapterSpan } from './readerLayout';

// 10 pages of 100 characters; part I at 0, chapters at 0, 300 and 700 (the third in part II at 650)
const canonicalOffsets = [0, 100, 200, 300, 400, 500, 600, 700, 800, 900, 1000];
const headings: Heading[] = [
  { level: 'part', offset: 0, title: 'PART I' },
  { level: 'chapter', offset: 10, title: 'I' },
  { level: 'chapter', offset: 300, title: 'II' },
  { level: 'part', offset: 650, title: 'PART II' },
  { level: 'chapter', offset: 660, title: 'I' },
];
const chapters: ChapterSpan[] = [
  { number: 1, heading: 10, start: 0, end: 300 },
  { number: 2, heading: 300, start: 300, end: 650 },
  { number: 3, heading: 660, start: 650, end: 1000 },
];
const book = { canonicalOffsets, chapters, headings };

describe('placeAt', () => {
  it('names the part and the chapter within it', () => {
    expect(placeAt(headings, 50)).toEqual({ partNo: 1, chapterNo: 1 });
    expect(placeAt(headings, 400)).toEqual({ partNo: 1, chapterNo: 2 });
    expect(placeAt(headings, 700)).toEqual({ partNo: 2, chapterNo: 1 });
  });

  it('has no chapter between a part heading and its first chapter', () => {
    expect(placeAt(headings, 655)).toEqual({ partNo: 2, chapterNo: null });
  });
});

describe('huntReach', () => {
  const line = { start: 420, end: 470 };

  it('stays hidden until the whole chapter holding the line is read', () => {
    expect(huntReach(book, line, 0).reached).toBe(false);
    // the line's own page (5) is not enough: the chapter runs to page 7
    expect(huntReach(book, line, 5)).toMatchObject({ reached: false, readTo: 7 });
    expect(huntReach(book, line, 7).reached).toBe(true);
    expect(huntReach(book, line, 10).reached).toBe(true);
  });

  it("opens at the chapter's heading and names the chapter", () => {
    expect(huntReach(book, line, 7)).toMatchObject({ openAt: 300, place: { partNo: 1, chapterNo: 2 } });
    // the first chapter's span takes in the front matter; the hunt opens at its heading
    expect(huntReach(book, { start: 120, end: 150 }, 3).openAt).toBe(10);
  });

  it('falls back to the line itself outside every chapter span', () => {
    expect(chapterAt(chapters, 1200)).toBeNull();
    expect(huntReach(book, { start: 1200, end: 1250 }, 10)).toMatchObject({ openAt: 1200, readTo: 10 });
  });
});

describe('goToLimit', () => {
  it('reaches the furthest page read or the page on screen, within the book', () => {
    expect(goToLimit(10, 4, 2)).toBe(4);
    expect(goToLimit(10, 4, 6)).toBe(6);
    expect(goToLimit(10, 0, 0)).toBe(1);
    expect(goToLimit(10, 40, 2)).toBe(10);
  });
});

describe('bodyHeadings with a printed contents list', () => {
  it("drops the contents' last part line, which heads no chapter list", () => {
    // as in Crime and Punishment: "PART VI" in the contents, then the text's own parts
    const listed: Heading[] = [
      { level: 'part', offset: 0, title: 'PART I' },
      { level: 'chapter', offset: 8, title: 'CHAPTER I CHAPTER II' },
      { level: 'part', offset: 40, title: 'PART II' },
      { level: 'chapter', offset: 48, title: 'I' },
      { level: 'part', offset: 100, title: 'PART I' },
      { level: 'chapter', offset: 108, title: 'CHAPTER I' },
      { level: 'part', offset: 500, title: 'PART II' },
    ];
    const body = bodyHeadings(listed);
    expect(body.map((h) => h.offset)).toEqual([48, 100, 108, 500]);
    expect(placeAt(body, 200)).toEqual({ partNo: 1, chapterNo: 1 });
  });
});

describe('nextHuntLine', () => {
  const line = (id: string, found: boolean) => ({ id, bookId: 'b', start: 0, end: 1, clue: '', missHint: '', found });

  it("moves on to the first line not found, whatever the server's current one", () => {
    expect(nextHuntLine({ lines: [line('a', true), line('b', true), line('c', false), line('d', false)] })?.id).toBe('c');
    expect(nextHuntLine({ lines: [line('a', false), line('b', true)] })?.id).toBe('a');
  });

  it('is none once the week is found, or without a hunt', () => {
    expect(nextHuntLine({ lines: [line('a', true), line('b', true)] })).toBeNull();
    expect(nextHuntLine(undefined)).toBeNull();
  });
});
