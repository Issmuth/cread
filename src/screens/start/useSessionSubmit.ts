/**
 * Signing in from the Sign_Up_Screen and Log_In_Screen (21.4, 21.5, 21.7, 17.4, 17.8).
 *
 * One press makes at most one call: presses while a call is pending are ignored. On success the
 * session goes to the Local_Store (signed in, with onboarding finished or not as the Repository_Layer
 * says) and only then does `next` open the following screen. A failure keeps the screen as it was,
 * records which control failed with the error code, and announces the line the screen shows for it.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

import type { Session } from '@/domain';
import type { RepoErrorCode } from '@/domain/errors';
import { isSignInCancelled } from '@/device/googleSignIn';
import { errorCodeOf } from '@/query';
import { useSessionStore } from '@/state/session';

export interface SubmitFailure<W extends string> {
  /** The control whose call failed. */
  readonly where: W;
  readonly code: RepoErrorCode;
}

export interface SessionSubmit<W extends string> {
  readonly submit: (where: W, call: () => Promise<Session>, next: () => void) => void;
  readonly failure: SubmitFailure<W> | null;
  readonly clear: () => void;
}

/** @param describe the text of the line shown for a failure, announced when it appears. */
export function useSessionSubmit<W extends string>(describe: (failure: SubmitFailure<W>) => string): SessionSubmit<W> {
  const busy = useRef(false);
  const [failure, setFailure] = useState<SubmitFailure<W> | null>(null);
  const latest = useRef(describe);
  useEffect(() => {
    latest.current = describe;
  }, [describe]);

  const submit = useCallback((where: W, call: () => Promise<Session>, next: () => void) => {
    if (busy.current) return;
    busy.current = true;
    setFailure(null);
    call().then(
      (session) => {
        useSessionStore.getState().update({
          signedIn: session.signedIn,
          onboardingDone: session.onboardingDone,
          email: session.email,
        });
        busy.current = false;
        next();
      },
      (reason: unknown) => {
        busy.current = false;
        // closing Google's account chooser is not a failure (device review: it showed "That did not go through.")
        if (isSignInCancelled(reason)) return;
        const failed: SubmitFailure<W> = { where, code: errorCodeOf(reason) };
        setFailure(failed);
        AccessibilityInfo.announceForAccessibility(latest.current(failed));
      },
    );
  }, []);

  const clear = useCallback(() => setFailure(null), []);
  return { submit, failure, clear };
}
