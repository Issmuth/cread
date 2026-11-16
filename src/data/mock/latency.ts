/**
 * Mock_Backend latency and failures (76.1, 76.2).
 *
 * Every wrapped call waits a random time in `[minMs, maxMs]` (150 to 400 ms by default, 0 in the
 * Test_Suite) and then, for a configured share of calls (0 by default), rejects with an
 * `unavailable` RepoError without running the call, so a failed call never changes data.
 * Randomness, waiting and the error come in as dependencies so tests are deterministic.
 */
import type { RepoError } from '@/domain/errors';
import type { Rng } from '@/engines/rng';

export interface LatencyConfig {
  /** Shortest delay in milliseconds. */
  readonly minMs: number;
  /** Longest delay in milliseconds. */
  readonly maxMs: number;
  /** The share of calls, from 0 to 1, that reject with `unavailable`. */
  readonly failureShare: number;
}

export const DEFAULT_LATENCY: LatencyConfig = { minMs: 150, maxMs: 400, failureShare: 0 };
export const TEST_LATENCY: LatencyConfig = { minMs: 0, maxMs: 0, failureShare: 0 };

/** 0 ms in the Test_Suite (Jest sets `NODE_ENV` to `test`), 150 to 400 ms otherwise. */
export function defaultLatencyConfig(isTest: boolean = process.env.NODE_ENV === 'test'): LatencyConfig {
  return isTest ? TEST_LATENCY : DEFAULT_LATENCY;
}

/** Builds the rejection for an injected failure. Task 4.7 may pass the repository error class. */
export type UnavailableErrorFactory = () => RepoError;

export const unavailableError: UnavailableErrorFactory = () =>
  Object.assign(new Error('The Mock_Backend is unavailable'), { name: 'RepoError', code: 'unavailable' as const });

export interface LatencyDeps {
  /** Numbers in [0, 1). */
  readonly rng: Rng;
  /** Waits `ms` milliseconds. Defaults to `setTimeout`. */
  readonly sleep?: (ms: number) => Promise<void>;
  readonly makeError?: UnavailableErrorFactory;
}

/** Every method of `Api` returning a Promise of what it returned. */
export type Delayed<Api> = {
  [K in keyof Api]: Api[K] extends (...args: infer A) => infer R ? (...args: A) => Promise<Awaited<R>> : Api[K];
};

export interface Latency {
  readonly config: LatencyConfig;
  /** Runs `call` after the delay, or rejects with `unavailable` instead for the failure share. */
  run<T>(call: () => T | Promise<T>): Promise<T>;
  /** Wraps every method of `api` (own and inherited, bound to `api`) with `run`. */
  wrap<Api extends object>(api: Api): Delayed<Api>;
}

export function assertLatencyConfig(config: LatencyConfig): void {
  const { minMs, maxMs, failureShare } = config;
  if (!Number.isFinite(minMs) || !Number.isFinite(maxMs) || minMs < 0 || maxMs < minMs) {
    throw new RangeError(`Latency range must satisfy 0 <= minMs <= maxMs, got ${minMs} to ${maxMs}`);
  }
  if (!(failureShare >= 0 && failureShare <= 1)) {
    throw new RangeError(`Latency failureShare must be between 0 and 1, got ${failureShare}`);
  }
}

/** A delay in `[minMs, maxMs)`, or `minMs` when the range is empty. */
export function drawDelay(config: LatencyConfig, rng: Rng): number {
  return config.minMs + rng() * (config.maxMs - config.minMs);
}

/** Whether a call fails: a draw below the share, so share 0 never fails and share 1 always does. */
export function drawFailure(config: LatencyConfig, rng: Rng): boolean {
  return rng() < config.failureShare;
}

const timerSleep = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

/** The names of every method on `api` and its prototypes, below `Object.prototype`. */
function methodNames(api: object): string[] {
  const names = new Set<string>();
  for (let o: object | null = api; o !== null && o !== Object.prototype; o = Object.getPrototypeOf(o)) {
    for (const name of Object.getOwnPropertyNames(o)) {
      if (name !== 'constructor' && typeof Reflect.get(api, name) === 'function') names.add(name);
    }
  }
  return [...names];
}

export function createLatency(config: LatencyConfig, deps: LatencyDeps): Latency {
  assertLatencyConfig(config);
  const { rng, sleep = timerSleep, makeError = unavailableError } = deps;

  const run = async <T>(call: () => T | Promise<T>): Promise<T> => {
    const delay = drawDelay(config, rng);
    const fails = drawFailure(config, rng);
    if (delay > 0) await sleep(delay);
    if (fails) throw makeError();
    return call();
  };

  const wrap = <Api extends object>(api: Api): Delayed<Api> => {
    const out: Record<string, unknown> = {};
    for (const key of Object.keys(api)) out[key] = Reflect.get(api, key);
    for (const name of methodNames(api)) {
      const method = Reflect.get(api, name) as (...args: unknown[]) => unknown;
      out[name] = (...args: unknown[]) => run(() => method.apply(api, args));
    }
    return out as Delayed<Api>;
  };

  return { config, run, wrap };
}
