/** The Repository_Layer error code of a failed query or mutation, for its Copy_Table line (74.3, 74.9). */
import { isRepoError, type RepoErrorCode } from '@/data/repositories/errors';

/** The error's code; an error without one (a start-up failure, a bug) counts as `unavailable`. */
export function errorCodeOf(error: unknown): RepoErrorCode {
  return isRepoError(error) ? error.code : 'unavailable';
}
