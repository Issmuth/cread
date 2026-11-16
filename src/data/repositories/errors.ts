/**
 * The typed rejection of every Repository_Layer call (74.3). Screens turn the code into a Copy_Table
 * line (`errorCopy(code, context)`); the message is for logs and developers only.
 */
import { REPO_ERROR_CODES, type RepoErrorCode, type RepoError as RepoErrorShape } from '@/domain/errors';

export type { RepoErrorCode };
export { REPO_ERROR_CODES };

const DEFAULT_MESSAGES: Readonly<Record<RepoErrorCode, string>> = {
  unavailable: 'The service is unavailable',
  not_found: 'Nothing was found',
  conflict: 'The change conflicts with existing data',
  limit_reached: 'A limit has been reached',
  invalid_input: 'The request is not valid',
};

export class RepoError extends Error implements RepoErrorShape {
  readonly code: RepoErrorCode;

  constructor(code: RepoErrorCode, message: string = DEFAULT_MESSAGES[code]) {
    super(message);
    // Keep `instanceof` working where `Error` subclasses lose their prototype when transpiled.
    Object.setPrototypeOf(this, new.target.prototype);
    this.name = 'RepoError';
    this.code = code;
  }
}

export function isRepoErrorCode(value: unknown): value is RepoErrorCode {
  return typeof value === 'string' && (REPO_ERROR_CODES as readonly string[]).includes(value);
}

/**
 * True for a `RepoError` and for any `Error` carrying one of the codes, so errors built by other
 * modules (or a future backend client) are recognised by their shape.
 */
export function isRepoError(error: unknown): error is RepoErrorShape {
  return error instanceof Error && isRepoErrorCode((error as { code?: unknown }).code);
}
