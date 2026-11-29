import { readFileSync } from 'fs';
import path from 'path';

import { joinParagraphs, processBook, roundTripMatches, splitParagraphs, stripGutenberg, typeset } from '../engines/textPipeline';
import { canonicalViolations } from '../engines/pagination';
import { BUNDLED_BOOKS, isBundledBookId, loadBundledBook } from './index';
import { sourceFileName } from './manifest';

const SRC_DIR = path.join(__dirname, '..', '..', 'scripts', 'books-src');
const readSource = (gutenbergId: number) => readFileSync(path.join(SRC_DIR, sourceFileName(gutenbergId)), 'utf8');

describe('bundled books', () => {
  it('bundles the ten required books (35.1)', () => {
    expect(BUNDLED_BOOKS.map((b) => b.id).sort()).toEqual(
      ['amontillado', 'crime', 'dracula', 'happyprince', 'mummy', 'peterrabbit', 'pride', 'reddeath', 'ripvanwinkle', 'wallpaper']
    );
    expect(isBundledBookId('crime')).toBe(true);
    expect(isBundledBookId('annakarenina')).toBe(false);
  });

  describe.each(BUNDLED_BOOKS.map((b) => [b.id, b] as const))('%s', (id, entry) => {
    const book = loadBundledBook(id);
    const text = joinParagraphs(book.paragraphs);

    it('records its Gutenberg ebook number and has exactly P Canonical_Pages within ±15 % (35.2, 36.1)', () => {
      expect(book.gutenbergId).toBe(entry.gutenbergId);
      const offsets = book.canonicalOffsets;
      expect(offsets).toHaveLength(entry.pages + 1);
      expect(offsets[0]).toBe(0);
      expect(offsets[entry.pages]).toBe(text.length);
      for (let p = 1; p <= entry.pages; p++) expect(offsets[p]).toBeGreaterThan(offsets[p - 1]);
      expect(canonicalViolations(offsets)).toEqual([]);
    });

    it('places each heading at the start of its paragraph (35.4)', () => {
      for (const h of book.headings) {
        expect(text.slice(h.offset, h.offset + h.title.length)).toBe(h.title);
        expect(h.offset === 0 || text[h.offset - 1] === '\n').toBe(true);
      }
    });

    it('matches a fresh pipeline run on its source file and round-trips the cleaned text (35.3, 35.5, 35.6)', () => {
      const raw = readSource(entry.gutenbergId);
      const fresh = processBook(raw, entry.pages);
      expect(fresh.paragraphs).toEqual(book.paragraphs);
      expect(fresh.headings).toEqual(book.headings);
      expect(fresh.canonicalOffsets).toEqual(book.canonicalOffsets);
      // the cleaned text round-trips, and the bundle is it typeset with every length kept
      const split = splitParagraphs(stripGutenberg(raw));
      expect(roundTripMatches(stripGutenberg(raw), split)).toBe(true);
      expect(book.paragraphs).toEqual(split.map(typeset));
      expect(book.paragraphs.map((p) => p.length)).toEqual(split.map((p) => p.length));
      expect(text).not.toMatch(/\*\*\* ?(START|END) OF (THE|THIS) PROJECT GUTENBERG/i);
    });
  });

  it('returns the cached book on a second load', () => {
    expect(loadBundledBook('reddeath')).toBe(loadBundledBook('reddeath'));
  });
});
