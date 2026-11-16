/**
 * Seed_Data: the week's hunt (29.2).
 *
 * Sources:
 * - The Current_Hunt_Line, the third of 5 with the first 2 found: its sentence (design/index.html
 *   line 566, `#huntLine`), its clue (line 392 and the `#huntBar` text, line 574) and its miss hint
 *   (design/app.js line 631).
 *
 * PLACEHOLDERS: the Prototype names only the Current_Hunt_Line. Lines 1, 2, 4 and 5 are the
 * sentences around it on the same Reader_Screen page (the two before and the two after), and their
 * clues and miss hints are placeholder text to be replaced when the design gives them.
 */
import { loadBundledBook } from '@/books';
import { PARAGRAPH_SEPARATOR, type HuntLine } from '@/domain';
import { sentencesIn } from '@/engines/checkpoints';
import type { HuntRecord } from '../graph';

const HUNT_BOOK = 'crime';
const GARRET = 'His garret was under the roof of a high, five-storied house and was more like a cupboard than a room.';
/** How far around the Current_Hunt_Line to look for its neighbouring sentences. */
const WINDOW = 3000;

const CURRENT = {
  clue: "A young man's room is compared to a piece of furniture.",
  missHint: 'Not this one. Look for a room that is likened to furniture.',
};

const placeholder = (n: number) => ({
  clue: `Placeholder clue for hunt line ${n}.`,
  missHint: `Not this one. Placeholder hint for hunt line ${n}.`,
});

export const HUNT_LINE_IDS = ['hunt-1', 'hunt-2', 'hunt-3', 'hunt-4', 'hunt-5'] as const;

export function seedHunt(): HuntRecord {
  const book = loadBundledBook(HUNT_BOOK);
  const text = book.paragraphs.join(PARAGRAPH_SEPARATOR);
  const at = text.indexOf(GARRET);
  if (at < 0) throw new Error('Seed_Data: the Current_Hunt_Line is not in Crime and Punishment');
  const sentences = sentencesIn(text, Math.max(0, at - WINDOW), Math.min(text.length, at + WINDOW));
  const i = sentences.findIndex((s) => s.start === at);
  if (i < 2 || i + 2 >= sentences.length) throw new Error('Seed_Data: no sentences around the Current_Hunt_Line');
  const lines: HuntLine[] = HUNT_LINE_IDS.map((id, n) => {
    const span = sentences[i - 2 + n];
    const words = n === 2 ? CURRENT : placeholder(n + 1);
    return { id, bookId: HUNT_BOOK, start: span.start, end: span.end, ...words, found: n < 2 };
  });
  return { lines, currentId: HUNT_LINE_IDS[2] };
}
