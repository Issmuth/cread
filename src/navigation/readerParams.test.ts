import { findSameSubject, positionChanged } from './history';
import { parseReaderParams, readerParams } from './readerParams';

describe('Reader_Screen params', () => {
  it('round-trips a target and ignores bad numbers', () => {
    expect(parseReaderParams(readerParams({ book: 'crime', at: 120, hunt: true }))).toEqual({
      book: 'crime',
      page: undefined,
      chapter: undefined,
      at: 120,
      hunt: true,
    });
    expect(parseReaderParams({ book: 'crime', page: '0', chapter: 'x' })).toMatchObject({ page: undefined, chapter: undefined });
    expect(parseReaderParams({})).toBeNull();
  });

  it('treats a place in the book as a position, so the same Reader_Screen moves (17.9)', () => {
    const history = [{ screen: 'reader' as const, params: { book: 'crime' } }];
    expect(findSameSubject(history, 'reader', readerParams({ book: 'crime', at: 5 }))).toBe(0);
    expect(positionChanged('reader', { book: 'crime' }, readerParams({ book: 'crime', hunt: true }))).toBe(true);
  });
});
