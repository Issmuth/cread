/**
 * The Checkpoint_Screen's rules (Requirement 43): the race stakes above the stage, the answers'
 * marks, and the Spooky_Theme's lightning and stage jolt on a miss.
 *
 * - Stakes (index.html:733-740, app.js:219-220): the reader directly ahead of the User and the gap
 *   between their Race_Positions; after a right answer, the pages that count again and the new gap.
 *   The stakes Track is the Prototype's picture of the gate, not a page scale: the gate at 50 %, the
 *   User's pin and fill at 40 %, moved to 68 % once through, the reader ahead at 90 %.
 * - Answers (app.js:213-226): a miss marks that answer wrong and disables it; the right answer marks
 *   it right and dims and disables the others.
 * - `.spooky .phone.struck` (spooky.css:175-179): `lightning .7s linear` and `jolt .45s linear`.
 *
 * Pure TypeScript: no React, React Native or DOM imports.
 */
import type { AnswerIndex, CheckpointOutcome } from '../domain/checkpoints';
import type { RaceReader } from '../domain/races';
import type { ReaderSummary } from '../domain/readers';

/** `style="left:…%"` / `width:…%` on #checkpoint (index.html:736-739) and app.js:219. */
export const STAKES_TRACK = { gate: 50, me: 40, meThrough: 68, ahead: 90 } as const;

export const ANSWER_INDEXES: readonly AnswerIndex[] = [0, 1, 2];

/** The User among a race's readers: the one pictured by the User's own face. */
export const isUserReader = (r: RaceReader): boolean => r.reader.avatar.kind === 'self';

export interface Stakes {
  /** The User's Race_Position. */
  readonly position: number;
  /** The reader directly ahead, or null when the User leads. */
  readonly ahead: ReaderSummary | null;
  /** Pages between the reader ahead and the User (0 when the User leads). */
  readonly gap: number;
}

/** The stakes of a race the User is in, or null when the User is not among its readers. */
export function stakesOf(readers: readonly RaceReader[]): Stakes | null {
  const me = readers.find(isUserReader);
  if (me === undefined) return null;
  const ahead = readers
    .filter((r) => !isUserReader(r) && r.racePosition > me.racePosition)
    .sort((a, b) => a.racePosition - b.racePosition)[0];
  return {
    position: me.racePosition,
    ahead: ahead?.reader ?? null,
    gap: ahead === undefined ? 0 : ahead.racePosition - me.racePosition,
  };
}

/** "Your {n} pages past it count": how far the right answer moved the User's Race_Position. */
export function pagesCounted(before: Stakes, after: Stakes): number {
  return Math.max(0, after.position - before.position);
}

/** What the screen has been told about its answers so far. */
export type AnswerPhase =
  | { readonly kind: 'asking'; readonly missed: readonly AnswerIndex[]; readonly answerPage: number | null }
  | { readonly kind: 'right'; readonly chosen: AnswerIndex; readonly xp: number };

export const ASKING: AnswerPhase = { kind: 'asking', missed: [], answerPage: null };

/** The phase after the Repository_Layer's outcome for answer `chosen`. */
export function afterAnswer(phase: AnswerPhase, chosen: AnswerIndex, outcome: CheckpointOutcome): AnswerPhase {
  if (phase.kind === 'right') return phase;
  if (outcome.right) return { kind: 'right', chosen, xp: outcome.xp };
  const missed = phase.missed.includes(chosen) ? phase.missed : [...phase.missed, chosen];
  return { kind: 'asking', missed, answerPage: outcome.answerPage };
}

/** `.ans`, `.ans.right`, `.ans.wrong`, `.ans.dim`. */
export type AnswerMark = 'plain' | 'right' | 'wrong' | 'dim';

export function answerMark(phase: AnswerPhase, index: AnswerIndex): AnswerMark {
  if (phase.kind === 'right') return phase.chosen === index ? 'right' : 'dim';
  return phase.missed.includes(index) ? 'wrong' : 'plain';
}

/** `.ans:disabled`: every answer once one is right, a missed answer until the screen is reset. */
export function answerDisabled(phase: AnswerPhase, index: AnswerIndex): boolean {
  return phase.kind === 'right' || phase.missed.includes(index);
}

/** One CSS keyframe: the share of the animation's duration and the value there. */
export type Keyframe = readonly [at: number, value: number];

/** `@keyframes lightning{0%{opacity:.75}8%{opacity:0}14%{opacity:.5}20%{opacity:.05}30%{opacity:.3}100%{opacity:0}}`. */
export const LIGHTNING: readonly Keyframe[] = [
  [0, 0.75],
  [0.08, 0],
  [0.14, 0.5],
  [0.2, 0.05],
  [0.3, 0.3],
  [1, 0],
];
/** `animation: lightning .7s linear forwards`. */
export const LIGHTNING_MS = 700;

/** `@keyframes jolt{0%,100%{transform:translateX(0)}20%{…(-4px)}40%{…(4px)}60%{…(-3px)}80%{…(2px)}}`. */
export const JOLT: readonly Keyframe[] = [
  [0, 0],
  [0.2, -4],
  [0.4, 4],
  [0.6, -3],
  [0.8, 2],
  [1, 0],
];
/** `animation: jolt .45s linear`. */
export const JOLT_MS = 450;

/** A linear keyframe animation as timed steps toward each value after the first. */
export function keyframeSteps(frames: readonly Keyframe[], durationMs: number): { value: number; ms: number }[] {
  return frames.slice(1).map(([at, value], i) => ({ value, ms: (at - frames[i][0]) * durationMs }));
}

/** The value of a linear keyframe animation at share `p` of its duration (0 to 1). */
export function keyframeAt(frames: readonly Keyframe[], p: number): number {
  const t = Math.min(1, Math.max(0, p));
  for (let i = 1; i < frames.length; i++) {
    const [a, va] = frames[i - 1];
    const [b, vb] = frames[i];
    if (t <= b) return b === a ? vb : va + ((t - a) / (b - a)) * (vb - va);
  }
  return frames[frames.length - 1][1];
}

/** `.spooky .stage::before`: one 700 pt fog tile, sliding by exactly one tile every 40 s. */
export const STAGE_FOG_TILE = 700;
export const STAGE_FOG_MS = 40_000;
export const STAGE_FOG_OPACITY = 0.5;
