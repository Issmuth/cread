/**
 * Per-interface contract cases (83.6). Each entry declares Jest `it` / `describe` blocks that read the
 * repository under test from `ctx.repo()`, so the same cases run against the Mock_Backend and, later,
 * the real backend. An interface without an entry runs only the shared checks of `describeRepoContract`.
 */
import type { Repositories, RepoName } from '../index';

export interface ContractContext<R> {
  /** The fresh repository the factory made for the running test. */
  repo(): R;
}

export type ContractCases<R> = (ctx: ContractContext<R>) => void;

export type ContractCaseTable = { readonly [K in RepoName]?: ContractCases<Repositories[K]> };

export const REPO_CONTRACT_CASES: ContractCaseTable = {};
