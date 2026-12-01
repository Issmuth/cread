/** A place in a book in words: "Part 1, chapter 3", "Chapter 3", "Part 1", or '' (39.8). */
import type { CopyLookup } from '@/copy';
import type { BookPlace } from '@/engines/hunt';

export function placeLabel(t: CopyLookup, { partNo: part, chapterNo: chapter }: BookPlace): string {
  if (part !== null && chapter !== null) return t('bookSearch.partChapter', { part, chapter });
  if (chapter !== null) return t('bookSearch.chapter', { chapter });
  if (part !== null) return t('bookSearch.part', { part });
  return '';
}
