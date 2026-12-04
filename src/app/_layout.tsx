import { QueryClientProvider } from '@tanstack/react-query';
import { StyleSheet, View } from 'react-native';

import { ThemedStack } from '@/components/navigation';
import { ThemeTransitionOverlay } from '@/components/transition';
import { initRepositories } from '@/data/registry';
import { GuideHost } from '@/guide';
import { LaunchEffects } from '@/navigation/LaunchEffects';
import { holdSplash, useSplashCap } from '@/navigation/splash';
import { SplashOverlay } from '@/navigation/SplashOverlay';
import { appQueryClient } from '@/query/client';
import { startAppOfflineCache } from '@/query/startOffline';
import { useStoresHydrated } from '@/state/hydration';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { startFontLoading, useFontsReady } from '@/theme/useFontsReady';

// The splash screen stays up from here, and the 5 s cap counts from here (2.4, 2.8).
holdSplash();
// The 5 s font budget counts from app start (6.7), so loading begins when this module loads.
void startFontLoading();
// The registry chooses the repositories once at start-up (74.4); every Query_Layer call awaits it.
void initRepositories();
// What the screens last showed comes back from the phone's SQLite copy before the first screen mounts,
// so the app shows its data without a connection (UI review).
startAppOfflineCache();

// Route tree (Requirement 16): `(onboarding)/` holds screens 01 to 09 and `(full)/` the other
// screens without the Tab_Bar, both directly in this root stack; `(tabs)/` holds the four tab
// stacks, `(today)`, `(library)`, `(races)` and `(club)`, with the 19 screens that show the Tab_Bar.
// Groups add no path segment, so each screen's route is `/<id>` (`src/navigation/screens.ts`).
// `index` opens the first screen by session (16.11).

export default function RootLayout() {
  // Every Local_Store store loads (78.5) and every bundled font has loaded, failed or timed out
  // (6.7) before the first screen renders, under the splash screen; at the 5 s cap an unfinished
  // load counts as failed (2.8). `LaunchEffects` then marks the app ready (2.4, 2.9). The animated
  // splash draws over all of it from the first render and leaves once the app is ready.
  const hydrated = useStoresHydrated();
  const fontsReady = useFontsReady();
  const capReached = useSplashCap();
  const loaded = (hydrated && fontsReady) || capReached;
  return (
    <View style={styles.root}>
      {loaded ? (
        <QueryClientProvider client={appQueryClient}>
          <ThemeProvider>
            <View style={styles.root}>
              <ThemedStack />
              <LaunchEffects />
              {/* Folio's first-visit tips, over every screen (user, 4 Dec) */}
              <GuideHost />
              <ThemeTransitionOverlay />
            </View>
          </ThemeProvider>
        </QueryClientProvider>
      ) : null}
      <SplashOverlay />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
