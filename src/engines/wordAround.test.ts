import { offsetAtX, pagesToCheckpoint, sentenceAround, wordAround } from './readerLayout';

describe('wordAround (decision I84)', () => {
  const text = "The raven's cry, don't you hear it?";
  it('finds the word under an offset, with inner apostrophes, and its look-up form', () => {
    expect(wordAround(text, 5)).toEqual({ start: 4, end: 11, word: "raven's", lookup: 'raven' });
    expect(wordAround(text, 18)).toEqual({ start: 17, end: 22, word: "don't", lookup: "don't" });
    expect(wordAround('o’clock', 0)?.lookup).toBe("o'clock");
  });
  it('takes the word just before a space or a mark, and none between marks', () => {
    expect(wordAround(text, 15)?.word).toBe('cry');
    expect(wordAround(text, 3)?.word).toBe('The');
    expect(wordAround('“But', 0)?.word).toBe('But');
    expect(wordAround(' , ', 1)).toBeNull();
  });
});

describe('offsetAtX', () => {
  const width = (s: string) => s.length * 10;
  const pieces = [
    { start: 0, end: 3, kind: 'text' as const },
    { start: 3, end: 4, kind: 'gap' as const },
    { start: 4, end: 9, kind: 'text' as const },
  ];
  it('finds the character under x, and none on a gap or past the line', () => {
    expect(offsetAtX('The raven', pieces, 5, width, 12)).toBe(0);
    expect(offsetAtX('The raven', pieces, 29, width, 12)).toBe(2);
    expect(offsetAtX('The raven', pieces, 35, width, 12)).toBeNull();
    expect(offsetAtX('The raven', pieces, 43, width, 12)).toBe(4);
    expect(offsetAtX('The raven', pieces, 200, width, 12)).toBeNull();
  });
});

describe('sentenceAround', () => {
  it('gives the sentence around a span, shortened about it when long', () => {
    expect(sentenceAround('One. The   raven\ncried! Two.', 9, 14)).toBe('The raven');
    expect(sentenceAround('First. A lugubrious tune played. Last.', 9, 19)).toBe('A lugubrious tune played.');
    // a closing quote after the previous sentence's mark belongs to it
    const said = '“Was there evidence then?” Zossimov interrupted with marked displeasure.';
    expect(sentenceAround(said, said.indexOf('displeasure'), said.indexOf('displeasure') + 11)).toBe('Zossimov interrupted with marked displeasure.');
    const long = `${'a '.repeat(200)}raven ${'b '.repeat(200)}`;
    const s = sentenceAround(long, 400, 405, 60);
    expect(s.startsWith('…') && s.endsWith('…') && s.includes('raven')).toBe(true);
  });
});

describe('pagesToCheckpoint (device review)', () => {
  const marks = [
    { id: 'a', page: 20, passed: true },
    { id: 'b', page: 40, passed: false },
    { id: 'c', page: 58, passed: false },
  ];
  it('counts from the last page on screen, and is 0 when the screen holds the checkpoint', () => {
    expect(pagesToCheckpoint(marks as never, 30, 31)).toBe(9);
    expect(pagesToCheckpoint(marks as never, 54, 58)).toBe(0);
    expect(pagesToCheckpoint(marks as never, 59, 60)).toBeNull();
  });
});
