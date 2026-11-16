/**
 * Launch rules (2.4, 2.8, 16.11, 28.15). Pure: no React or React Native import.
 */
import type { ISODate } from '@/domain/time';

import type { ScreenId } from './screens';

/** The longest the splash screen stays up, counted from the start of the launch loads (2.4, 2.8). */
export const SPLASH_CAP_MS = 5000;

export interface LaunchSession {
  readonly signedIn: boolean;
  readonly onboardingDone: boolean;
}

/**
 * The first screen (16.11): Today for a session signed in with onboarding finished, Welcome for every
 * other session, including one started from its defaults after a failed or unfinished load.
 */
export function firstScreen(session: LaunchSession): Extract<ScreenId, 'today' | 'welcome'> {
  return session.signedIn && session.onboardingDone ? 'today' : 'welcome';
}

/** Milliseconds left of the splash cap at `now` for loads that began at `startedAt` (never negative). */
export function splashTimeLeft(startedAt: number, now: number): number {
  return Math.max(0, startedAt + SPLASH_CAP_MS - now);
}

export interface SplashInputs {
  /** The first screen chosen by 16.11 is the focused route. */
  readonly firstScreenShown: boolean;
  /** No query is pending (a failed query counts as finished, 2.4). */
  readonly queriesSettled: boolean;
  /** The 5 s cap has passed (2.8). */
  readonly capReached: boolean;
}

/**
 * Whether the splash screen may hide. It waits for the first screen and its queries (fonts and stores
 * gate the first render before this), and hides at the cap whatever is still pending, the pending
 * sections then showing their loading placeholders (2.8, 74.8).
 */
export function splashMayHide({ firstScreenShown, queriesSettled, capReached }: SplashInputs): boolean {
  return capReached || (firstScreenShown && queriesSettled);
}

/**
 * The Open_Missed_Day for which the Lapsed_Screen should open over the current screen (28.15), or
 * `null`: none exists, or the Lapsed_Screen has already been shown for it.
 */
export function lapsedDue(openMissedDay: ISODate | null, lapsedShownFor: ISODate | null): ISODate | null {
  return openMissedDay !== null && openMissedDay !== lapsedShownFor ? openMissedDay : null;
}
