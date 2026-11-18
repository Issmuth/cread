/**
 * What every mock repository is built from: the graph store, the Mock_Clock (the only source of
 * time, 76.3), randomness and the daily goal, which lives in the Local_Store (23.4).
 *
 * Repositories read with `ctx.store.get()` and change data only through `mutate`, which applies
 * the change to a copy of the graph and saves it (76.5). A change that throws leaves the graph as it
 * was, so a refused call never changes data.
 */
import type { Instant } from '@/domain/time';
import type { Rng } from '@/engines/rng';

import { RepoError, type RepoErrorCode } from '../repositories/errors';
import type { MockClock } from './clock';
import type { MockGraph } from './graph';
import type { GraphStore } from './persistence';

export interface MockContext {
  readonly store: GraphStore<MockGraph>;
  readonly clock: MockClock;
  /** The device clock, which a pending chat answer also waits on (60.5 under a pinned clock). */
  readonly deviceNow: () => Instant;
  /** Numbers in [0, 1). */
  readonly rng: Rng;
  /** The daily goal in pages (23.4). */
  readonly dailyGoal: () => number;
  /** A fresh Seed_Data graph for the clock's current moment (77.1). */
  readonly seed: () => MockGraph;
}

/** Rejects the call with a typed repository error. */
export function fail(code: RepoErrorCode, message?: string): never {
  throw new RepoError(code, message);
}

/** The value, or a `not_found` rejection naming what was missing. */
export function found<T>(value: T | undefined | null, what: string): T {
  if (value === undefined || value === null) fail('not_found', `${what} was not found`);
  return value;
}

const copy = (graph: MockGraph): MockGraph => JSON.parse(JSON.stringify(graph)) as MockGraph;

/**
 * Applies `recipe` to a copy of the graph, saves the copy and returns what the recipe returned.
 * The recipe may change the copy in place; if it throws, nothing is changed or saved.
 */
export async function mutate<R>(ctx: MockContext, recipe: (draft: MockGraph) => R): Promise<R> {
  const box: { value?: R } = {};
  await ctx.store.update((graph) => {
    const draft = copy(graph);
    box.value = recipe(draft);
    return draft;
  });
  // `update` runs the change synchronously, so the recipe has run once it resolves.
  return box.value as R;
}

/** A new record id: the prefix, the clock's time and a random part, e.g. `race-lx3k2a-0f3c`. */
export function newId(ctx: MockContext, prefix: string): string {
  const random = Math.floor(ctx.rng() * 36 ** 4)
    .toString(36)
    .padStart(4, '0');
  return `${prefix}-${ctx.clock.now().toString(36)}-${random}`;
}

/** Replaces the whole graph, e.g. with a fresh seed. */
export async function replaceGraph(ctx: MockContext, next: MockGraph): Promise<void> {
  await ctx.store.update(() => next);
}
