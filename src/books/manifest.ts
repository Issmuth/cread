/**
 * The Bundled_Books (Requirement 35.1): each book's catalogue key, its Project Gutenberg ebook
 * number (35.2) and its Canonical_Page count P, the page count of `META` in design/app.js (36.1).
 *
 * Read by `scripts/build-books.ts` (the Text_Pipeline) and by the loader in `./index.ts`.
 * Pure data: no React, React Native or Node imports.
 */
export const BUNDLED_BOOKS = [
  { id: 'happyprince', gutenbergId: 902, pages: 64 },
  { id: 'ripvanwinkle', gutenbergId: 64636, pages: 40 },
  { id: 'peterrabbit', gutenbergId: 14838, pages: 58 },
  { id: 'amontillado', gutenbergId: 1063, pages: 12 },
  { id: 'reddeath', gutenbergId: 1064, pages: 10 },
  { id: 'wallpaper', gutenbergId: 1952, pages: 28 },
  { id: 'crime', gutenbergId: 2554, pages: 430 },
  { id: 'dracula', gutenbergId: 345, pages: 418 },
  { id: 'pride', gutenbergId: 1342, pages: 476 },
  { id: 'mummy', gutenbergId: 2868, pages: 295 },
] as const;

export type BundledBookEntry = (typeof BUNDLED_BOOKS)[number];
export type BundledBookId = BundledBookEntry['id'];

/** Source file of a book under `scripts/books-src/`, as downloaded from Project Gutenberg. */
export function sourceFileName(gutenbergId: number): string {
  return `pg${gutenbergId}.txt`;
}
