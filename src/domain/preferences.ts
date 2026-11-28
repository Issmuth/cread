/**
 * The reader's preferences the engines read (backend follow-up 5): the daily goal, the reading comfort and
 * the reading aids. Their stores live in `src/state/`, which re-exports these types; keeping the types here
 * leaves the engines free of app state, so the backend's Shared_Core bridge can import them.
 */

export type DailyGoal = 5 | 10 | 20 | 40;

export type ReadingComfort = 'classic' | 'open' | 'guided';

export type AidTypeface = 'literata' | 'atkinson' | 'lexend';
export type AidSpacing = 'tight' | 'normal' | 'wide';
/** Aged, Night and Sharp (`data-v` parchment, night, contrast). */
export type AidPaper = 'parchment' | 'night' | 'contrast';

export interface AidsState {
  typeface: AidTypeface;
  size: number;
  spacing: AidSpacing;
  paper: AidPaper;
  lineFocus: boolean;
  readAloud: boolean;
}
