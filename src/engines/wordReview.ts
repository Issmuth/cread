/**
 * Word review (Requirement 46.4 to 46.6, app.js:316-337): one pass through the words due today or
 * earlier. The deck is fixed when the pass starts; each answer moves to the next card, and after the
 * last card the pass reports how many words were "Still learning".
 *
 * Pure TypeScript: no React, React Native or DOM imports.
 */
import type { ISODate } from '../domain/time';
import type { SavedWord } from '../domain/words';
import { isDue } from './wordScheduler';

export interface Review {
  readonly deck: readonly string[];
  /** The card shown, 0-based; equal to the deck's length once every card is answered. */
  readonly at: number;
  /** Cards answered "Still learning" in this pass. */
  readonly learning: number;
  /** The card shows its definition. */
  readonly turned: boolean;
}

/** The words due today or earlier, in the order they were saved (46.4). */
export function dueDeck(words: readonly SavedWord[], today: ISODate): string[] {
  return words.filter((w) => isDue(w.due, today)).map((w) => w.word);
}

export function startReview(deck: readonly string[]): Review {
  return { deck, at: 0, learning: 0, turned: false };
}

export const reviewDone = (r: Review): boolean => r.at >= r.deck.length;

/** The word on the card, or null once the pass is done. */
export const currentWord = (r: Review): string | null => (reviewDone(r) ? null : r.deck[r.at]);

/** A tap on the card turns it over or back (46.5). */
export function turnCard(r: Review): Review {
  return reviewDone(r) ? r : { ...r, turned: !r.turned };
}

/** "Still learning" or "I know it": the next card, face up. */
export function answerCard(r: Review, rating: 'learning' | 'known'): Review {
  if (reviewDone(r)) return r;
  return { ...r, at: r.at + 1, learning: r.learning + (rating === 'learning' ? 1 : 0), turned: false };
}

/** "Card {i} of {n}" and the bar at i / n, the last card's numbers once the pass is done. */
export function reviewProgress(r: Review): { i: number; n: number; pct: number } {
  const n = r.deck.length;
  const i = Math.min(r.at + 1, n);
  return { i, n, pct: n === 0 ? 0 : (i / n) * 100 };
}
