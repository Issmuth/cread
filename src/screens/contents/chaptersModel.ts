/**
 * What the Contents_Screen's Chapters panel shows (40.2), from the book's parts and chapters, the
 * User's place, their Checkpoints and where friends are. Parts before the User's part fold into one
 * row each, the User's part lists its chapters, and the parts after fold into one row.
 *
 * Pure: no React or React Native import.
 */
import type { ReaderPosition } from '@/domain';
import { contentsTree, nextCheckpoint, pageAt, type CheckpointMark, type ChapterSpan } from '@/engines/readerLayout';
import type { Heading } from '@/domain/bundledBook';

import type { ChapterMark } from './ChapterRow';

export interface ChapterItem {
  /** The chapter's number in the book, as the Reader_Screen opens it. */
  readonly number: number;
  readonly inPart: number;
  readonly startPage: number;
  readonly mark: ChapterMark;
  readonly checkpointPassed: boolean;
  readonly friends: readonly ReaderPosition[];
}

export interface PartItem {
  readonly number: number;
  readonly startPage: number;
  /** The book's chapter number of the part's first chapter. */
  readonly firstChapter: number;
  readonly chapters: readonly ChapterItem[];
  readonly read: number;
  readonly checkpoints: number;
  readonly checkpointsPassed: number;
  readonly friends: readonly ReaderPosition[];
}

export interface ChaptersModel {
  readonly before: readonly PartItem[];
  readonly current: PartItem | null;
  readonly after: readonly PartItem[];
  readonly currentPage: number;
  /** The next unpassed Checkpoint's page, or null. */
  readonly checkpointAt: number | null;
}

export interface ChaptersInput {
  readonly chapters: readonly ChapterSpan[];
  readonly headings: readonly Heading[];
  readonly canonicalOffsets: readonly number[];
  readonly position: number;
  readonly furthest: number;
  readonly checkpoints: readonly CheckpointMark[];
  readonly friends: readonly ReaderPosition[];
}

export function chaptersModel(input: ChaptersInput): ChaptersModel {
  const { canonicalOffsets: offsets, position, furthest, checkpoints, friends } = input;
  const pages = offsets.length - 1;
  const currentPage = pageAt(offsets, position);
  const tree = contentsTree(input.chapters, input.headings);
  const parts: PartItem[] = tree.map((part) => {
    const chapters: ChapterItem[] = part.chapters.map(({ span, inPart }) => {
      const startPage = pageAt(offsets, span.start);
      const endPage = Math.min(pages, pageAt(offsets, Math.max(span.start, span.end - 1)));
      const inside = (page: number) => page >= startPage && page <= endPage;
      const here = position >= span.start && position < span.end;
      const marks = checkpoints.filter((c) => inside(c.page));
      const mark: ChapterMark = here ? 'at' : endPage <= furthest ? 'ok' : 'none';
      return {
        number: span.number,
        inPart,
        startPage,
        mark,
        checkpointPassed: marks.length > 0 && marks.every((c) => c.passed),
        friends: friends.filter((f) => inside(f.page)),
      };
    });
    const first = part.chapters[0]?.span;
    const last = part.chapters[part.chapters.length - 1]?.span;
    const startPage = first === undefined ? 1 : pageAt(offsets, first.start);
    const endPage = last === undefined ? pages : Math.min(pages, pageAt(offsets, Math.max(last.start, last.end - 1)));
    const marks = checkpoints.filter((c) => c.page >= startPage && c.page <= endPage);
    return {
      number: part.number,
      startPage,
      firstChapter: first?.number ?? 1,
      chapters,
      read: chapters.filter((c) => c.mark === 'ok').length,
      checkpoints: marks.length,
      checkpointsPassed: marks.filter((c) => c.passed).length,
      friends: friends.filter((f) => f.page >= startPage && f.page <= endPage),
    };
  });
  const at = parts.findIndex((p) => p.chapters.some((c) => c.mark === 'at'));
  const current = at >= 0 ? parts[at] : (parts[0] ?? null);
  const index = at >= 0 ? at : 0;
  return {
    before: parts.slice(0, index),
    current,
    after: parts.slice(index + 1),
    currentPage,
    checkpointAt: nextCheckpoint(checkpoints, currentPage)?.mark.page ?? null,
  };
}
