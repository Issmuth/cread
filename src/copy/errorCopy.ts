/**
 * Maps a Repository_Layer error code and the place it surfaced to the Copy_Table key of the line
 * shown (10.11, 17.8, 21.8, 21.14, 22.14, 27.13, 74.9). Pure.
 */
import type { RepoErrorCode } from '@/domain/errors';

import type { errors } from './entries/errors';

export type ErrorCopyKey = keyof typeof errors;

/**
 * Where the error surfaced:
 * - `action`: a Done_Control or navigating action (10.11, 17.8)
 * - `load`: a query or the Name_Check (74.9, 22.14)
 * - `kudos`: a kudos change on a Feed_Item (27.13)
 * - `logIn`: the Log_In_Screen's "Log in" (21.8)
 * - `signUp`: the Sign_Up_Screen's "Create account" (21.14)
 * - `provider`: "Continue with Google" / "Continue with Apple" on either screen
 */
export type ErrorContext = 'action' | 'load' | 'kudos' | 'logIn' | 'signUp' | 'provider';

export function errorCopy(code: RepoErrorCode, context: ErrorContext): ErrorCopyKey {
  switch (context) {
    case 'load':
      return code === 'not_found' ? 'error.notFound' : 'error.loadFailed';
    case 'kudos':
      return 'error.kudosFailed';
    case 'logIn':
      return code === 'invalid_input' ? 'error.logInRejected' : 'error.actionFailed';
    case 'signUp':
      return code === 'conflict' ? 'error.emailTaken' : 'error.actionFailed';
    case 'provider':
      if (code === 'not_found') return 'error.providerNoAccount';
      return code === 'conflict' ? 'error.providerHasPassword' : 'error.actionFailed';
    case 'action':
      return 'error.actionFailed';
  }
}
