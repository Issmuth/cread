import type { Heading } from '../domain/bundledBook';
import { createLineMeasurer } from './lineMeasure';
import {
    chapterIndexAt,
    chapterSpans,
    contentsTree,
    dictionaryMarks,
    forwardTurn,
    gateOffset,
    linePieces,
    nextCheckpoint,
    noteAnchor,
    pagesReadThrough,
    percentOf,
    wordAt,
    wordSpans,
} from './readerLayout';

const paragraphs = ['PART I', 'CHAPTER I', 'One two three.', 'Four five.', 'CHAPTER II', 'Six seven.', 'PART II', 'CHAPTER I', 'Eight.'];
const starts: number[] = [];
let at = 0;
for (const p of paragraphs) {
  starts.push(at);
  at += p.length + 1;
}
const text = paragraphs.join('\n');
const headings: Heading[] = [
  { level: 'part', title: 'PART I', offset: starts[0] },
  { level: 'chapter', title: 'CHAPTER I', offset: starts[1] },
  { level: 'chapter', title: 'CHAPTER II', offset: starts[4] },
  { level: 'part', title: 'PART II', offset: starts[6] },
  { level: 'chapter', title: 'CHAPTER I', offset: starts[7] },
];

describe('chapterSpans', () => {
  it('opens each chapter at the part headings standing before it and partitions the text', () => {
    const spans = chapterSpans(text.length, headings, starts);
    expect(spans.map((s) => [s.number, s.start])).toEqual([
      [1, 0],
      [2, starts[4]],
      [3, starts[6]],
    ]);
    expect(spans[spans.length - 1].end).toBe(text.length);
    spans.slice(1).forEach((s, i) => expect(s.start).toBe(spans[i].end));
    expect(chapterIndexAt(spans, starts[5])).toBe(1);
    expect(chapterIndexAt(spans, starts[8])).toBe(2);
  });

  it('treats a book without chapter headings as one chapter', () => {
    expect(chapterSpans(42, [], [0])).toEqual([{ number: 1, heading: null, start: 0, end: 42 }]);
  });

  it('skips a printed contents line but keeps the chapter numbering, and groups chapters by part', () => {
    const listed: Heading = { level: 'chapter', title: 'CHAPTER I CHAPTER II', offset: starts[0] };
    const withList = [listed, ...headings.slice(1)];
    const spans = chapterSpans(text.length, withList, starts);
    expect(spans.map((s) => s.number)).toEqual([2, 3, 4]);
    const tree = contentsTree(chapterSpans(text.length, headings, starts), headings);
    expect(tree.map((p) => [p.number, p.chapters.map((c) => c.inPart)])).toEqual([
      [1, [1, 2]],
      [2, [1]],
    ]);
  });
});

