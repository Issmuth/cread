/**
 * CheckpointRepo on the Mock_Backend (Requirements 41, 43, 44), with the Checkpoint gating of
 * Requirement 41 (76.6).
 *
 * - A right answer passes the Checkpoint once: 30 XP (41.9) to the XP_Balance and the weekly league
 *   XP, the "Pass one checkpoint" quest (43.6), and the pages past it count in the User's races. A
 *   Checkpoint answered before the User reaches it stays passed, so it never holds them.
 * - A wrong answer costs nothing and names the page holding the answer (43.4).
 * - The Write_Screen's passages and their verification are the Prototype's where Seed_Data has
 *   them (44.5); otherwise passages are the latest 5-page runs the User has read past every reader
 *   behind (44.2), and verification is the Checkpoint_Engine's (44.4).
 */
import { isBundledBookId, loadBundledBook } from '@/books';
import {
  PARAGRAPH_SEPARATOR,
  type AnswerIndex,
  type BookCheckpoint,
  type BookId,
  type Checkpoint,
  type CheckpointDraft,
  type CheckpointId,
  type CheckpointOutcome,
  type DraftQuestion,
  type Passage,
  type RaceId,
  type VerifyResult,
} from '@/domain';
import { verifyQuestion } from '@/engines/checkpoints';
import { CHECKPOINT_XP, passCheckpoint } from '@/engines/raceGating';

import type { CheckpointRepo } from '../../repositories';
import { answeredPages, bookCheckpoints, checkpointsOf, findCheckpoint, passedIds, restandUser } from '../checkpointsOf';
import { fail, found, mutate, newId, type MockContext } from '../context';
import { addXp, catalogueBook } from '../derive';
import type { MockGraph } from '../graph';

/** The longest passage the Write_Screen offers, in Canonical_Pages (44.2). */
export const PASSAGE_PAGES = 5;
/** How many passages the Write_Screen offers, as the Prototype's three (design/app.js line 555). */
export const PASSAGE_COUNT = 3;

const ANSWERS: readonly AnswerIndex[] = [0, 1, 2];

const raceIn = (g: MockGraph, id: RaceId) =>
  found(
    g.races.find((r) => r.id === id),
    `Race "${id}"`
  );

function computedPassages(g: MockGraph, raceId: RaceId): Passage[] {
  const race = raceIn(g, raceId);
  const me = race.readers.find((r) => r.reader.id === g.userId);
  if (!me) return [];
  const behind = race.readers.filter((r) => r.reader.id !== g.userId && r.furthestPage < me.furthestPage);
  if (behind.length === 0) return [];
  const lowest = Math.max(...behind.map((r) => r.furthestPage)) + 1;
  const out: Passage[] = [];
  for (let to = me.furthestPage; to >= lowest && out.length < PASSAGE_COUNT; to -= PASSAGE_PAGES) {
    out.push({ from: Math.max(lowest, to - PASSAGE_PAGES + 1), to });
  }
  return out;
}

function checkDraft(g: MockGraph, draft: CheckpointDraft): void {
  const race = raceIn(g, draft.raceId);
  if (race.bookId !== draft.bookId) fail('invalid_input', 'The book is not the race book');
  const { pages } = catalogueBook(g, draft.bookId);
  const { from, to } = draft.passage;
  if (!Number.isInteger(from) || !Number.isInteger(to) || from < 1 || to > pages || from > to || to - from >= PASSAGE_PAGES) {
    fail('invalid_input', 'The passage is not valid');
  }
}

function verifyIn(g: MockGraph, draft: CheckpointDraft): VerifyResult {
  checkDraft(g, draft);
  const seeded = g.checkpoints.passages[draft.raceId]?.find(
    (p) => p.from === draft.passage.from && p.to === draft.passage.to
  );
  if (seeded) return seeded.foundOn === null ? { found: false } : { found: true, page: seeded.foundOn };
  if (!isBundledBookId(draft.bookId)) return { found: false };
  const book = loadBundledBook(draft.bookId);
  const text = book.paragraphs.join(PARAGRAPH_SEPARATOR);
  return verifyQuestion(draft, draft.passage, { text, canonicalOffsets: book.canonicalOffsets });
}

