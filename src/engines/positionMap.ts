/**
 * Keeping a reader's place when a book's text is re-published (backend Requirement 11.4). A newer
 * Book_Version of a book differs from the old one by paragraphs removed or inserted, so a position is
 * carried across by paragraph: the paragraph it sat in, matched in the new text in order, at the same
 * distance into it; or, when that paragraph is gone, the start of the next paragraph that remains.
 */
import { paragraphOffsets } from './textPipeline';

/**
 * For each old paragraph, the index of the same paragraph in the new text, or -1 when it was removed.
 * Matches in order: each old paragraph takes the first equal new paragraph after the previous match, so
 * a run of inserted or removed paragraphs never reorders the rest.
 */
export function matchParagraphs(before: readonly string[], after: readonly string[]): number[] {
  const at = new Map<string, number[]>();
  after.forEach((p, i) => {
    const list = at.get(p);
    if (list) list.push(i);
    else at.set(p, [i]);
  });
  const next = new Map<string, number>();
  const out: number[] = [];
  let last = -1;
  for (const p of before) {
    const list = at.get(p) ?? [];
    let k = next.get(p) ?? 0;
    while (k < list.length && list[k] <= last) k++;
    if (k < list.length) {
      last = list[k];
      out.push(last);
      next.set(p, k + 1);
    } else {
      out.push(-1);
    }
  }
  return out;
}

/** The paragraph holding `offset` in a text of these paragraphs (the last one for an offset past the end). */
function paragraphAt(starts: readonly number[], offset: number): number {
  let lo = 0;
  let hi = starts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (starts[mid] <= offset) lo = mid;
    else hi = mid - 1;
  }
  return lo;
}

/** The text offset in `after` of the place `offset` marks in `before` (0 for an empty text). */
export function mapPosition(before: readonly string[], after: readonly string[], offset: number): number {
  if (before.length === 0 || after.length === 0) return 0;
  const oldStarts = paragraphOffsets(before);
  const newStarts = paragraphOffsets(after);
  const i = paragraphAt(oldStarts, Math.max(0, offset));
  const into = Math.min(Math.max(0, offset - oldStarts[i]), before[i].length);
  const matches = matchParagraphs(before, after);
  if (matches[i] >= 0) return newStarts[matches[i]] + into;
  // the paragraph was removed: the start of the next one that remains, else the end of the text
  for (let k = i + 1; k < matches.length; k++) if (matches[k] >= 0) return newStarts[matches[k]];
  const lastStart = newStarts[after.length - 1];
  return lastStart + after[after.length - 1].length;
}
