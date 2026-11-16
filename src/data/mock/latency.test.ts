import type { RepoError } from '@/domain/errors';
import { rng } from '@/engines/rng';

import {
  createLatency,
  DEFAULT_LATENCY,
  defaultLatencyConfig,
  drawDelay,
  TEST_LATENCY,
  type LatencyConfig,
} from './latency';

/** A sleep that records the delays it was asked for and resolves at once. */
function recordingSleep() {
  const delays: number[] = [];
  return { delays, sleep: async (ms: number) => void delays.push(ms) };
}

const isRepoError = (e: unknown): e is RepoError => e instanceof Error && 'code' in e;

describe('Mock_Backend latency', () => {
  test('defaults to 150 to 400 ms with no failures, and 0 ms in the Test_Suite', () => {
    expect(DEFAULT_LATENCY).toEqual({ minMs: 150, maxMs: 400, failureShare: 0 });
    expect(defaultLatencyConfig(false)).toBe(DEFAULT_LATENCY);
    expect(defaultLatencyConfig()).toBe(TEST_LATENCY);
    expect(TEST_LATENCY).toEqual({ minMs: 0, maxMs: 0, failureShare: 0 });
  });

  test('each call waits a random time inside the configured range', async () => {
    const { delays, sleep } = recordingSleep();
    const latency = createLatency(DEFAULT_LATENCY, { rng: rng(42), sleep });
    for (let i = 0; i < 50; i++) await latency.run(() => i);
    expect(delays).toHaveLength(50);
    expect(Math.min(...delays)).toBeGreaterThanOrEqual(150);
    expect(Math.max(...delays)).toBeLessThan(400);
    expect(new Set(delays).size).toBeGreaterThan(1);
    expect(drawDelay(DEFAULT_LATENCY, () => 0)).toBe(150);
  });

  test('with 0 ms latency a call never sleeps and resolves with its value', async () => {
    const { delays, sleep } = recordingSleep();
    const latency = createLatency(TEST_LATENCY, { rng: rng(1), sleep });
    await expect(latency.run(async () => 'shelf')).resolves.toBe('shelf');
    expect(delays).toEqual([]);
  });

  test('the real timer waits before answering', async () => {
    const latency = createLatency({ minMs: 20, maxMs: 20, failureShare: 0 }, { rng: rng(1) });
    const started = performance.now();
    await latency.run(() => null);
    expect(performance.now() - started).toBeGreaterThanOrEqual(15);
  });

  test('a failure share of 1 rejects every call with unavailable, without running it', async () => {
    const call = jest.fn(() => 'never');
    const latency = createLatency({ ...TEST_LATENCY, failureShare: 1 }, { rng: rng(3) });
    const error = await latency.run(call).catch((e: unknown) => e);
    expect(isRepoError(error) && error.code).toBe('unavailable');
    expect(call).not.toHaveBeenCalled();
  });

  test('the configured share of calls fails', async () => {
    const config: LatencyConfig = { ...TEST_LATENCY, failureShare: 0.25 };
    const latency = createLatency(config, { rng: rng(7) });
    const outcomes = await Promise.all(
      Array.from({ length: 2000 }, () => latency.run(() => true).catch(() => false))
    );
    const failed = outcomes.filter((ok) => !ok).length / outcomes.length;
    expect(failed).toBeGreaterThan(0.22);
    expect(failed).toBeLessThan(0.28);
  });

  test('a failure share of 0 never fails', async () => {
    const latency = createLatency(TEST_LATENCY, { rng: rng(9) });
    const outcomes = await Promise.all(Array.from({ length: 500 }, () => latency.run(() => true)));
    expect(outcomes.every(Boolean)).toBe(true);
  });

  test('an injected error factory builds the rejection', async () => {
    class TestRepoError extends Error implements RepoError {
      readonly code = 'unavailable' as const;
    }
    const latency = createLatency(
      { ...TEST_LATENCY, failureShare: 1 },
      { rng: rng(3), makeError: () => new TestRepoError('down') }
    );
    await expect(latency.run(() => 1)).rejects.toBeInstanceOf(TestRepoError);
  });

  test('wrap delays every method of an object or class, keeping this, arguments and errors', async () => {
    class Shelf {
      books = ['crime-and-punishment'];
      count(): number {
        return this.books.length;
      }
      async add(id: string): Promise<number> {
        this.books.push(id);
        return this.count();
      }
      fail(): never {
        throw new Error('not here');
      }
    }
    const { delays, sleep } = recordingSleep();
    const latency = createLatency({ minMs: 10, maxMs: 10, failureShare: 0 }, { rng: rng(5), sleep });
    const shelf = latency.wrap(new Shelf());
    await expect(shelf.add('green-mummy')).resolves.toBe(2);
    await expect(shelf.count()).resolves.toBe(2);
    await expect(shelf.fail()).rejects.toThrow('not here');
    expect(shelf.books).toEqual(['crime-and-punishment', 'green-mummy']);
    expect(delays).toEqual([10, 10, 10]);

    const repo = latency.wrap({ name: 'words', list: (n: number) => Array.from({ length: n }, (_, i) => i) });
    expect(repo.name).toBe('words');
    await expect(repo.list(3)).resolves.toEqual([0, 1, 2]);
  });

  test('rejects an impossible configuration', () => {
    expect(() => createLatency({ minMs: 400, maxMs: 150, failureShare: 0 }, { rng: rng(1) })).toThrow(RangeError);
    expect(() => createLatency({ minMs: -1, maxMs: 0, failureShare: 0 }, { rng: rng(1) })).toThrow(RangeError);
    expect(() => createLatency({ ...TEST_LATENCY, failureShare: 1.5 }, { rng: rng(1) })).toThrow(RangeError);
    expect(() => createLatency({ ...TEST_LATENCY, failureShare: NaN }, { rng: rng(1) })).toThrow(RangeError);
  });
});
