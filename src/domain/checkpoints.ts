/** Checkpoints: placed, generated, set by friends and answered (Requirements 41, 43, 44). */
import type { BookId } from './bundledBook';
import type { ReaderId } from './exchange';
import type { CheckpointId, RaceId } from './ids';

/** Answer A, B or C. */
export type AnswerIndex = 0 | 1 | 2;

export interface Checkpoint {
  id: CheckpointId;
  bookId: BookId;
  /** The Canonical_Page the Checkpoint stands at. */
  page: number;
  /** The friend who wrote it; unset for an automatic Checkpoint (41.6). */
  setBy?: ReaderId;
  question: string;
  answers: [string, string, string];
  rightIndex: AnswerIndex;
  explanation: string;
  /** The Canonical_Page that holds the answer ("Page {q} has it", 43.4). */
  answerPage: number;
}

/** A Checkpoint of a book and whether the User has passed it ("Checkpoint in {k} pages", 37.6, 40.2). */
export interface BookCheckpoint {
  checkpoint: Checkpoint;
  passed: boolean;
}
/** The outcome of one answer (43.2, 43.4). A miss costs no XP. */
export type CheckpointOutcome = { right: true; xp: number } | { right: false; answerPage: number };

/** A passage of up to 5 Canonical_Pages offered on the Write_Screen, `from` to `to` inclusive (44.2). */
export interface Passage {
  from: number;
  to: number;
}

/** The Write_Screen's question (44.1). */
export interface CheckpointDraft {
  raceId: RaceId;
  bookId: BookId;
  passage: Passage;
  question: string;
  rightAnswer: string;
  wrongAnswers: [string, string];
}

/** The question a Write_Screen opens with for a race (44.1): a draft without its passage. */
export type DraftQuestion = Omit<CheckpointDraft, 'passage'>;
/** `verifyQuestion`: found on `page`, or not found on these pages (44.4). */
export type VerifyResult = { found: true; page: number } | { found: false };