export function createCheckpointRepo(ctx: MockContext): CheckpointRepo {
  return {
    async get(id: CheckpointId): Promise<Checkpoint> {
      return found(findCheckpoint(ctx.store.get(), id), `Checkpoint "${id}"`);
    },

    async forBook(bookId: BookId): Promise<BookCheckpoint[]> {
      const g = ctx.store.get();
      catalogueBook(g, bookId);
      return bookCheckpoints(g, bookId);
    },

    async answer(id: CheckpointId, answer: AnswerIndex): Promise<CheckpointOutcome> {
      if (!ANSWERS.includes(answer)) fail('invalid_input', 'The answer is not A, B or C');
      const checkpoint = found(findCheckpoint(ctx.store.get(), id), `Checkpoint "${id}"`);
      if (answer !== checkpoint.rightIndex) return { right: false, answerPage: checkpoint.answerPage };
      const now = ctx.clock.now();
      return mutate(ctx, (g): CheckpointOutcome => {
        if (passedIds(g).has(id)) return { right: true, xp: 0 };
        const { bookId, page } = checkpoint;
        const furthest = g.reading.find((r) => r.bookId === bookId)?.furthestPage ?? 0;
        const before = answeredPages(g, bookId);
        const pages = checkpointsOf(g, bookId).map((c) => c.page);
        const pass = passCheckpoint(furthest, pages, before, page);
        const xp = pass.ok ? pass.xp : CHECKPOINT_XP;
        g.checkpoints.answered.push({ id, answer, right: true, at: now });
        addXp(g, xp, now);
        restandUser(g, bookId, furthest, before, [...before, page]);
        return { right: true, xp };
      });
    },

    async passages(raceId: RaceId): Promise<Passage[]> {
      const g = ctx.store.get();
      raceIn(g, raceId);
      const seeded = g.checkpoints.passages[raceId];
      return seeded ? seeded.map(({ from, to }) => ({ from, to })) : computedPassages(g, raceId);
    },

    async draft(raceId: RaceId): Promise<DraftQuestion | null> {
      const g = ctx.store.get();
      raceIn(g, raceId);
      const draft = g.checkpoints.drafts[raceId];
      return draft ? { ...draft, wrongAnswers: [draft.wrongAnswers[0], draft.wrongAnswers[1]] } : null;
    },

    async verify(draft: CheckpointDraft): Promise<VerifyResult> {
      return verifyIn(ctx.store.get(), draft);
    },

    async set(draft: CheckpointDraft): Promise<Checkpoint> {
      const result = verifyIn(ctx.store.get(), draft);
      if (!result.found) fail('invalid_input', 'The question does not verify against its passage');
      const id = newId(ctx, 'cp');
      const rightIndex = ANSWERS[Math.min(2, Math.floor(ctx.rng() * 3))];
      const answers = [...draft.wrongAnswers];
      answers.splice(rightIndex, 0, draft.rightAnswer);
      return mutate(ctx, (g) => {
        const checkpoint: Checkpoint = {
          id,
          bookId: draft.bookId,
          page: draft.passage.to,
          setBy: g.userId,
          question: draft.question,
          answers: [answers[0], answers[1], answers[2]],
          rightIndex,
          // The Write_Screen asks for no explanation (44.1).
          explanation: '',
          answerPage: result.page,
        };
        g.checkpoints.all.push(checkpoint);
        const race = raceIn(g, draft.raceId);
        if (!race.markers.some((m) => m.page === checkpoint.page)) {
          race.markers = [...race.markers, { page: checkpoint.page, setBy: g.userId }].sort((a, b) => a.page - b.page);
        }
        return checkpoint;
      });
    },
  };
}
