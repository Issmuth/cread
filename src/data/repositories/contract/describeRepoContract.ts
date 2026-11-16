/**
 * The reusable Repository_Layer contract suite (83.6). Call it from a `*.test.ts` file with the name of a
 * registry entry and a factory for the implementation under test:
 *
 *   describeRepoContract('streak', () => createMockBackend({ latency: TEST_LATENCY }).streak);
 *
 * Each test gets a fresh repository from the factory. Uses the Jest globals, so import it from tests only.
 */
import { isRepoError, type RepoErrorCode } from '../errors';
import type { Repositories, RepoName } from '../index';

import { REPO_CONTRACT_CASES, type ContractCaseTable, type ContractContext } from './cases';
import { missingMethods, REPO_INTERFACE_NAMES } from './methods';

export type RepoFactory<R> = () => R | Promise<R>;

export function describeRepoContract<K extends RepoName>(
  name: K,
  factory: RepoFactory<Repositories[K]>,
  cases: ContractCaseTable = REPO_CONTRACT_CASES
): void {
  const interfaceName = REPO_INTERFACE_NAMES[name];

  describe(`${interfaceName} contract`, () => {
    let current: Repositories[K] | undefined;

    beforeEach(async () => {
      current = await factory();
    });
    afterEach(() => {
      current = undefined;
    });

    const ctx: ContractContext<Repositories[K]> = {
      repo() {
        if (current === undefined) throw new Error(`${interfaceName} contract: repo() was called outside a test`);
        return current;
      },
    };

    it(`implements every ${interfaceName} method`, () => {
      expect(missingMethods(name, ctx.repo())).toEqual([]);
    });

    cases[name]?.(ctx);
  });
}

/** Awaits `promise` and asserts that it rejects with a repository error of `code` (74.3). */
export async function expectRepoError(promise: Promise<unknown>, code: RepoErrorCode): Promise<void> {
  let rejected = false;
  let reason: unknown;
  try {
    await promise;
  } catch (error) {
    rejected = true;
    reason = error;
  }
  expect({ rejected, repoError: isRepoError(reason), code: isRepoError(reason) ? reason.code : undefined }).toEqual({
    rejected: true,
    repoError: true,
    code,
  });
}
