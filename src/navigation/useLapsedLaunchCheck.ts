/**
 * The Lapsed_Screen at launch and on return to the foreground (28.15).
 *
 * While the session is signed in with onboarding finished and a screen is shown, the Streak_Engine's
 * Open_Missed_Day (read through the Query_Layer, on the Mock_Clock) opens the Lapsed_Screen over that
 * screen, so back leads to it. `lapsedShownFor` in the `ui` store records the Open_Missed_Day it was
 * shown for, so it opens this way at most once per Open_Missed_Day. A return to the foreground reads
 * the streak again, because the Mock_Clock may have passed midnight.
 */
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useStreak } from '@/query/hooks/progress';
import { useSessionStore } from '@/state/session';
import { useUiStore } from '@/state/ui';

import { lapsedDue } from './launch';
import { openScreen, useRootNavigation } from './navigator';
import { SCREENS, type ScreenId } from './screens';

export function useLapsedLaunchCheck(screen: ScreenId | null): void {
  const root = useRootNavigation();
  const sessionReady = useSessionStore((state) => state.signedIn && state.onboardingDone);
  const shownFor = useUiStore((state) => state.lapsedShownFor);
  const { data, refetch } = useStreak({ enabled: sessionReady });

  useEffect(() => {
    if (!sessionReady) return;
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') void refetch();
    });
    return () => subscription.remove();
  }, [sessionReady, refetch]);

  const due = sessionReady && data !== undefined ? lapsedDue(data.openMissedDay, shownFor) : null;
  useEffect(() => {
    // An onboarding screen is still shown while a sign-in clears the history on its way to Today.
    if (due === null || screen === null || SCREENS[screen].place === 'onboarding') return;
    useUiStore.getState().update({ lapsedShownFor: due });
    // Opened some other way already (the Streak_Screen's "If you miss a day" row): only recorded.
    if (screen !== 'lapsed') openScreen(root, 'lapsed');
  }, [due, screen, root]);
}
