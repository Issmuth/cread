import { search } from './bookSearch';
import {
    canonicalise,
    canonicalViolations,
    createScreenPager,
    locate,
    pageContaining,
    PREFETCH_AHEAD,
    screenPages,
    type PageFit,
} from './pagination';
import { findHeadings, joinParagraphs, processBook, splitParagraphs, stripGutenberg, typeset } from './textPipeline';

/** Fixed-width fake measurer: 10 units per character. */
const fit = (over: Partial<PageFit> = {}): PageFit => ({
  width: 200,
  height: 60,
  lineHeight: 20,
  paragraphGap: 0,
  indent: 0,
  measurer: { measureLine: (s) => s.length * 10 },
  ...over,
});

const RAW = [
  'The Project Gutenberg eBook of Test',
  '',
  '*** START OF THE PROJECT GUTENBERG EBOOK TEST ***',
  '',
  'Produced by Someone',
  '',
  'PART I',
  '',
  'CHAPTER I',
  '',
  'The landlady lived',
  'upstairs.',
  '',
  'He owed the LANDLADY money. She waited.',
  '',
  'CHAPTER II',
  '',
  'At last the landlady came down.',
  '',
  '*** END OF THE PROJECT GUTENBERG EBOOK TEST ***',
  'License text',
].join('\r\n');

describe('textPipeline', () => {
  it('strips the header, credits and footer and splits paragraphs', () => {
    const body = stripGutenberg(RAW);
    expect(body.startsWith('PART I')).toBe(true);
    expect(body).not.toMatch(/Gutenberg|License|Produced/);
    expect(splitParagraphs(body)[2]).toBe('The landlady lived upstairs.');
  });

  it('finds part and chapter headings at their offsets', () => {
    const paragraphs = splitParagraphs(stripGutenberg(RAW));
    const text = joinParagraphs(paragraphs);
    const heads = findHeadings(paragraphs);
    expect(heads.map((h) => [h.level, h.title])).toEqual([
      ['part', 'PART I'],
      ['chapter', 'CHAPTER I'],
      ['chapter', 'CHAPTER II'],
    ]);
    for (const h of heads) expect(text.startsWith(h.title, h.offset)).toBe(true);
    expect(findHeadings(['Book did not matter.', 'Chapter In which'])).toEqual([]);
  });

  it('drops picture marks, captions over blank lines included, but keeps a caption chapter line', () => {
    const raw = RAW.replace(
      'CHAPTER I\r\n',
      '[Illustration: THE TITLE\r\n\r\nChapter I.]\r\n\r\nThe [Illustration] cat sat.\r\n\r\n[Illustration]\r\n'
    );
    expect(splitParagraphs(stripGutenberg(raw)).slice(0, 3)).toEqual(['PART I', 'Chapter I.', 'The cat sat.']);
  });
});

describe('pagination', () => {
  const text = Array.from({ length: 200 }, (_, i) => `word${i % 7}`).join(' ');

  it('makes exactly P canonical pages at word starts within ±15 %', () => {
    const offsets = canonicalise(text, 17);
    expect(offsets).toHaveLength(18);
    expect(offsets[0]).toBe(0);
    expect(offsets[17]).toBe(text.length);
    for (let i = 1; i < 17; i++) {
      expect(offsets[i]).toBeGreaterThan(offsets[i - 1]);
      expect(text[offsets[i] - 1]).toBe(' ');
    }
    expect(canonicalViolations(offsets)).toEqual([]);
    expect(locate(offsets, 0)).toBe(1);
    expect(locate(offsets, text.length)).toBe(17);
  });

  it('screen pages partition the text and fit the area', () => {
    const f = fit({ paragraphGap: 5, indent: 20 });
    const t = 'alpha beta gamma delta\nepsilon zeta eta theta iota\nkappa lambda mu nu xi omicron pi';
    const pager = createScreenPager(t, f);
    const ranges = pager.all();
    expect(ranges.map(([s, e]) => t.slice(s, e)).join('')).toBe(t);
    ranges.forEach((_, i) => {
      const lines = pager.lines(i);
      const last = lines[lines.length - 1];
      expect(last.top + f.lineHeight).toBeLessThanOrEqual(f.height);
      for (const l of lines) expect(l.indent + (l.end - l.start) * 10).toBeLessThanOrEqual(f.width);
    });
    expect(screenPages(t, f)).toEqual(ranges);
  });

  it('keeps the reading position after re-pagination and prefetches 3 pages', () => {
    const before = screenPages(text, fit());
    const firstChar = before[5][0];
    const after = screenPages(text, fit({ width: 130, height: 100 }));
    const p = pageContaining(after, firstChar);
    expect(after[p][0]).toBeLessThanOrEqual(firstChar);
    expect(after[p][1]).toBeGreaterThan(firstChar);

    const pager = createScreenPager(text, fit());
    pager.prefetch(2);
    expect(pager.ranges()).toHaveLength(2 + PREFETCH_AHEAD + 1);
    expect(pager.pageAt(firstChar)).toBe(5);
  });
});

describe('bookSearch', () => {
  it('shows matches up to the Furthest_Page and counts the rest', () => {
    const book = processBook(RAW, 2);
    const all = search(book, 'Landlady', 2);
    expect(all.hits).toHaveLength(3);
    expect(all.lockedCount).toBe(0);
    expect(all.hits[1].snippet).toMatchObject({ before: 'He owed the ', match: 'LANDLADY', after: ' money.' });
    expect(all.hits[2].place).toMatchObject({ partNo: 1, chapterNo: 2 });

    const early = search(book, 'landlady', 1);
    expect(early.hits.every((h) => h.page <= 1)).toBe(true);
    expect(early.hits.length + early.lockedCount).toBe(3);
    expect(search(book, '  ', 2).hits).toEqual([]);
  });
});

describe('typeset (device review)', () => {
  it('prints dashes and drops italic underscores, keeping every length', () => {
    const cases = [
      ['their lying--one can always forgive lying--lying is', 'their lying—\u200Bone can always forgive lying—\u200Blying is'],
      ['(_Mem._, get recipe for this also.)', '(\u200BMem.\u200B, get recipe for this also.)'],
      ['going lippity--lippity--not very fast', 'going lippity—\u200Blippity—\u200Bnot very fast'],
      ['a snake_case name and ---- stay', 'a snake_case name and ---- stay'],
      // a dated heading: the closing underscore before a dash goes too (the read-along finds it)
      ['_4 May._--I found that', '\u200B4 May.\u200B\u2014\u200BI found that'],
    ];
    for (const [plain, printed] of cases) {
      expect(typeset(plain)).toBe(printed);
      expect(typeset(plain)).toHaveLength(plain.length);
    }
  });
});
