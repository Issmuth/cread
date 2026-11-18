import type {
  AnswerIndex,
  BookCheckpoint,
  BookId,
  Checkpoint,
  CheckpointDraft,
  CheckpointId,
  CheckpointOutcome,
  DraftQuestion,
  Passage,
  RaceId,
  VerifyResult,
} from '@/domain';

/** Checkpoints: placed, set by friends, answered and written (Requirements 41, 43, 44). */
export interface CheckpointRepo {
  /** Rejects `not_found` for an unknown Checkpoint. */
  get(id: CheckpointId): Promise<Checkpoint>;
  /** The book's Checkpoints in page order, a friend's question replacing the automatic one at its page (41.6). */
  forBook(bookId: BookId): Promise<BookCheckpoint[]>;
  /**
   * Answers a Checkpoint (43.2, 43.4). A right answer passes it: the pages past it count toward the race
   * position, 30 XP is added (41.9) and the "Pass one checkpoint" quest advances (43.6). A miss costs nothing.
   */
  answer(id: CheckpointId, answer: AnswerIndex): Promise<CheckpointOutcome>;
  /** Passages of up to 5 pages the User has read and every race reader behind has not reached (44.2). */
  passages(raceId: RaceId): Promise<Passage[]>;
  /** The question the Write_Screen opens with for the race, or null when there is none to resume (44.1). */
  draft(raceId: RaceId): Promise<DraftQuestion | null>;
  /** Checks a draft question against its passage (44.4, 44.5). */
  verify(draft: CheckpointDraft): Promise<VerifyResult>;
  /** "Set the checkpoint at page {b}" (44.8). Rejects `invalid_input` when the draft does not verify. */
  set(draft: CheckpointDraft): Promise<Checkpoint>;
}
