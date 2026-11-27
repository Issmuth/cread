/**
 * The reusable Repository_Layer contract suite (83.6). Call it from a `*.test.ts` file with the name of a
 * registry entry and a factory for the implementation under test:
 *
 *   describeRepoContract('streak', () => createMockBackend({ latency: TEST_LATENCY }).streak);
 *
 * Each test gets a fresh repository from the factory. Uses the Jest globals, so import it from tests only.
 */
import type { Repositories, RepoName } from '../index';

import { REPO_CONTRACT_CASES, type ContractCaseTable, type ContractContext } from './cases';
import { missingMethods, REPO_INTERFACE_NAMES, REPO_NAMES } from './methods';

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
      repos() {
        throw new Error(`${interfaceName} contract: this suite runs one repository; use describeBackendContract`);
      },
    };

    it(`implements every ${interfaceName} method`, () => {
      expect(missingMethods(name, ctx.repo())).toEqual([]);
    });

    cases[name]?.(ctx);
  });
}

/**
 * Runs every interface's contract cases against one whole backend (backend Requirement 35.2): each test
 * gets a fresh backend from the factory, starting from the seed and a pinned clock, so cases may use
 * several repositories through `ctx.repos()`.
 *
 *   describeBackendContract('Mock_Backend', async () => (await createMockBackend(options)).repositories);
 */
export function describeBackendContract(
  label: string,
  factory: RepoFactory<Repositories>,
  cases: ContractCaseTable = REPO_CONTRACT_CASES,
  names: readonly RepoName[] = REPO_NAMES
): void {
  describe(label, () => {
    for (const name of names) {
      const interfaceName = REPO_INTERFACE_NAMES[name];
      describe(`${interfaceName} contract`, () => {
        let current: Repositories | undefined;
        beforeEach(async () => {
          current = await factory();
        });
        afterEach(() => {
          current = undefined;
        });
        const backend = (): Repositories => {
          if (current === undefined) throw new Error(`${interfaceName} contract: called outside a test`);
          return current;
        };
        const ctx: ContractContext<Repositories[typeof name]> = {
          repo: () => backend()[name],
          repos: backend,
        };

        it(`implements every ${interfaceName} method`, () => {
          expect(missingMethods(name, backend()[name])).toEqual([]);
        });

        (cases[name] as ((c: typeof ctx) => void) | undefined)?.(ctx);
      });
    }
  });
}
