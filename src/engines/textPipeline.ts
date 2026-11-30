/**
 * Text_Pipeline core (Requirement 35, design "Build scripts"). The `scripts/` runner reads
 * the Project Gutenberg files and calls these pure functions.
 *
 * Pure TypeScript: no React, React Native or DOM imports.
 */
import { PARAGRAPH_SEPARATOR, type Heading } from '../domain/bundledBook';
import { canonicalise, canonicalViolations } from './pagination';

const START_MARKER = /^\*{3}\s*START OF (?:THE|THIS) PROJECT GUTENBERG E-?BOOK\b.*$/im;
const END_MARKERS: readonly RegExp[] = [
  /^\*{3}\s*END OF (?:THE|THIS) PROJECT GUTENBERG E-?BOOK\b.*$/im,
  /^End of (?:the )?Project Gutenberg(?:'s)?\b.*$/im,
];
/** Producer credits that sit between the start marker and the work. */
const CREDIT_PARAGRAPH = /^(?:produced by|transcribed (?:by|from)|e-?text prepared by)\b/i;
/** A transcriber's picture mark, "[Illustration]" or "[Illustration: caption]", which the Reader has no picture for. */
const ILLUSTRATION = /\[Illustration(?::[^\]]*)?\]/gi;
const CHAPTER_LINE = /^chapter\s+[ivxlc\d]+\.?$/i;

/** A picture mark goes, all but a caption's closing chapter line (Pride and Prejudice's "Chapter I."). */
function keepCaptionHeading(mark: string): string {
  const lines = mark.slice(1, -1).split('\n').map((l) => l.trim()).filter((l) => l !== '');
  const last = lines.at(-1) ?? '';
  return lines.length > 1 && CHAPTER_LINE.test(last) ? `\n\n${last}\n\n` : '';
}

function normaliseNewlines(text: string): string {
  return text.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n');
}

/**
 * Removes the Project Gutenberg header and footer (35.3): keeps the text after the
 * `*** START OF ... ***` line and before the first end marker, then drops leading producer
 * credit paragraphs and the "[Illustration]" marks (a paragraph holding nothing else goes with its
 * mark). Throws when the start or end marker is missing, so a malformed source
 * fails the build instead of shipping licence text.
 */
export function stripGutenberg(raw: string): string {
  const text = normaliseNewlines(raw);
  const start = START_MARKER.exec(text);
  if (!start) throw new Error('stripGutenberg: no "*** START OF THE PROJECT GUTENBERG EBOOK" line');
  const bodyFrom = start.index + start[0].length;
  const rest = text.slice(bodyFrom);
  let bodyTo = -1;
  for (const marker of END_MARKERS) {
    const m = marker.exec(rest);
    if (m && (bodyTo < 0 || m.index < bodyTo)) bodyTo = m.index;
  }
  if (bodyTo < 0) throw new Error('stripGutenberg: no "*** END OF THE PROJECT GUTENBERG EBOOK" line');
  const blocks = rest
    .slice(0, bodyTo)
    // before the split, as a caption can run over blank lines
    .replace(ILLUSTRATION, keepCaptionHeading)
    .split(/\n[ \t]*\n/)
    .filter((block) => block.trim() !== '');
  let first = 0;
  while (first < blocks.length && (blocks[first].trim() === '' || CREDIT_PARAGRAPH.test(blocks[first].trim()))) {
    first++;
  }
  return blocks.slice(first).join('\n\n').trim();
}

/**
 * Splits cleaned text into paragraphs at blank lines (35.4). Hard-wrapped lines inside a
 * paragraph are joined and whitespace runs collapse to one space; empty paragraphs are dropped.
 */
export function splitParagraphs(text: string): string[] {
  return normaliseNewlines(text)
    .split(/\n[ \t]*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 0);
}

/** A zero-width space: no width, not a word character, and a place a line may break. */
const ZWSP = '\u200B';

/**
 * Plain-text conventions as print shows them, each keeping the paragraph's length so every offset into
 * a book (positions, checkpoints, hunt lines, notes) stays where it was (device review): Gutenberg's `--`
 * is an em dash and a zero-width space a line may break at, and the underscores around an `_italic_`
 * word become zero-width spaces, as the Reader has no italics.
 */
