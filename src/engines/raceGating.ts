/**
 * Race gating (Requirements 41.8 and 41.9, design "Engines"): Checkpoints gate pages.
 *
 * While a Checkpoint the reader has reached is unpassed, the pages after it are left out of
 * the Race_Position (and the league XP the Mock_Backend gives for pages). The Checkpoint's
 * own page still counts: in the Prototype, passing the gate makes "Your 8 pages past it
 * count" and closes the gap by exactly 8. Passing a Checkpoint counts the pages read past it
 * and earns 30 XP.
 *
 * Pure TypeScript: no React, React Native or DOM imports. Refusals are typed results.
 */

/** XP for passing a Checkpoint ("+30 XP", 41.9, 43.2). */
export const CHECKPOINT_XP = 30;

/** A reader's standing on a Track, as `RaceReader` in `src/domain/races.ts` stores it. */
export interface RaceGate {
  furthestPage: number;
  /** Pages that count in the race (Race_Position). */
  racePosition: number;
  checkpointsPassed: number;
  /** Checkpoints at or before the Furthest_Page. */
  checkpointsMet: number;
  /** The page of the first unpassed Checkpoint the reader has reached, while one holds them. */
  heldAt?: number;
}

function sortedPages(pages: Iterable<number>): number[] {
  return [...new Set(pages)].filter((p) => Number.isInteger(p) && p >= 1).sort((a, b) => a - b);
}

/**
 * The reader's standing from their Furthest_Page, the race's Checkpoint pages (automatic and
 * friend-set) and the Checkpoint pages they have passed.
 */
export function raceGate(
  furthestPage: number,
  checkpointPages: Iterable<number>,
  passedPages: Iterable<number>
): RaceGate {
  const furthest = Math.max(0, Math.floor(furthestPage));
  const met = sortedPages(checkpointPages).filter((p) => p <= furthest);
  const passed = new Set(passedPages);
  const heldAt = met.find((p) => !passed.has(p));
  return {
    furthestPage: furthest,
    racePosition: heldAt ?? furthest,
    checkpointsPassed: met.filter((p) => passed.has(p)).length,
    checkpointsMet: met.length,
    ...(heldAt === undefined ? {} : { heldAt }),
  };
}

/**
 * Race_Position (41.8): the Furthest_Page, cut back to the first unpassed Checkpoint at or
 * before it. Passing a Checkpoint never lowers it.
 */
export function racePosition(
  furthestPage: number,
  checkpointPages: Iterable<number>,
  passedPages: Iterable<number>
): number {
  return raceGate(furthestPage, checkpointPages, passedPages).racePosition;
}

export type PassRefusal = 'not_a_checkpoint' | 'not_reached' | 'already_passed';

export type PassResult =
  | {
      ok: true;
      /** The passed Checkpoint pages after this one, sorted. */
      passed: number[];
      gate: RaceGate;
      /** Pages that count now and did not before (41.9). */
      pagesGained: number;
      xp: number;
    }
  | { ok: false; reason: PassRefusal };

/** Passes the Checkpoint at `page` (41.9): its pages past count again and it earns 30 XP. */
export function passCheckpoint(
  furthestPage: number,
  checkpointPages: Iterable<number>,
  passedPages: Iterable<number>,
  page: number
): PassResult {
  const all = sortedPages(checkpointPages);
  const before = [...new Set(passedPages)];
  if (!all.includes(page)) return { ok: false, reason: 'not_a_checkpoint' };
  if (page > Math.floor(furthestPage)) return { ok: false, reason: 'not_reached' };
  if (before.includes(page)) return { ok: false, reason: 'already_passed' };
  const was = racePosition(furthestPage, all, before);
  const passed = sortedPages([...before, page]);
  const gate = raceGate(furthestPage, all, passed);
  return { ok: true, passed, gate, pagesGained: gate.racePosition - was, xp: CHECKPOINT_XP };
}
