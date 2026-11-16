import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';

import { initRepositories } from '@/data/registry';
import { appQueryClient } from '@/query/client';
import { useStoresHydrated } from '@/state/hydration';
import { ThemeProvider, useTokens } from '@/theme/ThemeProvider';
import { startFontLoading, useFontsReady } from '@/theme/useFontsReady';

// The 5 s font budget counts from app start (6.7), so loading begins when this module loads.
void startFontLoading();
// The registry chooses the repositories once at start-up (74.4); every Query_Layer call awaits it.
void initRepositories();

function ThemedStack() {
  // The navigator's own background is the theme's paper, never the default white (2.5, 2.9).
  const { colour } = useTokens();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colour.paper } }} />;
}

export default function RootLayout() {
  // Every Local_Store store loads (78.5) and every bundled font has loaded, failed or timed out
  // (6.7) before the first screen renders.
  const hydrated = useStoresHydrated();
  const fontsReady = useFontsReady();
  if (!hydrated || !fontsReady) return null;
  return (
    <QueryClientProvider client={appQueryClient}>
      <ThemeProvider>
        <ThemedStack />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