export function typeset(paragraph: string): string {
  return paragraph
    .replace(/(?<!-)--(?!-)/g, `\u2014${ZWSP}`)
    .replace(/(^|[\s(\u201c\u2018"'[])_(?=\S)/g, `$1${ZWSP}`)
    .replace(/(?<=\S)_(?=$|[\s).,;:!?\u201d\u2019"'\]\u2014-])/g, ZWSP);
}

/** The reading text that every offset refers to. */
export function joinParagraphs(paragraphs: readonly string[]): string {
  return paragraphs.join(PARAGRAPH_SEPARATOR);
}

/** Offset of each paragraph's first character in `joinParagraphs(paragraphs)`. */
export function paragraphOffsets(paragraphs: readonly string[]): number[] {
  const out: number[] = [];
  let o = 0;
  for (const p of paragraphs) {
    out.push(o);
    o += p.length + PARAGRAPH_SEPARATOR.length;
  }
  return out;
}

/** `word` as written in upper case, title case or lower case. */
function anyCase(words: readonly string[]): string {
  return words
    .flatMap((w) => [w.toUpperCase(), w[0].toUpperCase() + w.slice(1), w])
    .join('|');
}
const NUMBER_WORDS = anyCase([
  'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven',
  'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen',
  'twenty', 'first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth',
  'tenth', 'eleventh', 'twelfth', 'last',
]);
/**
 * Keyword, then an upper-case Roman numeral, a number or a number word, then the end or
 * punctuation. Roman numerals must be upper case so "Book did..." is not a heading.
 */
const HEADING = new RegExp(
  `^(${anyCase(['part', 'book', 'chapter'])})\\s+(?:(?:${anyCase(['the'])})\\s+)?` +
    `(?:[IVXLCDM]+|\\d+|${NUMBER_WORDS})(?=$|[\\s.:,;\\-\\u2013\\u2014\\]])`
);
/** Longest paragraph still treated as a heading. */
const MAX_HEADING_LENGTH = 80;

/**
 * Finds part and chapter headings with their offsets in the reading text (35.4). A heading
 * is a short paragraph opening with "Part" or "Book" (part) or "Chapter" (chapter) followed
 * by a numeral, e.g. "PART I", "CHAPTER IV.", "Chapter 12".
 */
export function findHeadings(paragraphs: readonly string[]): Heading[] {
  const offsets = paragraphOffsets(paragraphs);
  const out: Heading[] = [];
  paragraphs.forEach((p, i) => {
    if (p.length > MAX_HEADING_LENGTH) return;
    const m = HEADING.exec(p);
    if (!m) return;
    const level = m[1].toLowerCase() === 'chapter' ? 'chapter' : 'part';
    out.push({ level, title: p, offset: offsets[i] });
  });
  return out;
}

/** Whitespace-insensitive round-trip check of 35.5: joined paragraphs give back the cleaned text. */
export function roundTripMatches(cleaned: string, paragraphs: readonly string[]): boolean {
  const squash = (s: string) => s.replace(/\s+/g, ' ').trim();
  return squash(cleaned) === squash(joinParagraphs(paragraphs));
}

export interface ProcessedBook {
  text: string;
  paragraphs: string[];
  headings: Heading[];
  canonicalOffsets: number[];
}

/**
 * Full pipeline for one book (35.3 to 35.5, 36.1): strip, split, find headings, canonicalise.
 * Throws when the round trip fails or any Canonical_Page leaves the ±15 % band, so the build fails.
 */
export function processBook(raw: string, pages: number): ProcessedBook {
  const cleaned = stripGutenberg(raw);
  const split = splitParagraphs(cleaned);
  if (!roundTripMatches(cleaned, split)) {
    throw new Error('processBook: joined paragraphs do not match the cleaned text');
  }
  // dashes and italics as print shows them, every offset unchanged
  const paragraphs = split.map(typeset);
  const text = joinParagraphs(paragraphs);
  const canonicalOffsets = canonicalise(text, pages);
  const bad = canonicalViolations(canonicalOffsets);
  if (bad.length > 0) {
    throw new Error(`processBook: Canonical_Pages ${bad.slice(0, 10).join(', ')} are outside ±15 % of the mean`);
  }
  return { text, paragraphs, headings: findHeadings(paragraphs), canonicalOffsets };
}
