import { mapPosition, matchParagraphs } from './positionMap';
import { paragraphOffsets } from './textPipeline';

const OLD = ['Chapter I', 'It was a dark night.', 'The rain fell.', 'He waited.'];

describe('matchParagraphs', () => {
  it('matches kept paragraphs in order and marks removed ones', () => {
    expect(matchParagraphs(OLD, ['Chapter I', 'A new line.', 'It was a dark night.', 'He waited.'])).toEqual([0, 2, -1, 3]);
  });

  it('keeps repeated paragraphs in order', () => {
    expect(matchParagraphs(['*', 'a', '*', 'b'], ['*', 'x', 'a', '*', 'b'])).toEqual([0, 2, 3, 4]);
  });
});

describe('mapPosition (backend Requirement 11.4)', () => {
  const at = (paragraphs: string[], i: number, into = 0) => paragraphOffsets(paragraphs)[i] + into;

  it('keeps the place inside a paragraph when paragraphs are inserted before it', () => {
    const next = ['Chapter I', 'A preface.', 'Another.', ...OLD.slice(1)];
    expect(mapPosition(OLD, next, at(OLD, 2, 4))).toBe(at(next, 4, 4));
  });

  it('moves to the next remaining paragraph when the paragraph was removed', () => {
    const next = ['Chapter I', 'It was a dark night.', 'He waited.'];
    expect(mapPosition(OLD, next, at(OLD, 2, 5))).toBe(at(next, 2));
  });

  it('lands at the end when everything after the place was removed', () => {
    const next = ['Chapter I'];
    expect(mapPosition(OLD, next, at(OLD, 3, 2))).toBe('Chapter I'.length);
  });

  it('is the identity for an unchanged text', () => {
    for (let o = 0; o < 40; o++) expect(mapPosition(OLD, OLD, o)).toBe(o);
  });
});
