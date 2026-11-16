/** The codes every Repository_Layer rejection carries (74.3). */
export type RepoErrorCode = 'unavailable' | 'not_found' | 'conflict' | 'limit_reached' | 'invalid_input';
export const REPO_ERROR_CODES: readonly RepoErrorCode[] = [
  'unavailable',
  'not_found',
  'conflict',
  'limit_reached',
  'invalid_input',
];

/** The shape of a Repository_Layer rejection. */
export interface RepoError extends Error {
  code: RepoErrorCode;
}
