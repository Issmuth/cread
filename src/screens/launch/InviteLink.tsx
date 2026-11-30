/** Redeems a friend's invite, then opens Friends; signed out, it opens the first screen. */
import { Redirect, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';

import { firstScreen, screenPath } from '@/navigation';
import { useSessionStore } from '@/state/session';

import { redeemInviteLink } from './deepLinks';

export function InviteLink() {
  const { code } = useLocalSearchParams<{ code?: string }>();
  const [made, setMade] = useState<boolean | null>(null);
  const signedIn = useSessionStore((s) => s.signedIn);
  const onboardingDone = useSessionStore((s) => s.onboardingDone);
  useEffect(() => {
    let live = true;
    void redeemInviteLink(typeof code === 'string' ? code : '').then((ok) => live && setMade(ok));
    return () => {
      live = false;
    };
  }, [code]);
  if (made === null) return null;
  return <Redirect href={screenPath(made ? 'friends' : firstScreen({ signedIn, onboardingDone }))} />;
}
