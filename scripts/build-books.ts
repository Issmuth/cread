/// <reference types="node" />
/**
 * Text_Pipeline (Requirements 35.1 to 35.6, 36.1).
 *
 * Reads each Bundled_Book's Project Gutenberg plain-text file from scripts/books-src/ and writes
 * src/books/generated/<id>.json (a `BundledBook`): the paragraphs in order, the part and chapter
 * headings with their offsets, and the Canonical_Page boundaries for the book's page count P.
 *
 *   npm run books    rebuild every Bundled_Book
 *
 * The work is done by the pure engines in src/engines/textPipeline.ts and src/engines/pagination.ts;
 * this file only reads, writes and reports. The run exits 1, writing nothing, when any book fails the
 * round trip (35.5) or has a Canonical_Page outside ±15 % of the mean page length (36.1).
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { registerHooks } from 'node:module';
import path from 'node:path';

// Node strips the types of .ts files but resolves imports as written. The app's sources import
// each other without extensions (Metro and Jest add them), so add `.ts` when a relative
// import does not resolve as written.
registerHooks({
  resolve(specifier, context, nextResolve) {
    try {
      return nextResolve(specifier, context);
    } catch (error) {
      if (/^\.\.?\//.test(specifier) && path.extname(specifier) === '') {
        return nextResolve(`${specifier}.ts`, context);
      }
      throw error;
    }
  },
});

const { BUNDLED_BOOKS, sourceFileName } = await import('../src/books/manifest');
const { processBook, stripGutenberg, splitParagraphs, joinParagraphs } = await import('../src/engines/textPipeline');
const { canonicalise, CANONICAL_TOLERANCE } = await import('../src/engines/pagination');
type BundledBook = import('../src/domain/bundledBook').BundledBook;

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC_DIR = path.join(ROOT, 'scripts', 'books-src');
const OUT_DIR = path.join(ROOT, 'src', 'books', 'generated');

interface Built {
  book: BundledBook;
  chars: number;
  /** Shortest and longest Canonical_Page as a signed fraction of the mean. */
  spread: [min: number, max: number];
}

function pageSpread(offsets: readonly number[]): [number, number] {
  const pages = offsets.length - 1;
  const mean = (offsets[pages] - offsets[0]) / pages;
  let min = Infinity;
  let max = -Infinity;
  for (let p = 1; p <= pages; p++) {
    const dev = (offsets[p] - offsets[p - 1] - mean) / mean;
    if (dev < min) min = dev;
    if (dev > max) max = dev;
  }
  return [min, max];
}

const pct = (x: number) => `${x >= 0 ? '+' : ''}${(x * 100).toFixed(1)} %`;

/** The numbers behind a failed book, so the message says how far off it is. */
function diagnose(raw: string, pages: number): string {
  try {
    const text = joinParagraphs(splitParagraphs(stripGutenberg(raw)));
    const offsets = canonicalise(text, pages);
    const mean = text.length / pages;
    const [min, max] = pageSpread(offsets);
    return `${text.length} chars, mean page ${mean.toFixed(1)} chars, pages range ${pct(min)} to ${pct(max)} (allowed ±${CANONICAL_TOLERANCE * 100} %)`;
  } catch {
    return 'no page statistics (the text did not clean or canonicalise)';
  }
}

async function build(): Promise<number> {
  const built: Built[] = [];
  const failures: string[] = [];
  for (const entry of BUNDLED_BOOKS) {
    const file = path.join(SRC_DIR, sourceFileName(entry.gutenbergId));
    let raw: string;
    try {
      raw = await readFile(file, 'utf8');
    } catch {
      failures.push(`${entry.id}: missing source file ${path.relative(ROOT, file)}`);
      continue;
    }
    try {
      const { paragraphs, headings, canonicalOffsets, text } = processBook(raw, entry.pages);
      built.push({
        book: { id: entry.id, gutenbergId: entry.gutenbergId, paragraphs, headings, canonicalOffsets },
        chars: text.length,
        spread: pageSpread(canonicalOffsets),
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      failures.push(`${entry.id} (Gutenberg #${entry.gutenbergId}, P = ${entry.pages}): ${message}\n    ${diagnose(raw, entry.pages)}`);
    }
  }

  if (failures.length > 0) {
    console.error(`build-books: ${failures.length} of ${BUNDLED_BOOKS.length} books failed, nothing written:`);
    for (const f of failures) console.error(`  ${f}`);
    return 1;
  }

  await mkdir(OUT_DIR, { recursive: true });
  for (const { book, chars, spread } of built) {
    await writeFile(path.join(OUT_DIR, `${book.id}.json`), `${JSON.stringify(book)}\n`, 'utf8');
    const pages = book.canonicalOffsets.length - 1;
    console.log(
      `${book.id.padEnd(13)} #${String(book.gutenbergId).padEnd(6)} P=${String(pages).padEnd(4)} ` +
        `${String(chars).padStart(8)} chars ${String(book.paragraphs.length).padStart(5)} paragraphs ` +
        `${String(book.headings.length).padStart(4)} headings  pages ${pct(spread[0])} to ${pct(spread[1])}`
    );
  }
  console.log(`build-books: wrote ${built.length} books to ${path.relative(ROOT, OUT_DIR)}`);
  return 0;
}

process.exitCode = await build();
