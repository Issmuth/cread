/** Opens the first screen once an emailed sign-in link's code is exchanged (or has failed). */
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { firstScreen, screenPath } from '@/navigation';
import { useSessionStore } from '@/state/session';

import { signInWithLinkCode } from './deepLinks';

export function SignedInLink() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const [done, setDone] = useState(false);
  const signedIn = useSessionStore((s) => s.signedIn);
  const onboardingDone = useSessionStore((s) => s.onboardingDone);
  useEffect(() => {
    let live = true;
    void signInWithLinkCode(typeof code === 'string' ? code : '').finally(() => live && setDone(true));
    return () => {
      live = false;
    };
  }, [code]);
  // an expired link leaves the reader where a signed-out phone starts
  return done ? <Redirect href={screenPath(firstScreen({ signedIn, onboardingDone }))} /> : null;
}
