/**
 * Seed_Data: the week's hunt (29.2).
 *
 * Sources:
 * - The Current_Hunt_Line, the third of 5 with the first 2 found: its sentence (design/index.html
 *   line 566, `#huntLine`), its clue (line 392 and the `#huntBar` text, line 574) and its miss hint
 *   (design/app.js line 631).
 *
 * The Prototype names only the Current_Hunt_Line. Lines 1, 2, 4 and 5 are the sentences around it
 * on the same Reader_Screen page (the two before and the two after); their clues and miss hints were
 * written for them (user review, 30 Nov: the placeholder clues showed once the hunt moved on).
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

/** The clues of lines 1 to 5, in reading order; the third is the Prototype's. */
const WORDS = [
  {
    clue: 'On a sweltering summer evening, someone sets out hesitantly towards a bridge.',
    missHint: 'Not this one. Look for the evening walk that begins the story.',
  },
  {
    clue: 'Someone manages to slip past the person they owe, on the stairs.',
    missHint: 'Not this one. Look for a meeting on the staircase that did not happen.',
  },
  CURRENT,
  {
    clue: 'She feeds and keeps him, and her door is never shut.',
    missHint: 'Not this one. Look for the kitchen he has to walk past.',
  },
  {
    clue: 'Every time he goes by, fear and shame show on his face.',
    missHint: 'Not this one. Look for how passing her makes him feel.',
  },
] as const;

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
    const words = WORDS[n];
    return { id, bookId: HUNT_BOOK, start: span.start, end: span.end, ...words, found: n < 2 };
  });
  return { lines, currentId: HUNT_LINE_IDS[2] };
}
