/** Contract-suite assertion for repository refusals (83.6). Uses the Jest globals: import from tests only. */
import { isRepoError, type RepoErrorCode } from '../errors';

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
  expect({
    rejected,
    repoError: isRepoError(reason),
    code: isRepoError(reason) ? reason.code : undefined,
  }).toEqual({
    rejected: true,
    repoError: true,
    code,
  });
}
