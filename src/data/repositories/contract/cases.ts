/**
 * Per-interface contract cases (83.6). Each entry declares Jest `it` / `describe` blocks that read the
 * repository under test from `ctx.repo()`, so the same cases run against the Mock_Backend and the real
 * backend. An interface without an entry runs only the shared checks of `describeRepoContract`.
 */
import type { Repositories, RepoName } from '../index';

import { ACCOUNT_CASES } from './cases/account';
import { EXCHANGE_CASES } from './cases/exchange';
import { READING_CASES } from './cases/reading';
import { SOCIAL_CASES } from './cases/social';

export interface ContractContext<R> {
  /** The fresh repository the factory made for the running test. */
  repo(): R;
  /** Every repository of the same backend, for cases that set up through another one. */
  repos(): Repositories;
}

export type ContractCases<R> = (ctx: ContractContext<R>) => void;

export type ContractCaseTable = {
  readonly [K in RepoName]?: ContractCases<Repositories[K]>;
};

/** The cases of all 22 interfaces, written from the UI requirements and the Mock_Backend (backend Requirement 35.1). */
export const REPO_CONTRACT_CASES: ContractCaseTable = {
  ...ACCOUNT_CASES,
  ...READING_CASES,
  ...SOCIAL_CASES,
  ...EXCHANGE_CASES,
};
