import { clubTrack, pageQuote, tickChapters } from './clubViews';

describe('clubTrack (50.2)', () => {
  // chapters start on pages 1, 10, 20, 30, 40 in a 50-page book
  const starts = [1, 10, 20, 30, 40];

  test('spans the members chapters, start of the first to the end of the last', () => {
    const track = clubTrack([2, 3, 4], starts, 50);
    expect(track).not.toBeNull();
    expect(track && tickChapters(track)).toEqual([2, 3, 4]);
    expect(track?.share(10)).toBe(0);
    // chapter 2 starts on page 10, chapter 4 ends where chapter 5 starts, page 40
    expect(track?.share(25)).toBeCloseTo(50);
    expect(track?.share(40)).toBe(100);
    expect(track?.share(99)).toBe(100);
  });

  test('ends the last chapter at the last page', () => {
    expect(clubTrack([5], starts, 50)?.share(45)).toBeCloseTo(50);
  });

  test('is null without members', () => {
    expect(clubTrack([], starts, 50)).toBeNull();
  });
});

describe('pageQuote (51.1)', () => {
  const text = 'He came in. The man must have tied up his own hands with his teeth, it seemed to all.\nA new day began here and went on for a long while after that.';
  const offsets = [0, 40, text.length];

  test('quotes a whole sentence on the page, with an ellipsis mid-paragraph', () => {
    expect(pageQuote(text, offsets, 1)).toBe('He came in.');
    expect(pageQuote(text, [0, 12, text.length], 2)).toBe(
      '…The man must have tied up his own hands with his teeth, it seemed to all.',
    );
  });

  test('quotes a sentence that opens its paragraph without an ellipsis', () => {
    const start = text.indexOf('A new day');
    expect(pageQuote(text, [0, start, text.length], 2)).toBe('A new day began here and went on for a long while after that.');
  });

  test('is null for a page that does not exist', () => {
    expect(pageQuote(text, offsets, 5)).toBeNull();
  });
});
