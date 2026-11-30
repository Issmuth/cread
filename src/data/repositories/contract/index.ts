/** Contract-suite helpers for tests (83.6). Not part of the app bundle: import from `*.test.ts` files only. */
export { REPO_CONTRACT_CASES, type ContractCases, type ContractCaseTable, type ContractContext } from './cases';
export { describeBackendContract, describeRepoContract, type RepoFactory } from './describeRepoContract';
export { expectRepoError } from './expectRepoError';
export { SEED } from './seedFacts';
export { missingMethods, REPO_INTERFACE_NAMES, REPO_METHODS, REPO_NAMES, repoMethodNames } from './methods';
