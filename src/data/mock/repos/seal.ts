/**
 * SealRepo on the Mock_Backend (Requirement 62).
 *
 * Each seal's progress is computed from the User's data where the graph holds it (62.5): the
 * current streak, books finished, clubs founded, swaps done and books sent on. The graph keeps no
 * history for the other seals (finished books per drawer, races, notes opened by others, words
 * kept, checkpoints in a row, questions set), so their stored Seed_Data progress stands, and the
 * note and feed repositories add to "kudos given" as the User gives kudos. A seal is pressed once
 * its progress reaches its target and stays pressed.
 */
import type { Seal, SealId } from '@/domain';
import { currentStreak } from '@/engines/streak';
import type { SealRepo } from '../../repositories';
import type { MockContext } from '../context';
import type { MockGraph } from '../graph';
import { SEAL } from '../seed/seals';
/** Done swaps in which the User gave a book that reached the User in an earlier swap ("books sent on"). */
function booksSentOn(g: MockGraph): number {
  const done = g.exchange.swaps.filter((s) => s.state === 'done').sort((a, b) => (a.doneAt ?? 0) - (b.doneAt ?? 0));
  const received = new Set<string>();
  let sent = 0;
  for (const swap of done) {
    const given = swap.a === g.userId ? swap.bookA : swap.b === g.userId ? swap.bookB : undefined;
    const got = swap.a === g.userId ? swap.bookB : swap.b === g.userId ? swap.bookA : undefined;
    if (given === undefined || got === undefined) continue;
    if (received.has(given)) sent += 1;
    received.add(got);
  }
  return sent;
}
/** The progress the graph can compute, by seal id; seals missing here keep their stored progress. */
function derivedProgress(g: MockGraph, today: string): Partial<Record<SealId, number>> {
  const streak = currentStreak(g.streak.lit, g.streak.frozen, today);
  const finished = g.library.finished.length;
  const swapsDone = g.exchange.swaps.filter(
    (s) => s.state === 'done' && (s.a === g.userId || s.b === g.userId)
  ).length;
  return {
    [SEAL.days7]: streak,
    [SEAL.days30]: streak,
    [SEAL.days100]: streak,
    [SEAL.year]: streak,
    [SEAL.books5]: finished,
    [SEAL.books10]: finished,
    [SEAL.books25]: finished,
    [SEAL.clubFounder]: g.clubs.all.filter((c) => c.founder === g.userId).length,
    [SEAL.firstExchange]: swapsDone,
    [SEAL.wellTravelled]: booksSentOn(g),
  };
}
/** Adds to the "kudos given" count of the Kind reader seal (`delta` is 1 or -1). Call inside `mutate`. */
export function countKudosGiven(g: MockGraph, delta: number): void {
  const seal = g.seals.find((s) => s.id === SEAL.kindReader);
  if (seal) seal.progress = Math.max(0, seal.progress + delta);
}
export function computeSeals(g: MockGraph, today: string): Seal[] {
  const derived = derivedProgress(g, today);
  return g.seals.map((seal) => {
    const value = derived[seal.id];
    const progress = value === undefined ? seal.progress : Math.min(value, seal.target);
    return { ...seal, progress, pressed: seal.pressed || progress >= seal.target };
  });
}
export function createSealRepo(ctx: MockContext): SealRepo {
  return {
    async list(): Promise<Seal[]> {
      return computeSeals(ctx.store.get(), ctx.clock.today());
    },
  };
}