describe('progress', () => {
  const offsets = [0, 10, 20, 30, 40];

  it('gives the percentage and the pages read through an offset', () => {
    expect(percentOf(112, 430)).toBe(26);
    expect(pagesReadThrough(offsets, 9)).toBe(0);
    expect(pagesReadThrough(offsets, 20)).toBe(2);
    expect(pagesReadThrough(offsets, 40)).toBe(4);
  });

  it('counts the pages to the first unpassed checkpoint', () => {
    const cps = [
      { id: 'a', page: 100, passed: true },
      { id: 'b', page: 120, passed: false },
      { id: 'c', page: 215, passed: false },
    ];
    expect(nextCheckpoint(cps, 112)).toEqual({ mark: cps[1], pagesTo: 8 });
    expect(nextCheckpoint([cps[0]], 112)).toBeNull();
    // an unpassed checkpoint behind the page is not the next one
    expect(nextCheckpoint([{ id: 'x', page: 100, passed: false }, cps[1]], 112)?.mark.id).toBe('b');
  });

  it('stops at an unpassed checkpoint and opens it on every turn until it is passed', () => {
    const base = { canonicalOffsets: offsets, checkpoints: [{ id: 'cp', page: 2, passed: false }], chapter: 1, lastChapter: false };
    expect(forwardTurn({ ...base, furthest: 1, readTo: 25, lastOfChapter: false })).toEqual({
      newFurthest: 2,
      outcome: { kind: 'checkpoint', id: 'cp' },
      advance: false,
    });
    // a miss leaves it unpassed: turning back and on again meets the gate again
    expect(forwardTurn({ ...base, furthest: 2, readTo: 25, lastOfChapter: false })).toEqual({
      newFurthest: null,
      outcome: { kind: 'checkpoint', id: 'cp' },
      advance: false,
    });
    // passed: the turn goes on
    const passed = { ...base, checkpoints: [{ id: 'cp', page: 2, passed: true }] };
    expect(forwardTurn({ ...passed, furthest: 2, readTo: 25, lastOfChapter: false })).toEqual({
      newFurthest: null,
      outcome: { kind: 'page' },
      advance: true,
    });
  });

  it('ends the text shown at the gate page', () => {
    expect(gateOffset(offsets, [{ id: 'a', page: 1, passed: true }, { id: 'b', page: 2, passed: false }])).toBe(offsets[2]);
    expect(gateOffset(offsets, [{ id: 'a', page: 1, passed: true }])).toBeNull();
  });

  it('opens Chapter_Done at a chapter end and Finished at the book end, on every such turn', () => {
    const base = { canonicalOffsets: offsets, checkpoints: [], furthest: 4, readTo: 40, chapter: 3 };
    expect(forwardTurn({ ...base, lastOfChapter: true, lastChapter: false }).outcome).toEqual({ kind: 'chapterDone', chapter: 3 });
    expect(forwardTurn({ ...base, lastOfChapter: true, lastChapter: true })).toEqual({
      newFurthest: null,
      outcome: { kind: 'finished' },
      advance: false,
    });
  });
});

describe('words and marks', () => {
  const line = 'the garret, the Garret and garrets';

  it('marks the first whole-word occurrence of each dictionary word', () => {
    expect(dictionaryMarks(line, 0, line.length, ['garret', 'scowl'])).toEqual([{ start: 4, end: 10, word: 'garret' }]);
  });

  it('finds words and the word under an offset', () => {
    const words = wordSpans(line, 0, line.length);
    expect(words).toHaveLength(6);
    expect(wordAt(words, 5)).toEqual({ start: 4, end: 11 });
    expect(wordAt(words, 3)).toBeNull();
  });

  it('cuts a line at mark edges into pieces that cover it exactly', () => {
    const marks = { words: [{ start: 4, end: 10, word: 'garret' }], hunt: { start: 12, end: 22 }, say: null };
    for (const merge of [true, false]) {
      const pieces = linePieces(line, 0, line.length, marks, merge);
      expect(pieces.map((p) => line.slice(p.start, p.end)).join('')).toBe(line);
      expect(pieces.find((p) => p.word === 'garret')).toMatchObject({ start: 4, end: 10, kind: 'text' });
      expect(pieces.filter((p) => p.hunt).map((p) => line.slice(p.start, p.end)).join('')).toBe('the Garret');
    }
    expect(linePieces(line, 0, line.length, {}, true)).toEqual([{ kind: 'text', start: 0, end: line.length, hunt: false, say: false }]);
  });

  it('pins a note past heading paragraphs to the first line of prose', () => {
    const headingSet = new Set(headings.map((h) => h.offset));
    expect(noteAnchor([0, starts[3], text.length], 1, starts, headingSet)).toBe(starts[2]);
    expect(noteAnchor([0, starts[3] + 2, text.length], 2, starts, headingSet)).toBe(starts[3] + 2);
  });
});

describe('createLineMeasurer', () => {
  it('adds word widths, a gap per space and the letter spacing per character', () => {
    const m = createLineMeasurer((w) => w.length * 10, 5, { letterSpacing: 1, wordSpacing: 2 });
    expect(m.gapWidth).toBe(7);
    expect(m.measureLine('ab cde')).toBe(20 + 30 + 7 + 6);
    expect(m.measureLine('')).toBe(0);
  });
});
