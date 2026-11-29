/**
 * Whenever a session ends, by Log out or under the reader (a `401`: expired, revoked, or a Staging
 * reset), the Welcome_Screen opens with the history cleared, and what belonged to that account goes:
 * the cached data and the daily goal kept on the phone. Found on a device: after a 401 the screen on
 * show stayed up with "This did not load" on every part, and a new account's daily goal and data showed
 * on the shared demo after it. The phone's own preferences (theme, reading aids) stay.
 */
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { useOnboardingStore } from '@/state/onboarding';
import { useSessionStore } from '@/state/session';

import { useOpenWithClearedHistory } from './navigator';

export function useSignedOutGuard(): void {
  const signedIn = useSessionStore((s) => s.signedIn);
  const openCleared = useOpenWithClearedHistory();
  const client = useQueryClient();
  const was = useRef(signedIn);
  useEffect(() => {
    if (was.current && !signedIn) {
      openCleared('welcome');
      useOnboardingStore.getState().reset();
      // after the screens that read it have gone
      setTimeout(() => client.clear(), 0);
    }
    was.current = signedIn;
  }, [signedIn, openCleared, client]);
}
