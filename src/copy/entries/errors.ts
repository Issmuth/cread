/**
 * Error lines, chosen by `errorCopy(code, context)` (`src/copy/errorCopy.ts`) so the wording is in
 * one place. Same wording in both themes.
 */
import { defineCopy } from '../define';

export const errors = defineCopy({
  // A Done_Control's Repository_Layer call failed (10.11, 17.8)
  'error.actionFailed': { day: 'That did not go through.' },
  // A kudos change was rejected (27.13)
  'error.kudosFailed': { day: 'Your kudos did not go through.' },
  // A query or the Name_Check failed (74.9, 22.14)
  'error.loadFailed': { day: 'This did not load.' },
  // A query for something that does not exist: a retry cannot help, so no "Try again" (UI review)
  'error.notFound': { day: 'This is not here any more.' },
  // The text link that repeats a failed query (74.9, 22.14)
  'error.tryAgain': { day: 'Try again' },
  // Log in rejected (21.8)
  'error.logInRejected': { day: 'Email or password is wrong.' },
  // Create account refused because the email has an account (21.14)
  'error.emailTaken': { day: 'This email already has an account.' },
});
