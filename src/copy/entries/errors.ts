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
  // The same, under the title of a failed section (UI review)
  'error.loadFailedLong': {
    day: 'Cread could not fetch this just now. Give it another go.',
    spooky: 'Something got in the way in the dark. Give it another go.',
  },
  // A section asked for something that no longer exists
  'error.notFoundLong': { day: 'This is not here any more. It may have been removed.' },
  // A query for something that does not exist: a retry cannot help, so no "Try again" (UI review)
  'error.notFound': { day: 'This is not here any more.' },
  // The button that repeats a failed query (74.9, 22.14)
  'error.tryAgain': { day: 'Try again' },
  // The same button while it tries
  'error.trying': { day: 'Trying…' },
  // The titles over a failed section's note (UI review)
  'error.loadFailedTitle': { day: 'Something went wrong', spooky: 'Something stirred' },
  'error.notFoundTitle': { day: 'Gone from the shelf', spooky: 'Vanished' },
  // A section that did not load because the phone has no connection, and nothing kept for it
  'error.offlineTitle': { day: 'You are offline', spooky: 'Cut off from the world' },
  'error.offline': {
    day: 'This has not been opened on this phone before. Connect and try again.',
    spooky: 'Nothing of this was kept here. Find a connection and try again.',
  },
  // The stamp at the top of a screen showing what the phone kept, while it has no connection
  'offline.stamp': { day: 'Offline · showing saved', spooky: 'Offline · from the archive' },
  'offline.stampLabel': { day: 'You are offline. The screen shows what was saved on this phone.' },
  // Log in rejected (21.8)
  'error.logInRejected': { day: 'Email or password is wrong.' },
  // Create account refused because the email has an account (21.14)
  'error.emailTaken': { day: 'This email already has an account.' },
  // "Continue with Google" on Log in: the chosen account has no reader card
  'error.providerNoAccount': { day: 'No reader card uses this Google account. Pick another one, or create a card.' },
  // Google's email belongs to a reader card made with a password
  'error.providerHasPassword': { day: 'This email has a reader card with a password. Log in with it.' },
});
