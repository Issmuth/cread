/**
 * `LaunchScreen`: the launch route `/`, which opens the first screen by session (16.11) in its
 * place, so the first screen has no previous screen in the Navigation_History.
 */
import { Redirect } from 'expo-router';

import { firstScreen } from '@/navigation/launch';
import { screenPath } from '@/navigation/screens';
import { useSessionStore } from '@/state/session';

export function LaunchScreen() {
  const signedIn = useSessionStore((state) => state.signedIn);
  const onboardingDone = useSessionStore((state) => state.onboardingDone);
  return <Redirect href={screenPath(firstScreen({ signedIn, onboardingDone }))} />;
}
