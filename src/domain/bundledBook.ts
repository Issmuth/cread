/**
 * Bundled_Book text model (design "Data Models"). Offsets are UTF-16 indices into the
 * book's reading text, which is `paragraphs.join(PARAGRAPH_SEPARATOR)`.
 */
export type BookId = string;

/** Joins paragraphs into the reading text. One newline per paragraph break. */
export const PARAGRAPH_SEPARATOR = '\n';

export type HeadingLevel = 'part' | 'chapter';

export interface Heading {
  level: HeadingLevel;
  title: string;
  /** Offset of the heading's first character in the reading text. */
  offset: number;
}

export interface BundledBook {
  id: BookId;
  gutenbergId: number;
  paragraphs: string[];
  headings: Heading[];
  /** Canonical_Page boundaries, length P + 1: page p (1-based) is [offsets[p-1], offsets[p]). */
  canonicalOffsets: number[];
}
