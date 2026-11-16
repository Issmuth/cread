/**
 * Bundled_Book loader (Requirement 35.1). Each book's JSON is written by `npm run books`
 * (scripts/build-books.ts) and required only when the book is first opened, so the large texts
 * stay out of the startup bundle evaluation.
 */
import type { BookId, BundledBook, Heading } from '../domain/bundledBook';
import { BUNDLED_BOOKS, type BundledBookId } from './manifest';

export { BUNDLED_BOOKS, type BundledBookEntry, type BundledBookId } from './manifest';

/** Metro and Jest need literal `require` paths, so each book has its own line. */
const SOURCES: Readonly<Record<BundledBookId, () => unknown>> = {
  happyprince: () => require('./generated/happyprince.json'),
  ripvanwinkle: () => require('./generated/ripvanwinkle.json'),
  peterrabbit: () => require('./generated/peterrabbit.json'),
  amontillado: () => require('./generated/amontillado.json'),
  reddeath: () => require('./generated/reddeath.json'),
  wallpaper: () => require('./generated/wallpaper.json'),
  crime: () => require('./generated/crime.json'),
  dracula: () => require('./generated/dracula.json'),
  pride: () => require('./generated/pride.json'),
  mummy: () => require('./generated/mummy.json'),
};

const cache = new Map<BundledBookId, BundledBook>();

export function isBundledBookId(id: BookId): id is BundledBookId {
  return Object.prototype.hasOwnProperty.call(SOURCES, id);
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const isNumberArray = (v: unknown): v is number[] => Array.isArray(v) && v.every((n) => typeof n === 'number');
const isHeading = (v: unknown): v is Heading =>
  isRecord(v) &&
  (v.level === 'part' || v.level === 'chapter') &&
  typeof v.title === 'string' &&
  typeof v.offset === 'number';

/** Checks the generated JSON against `BundledBook` and the manifest, so a stale file fails loudly. */
function toBundledBook(id: BundledBookId, json: unknown): BundledBook {
  const entry = BUNDLED_BOOKS.find((b) => b.id === id);
  if (
    !entry ||
    !isRecord(json) ||
    json.id !== id ||
    json.gutenbergId !== entry.gutenbergId ||
    !Array.isArray(json.paragraphs) ||
    !json.paragraphs.every((p) => typeof p === 'string') ||
    !Array.isArray(json.headings) ||
    !json.headings.every(isHeading) ||
    !isNumberArray(json.canonicalOffsets) ||
    json.canonicalOffsets.length !== entry.pages + 1
  ) {
    throw new Error(`Bundled book "${id}" does not match the manifest; run \`npm run books\``);
  }
  return {
    id,
    gutenbergId: entry.gutenbergId,
    paragraphs: json.paragraphs,
    headings: json.headings,
    canonicalOffsets: json.canonicalOffsets,
  };
}

/** Loads a Bundled_Book's text, headings and Canonical_Pages (cached after the first call). */
export function loadBundledBook(id: BundledBookId): BundledBook {
  let book = cache.get(id);
  if (!book) {
    book = toBundledBook(id, SOURCES[id]());
    cache.set(id, book);
  }
  return book;
}
