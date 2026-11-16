import { QueryClientProvider } from '@tanstack/react-query';

import { ThemedStack } from '@/components/navigation';
import { initRepositories } from '@/data/registry';
import { appQueryClient } from '@/query/client';
import { useStoresHydrated } from '@/state/hydration';
import { ThemeProvider } from '@/theme/ThemeProvider';
import { startFontLoading, useFontsReady } from '@/theme/useFontsReady';

// The 5 s font budget counts from app start (6.7), so loading begins when this module loads.
void startFontLoading();
// The registry chooses the repositories once at start-up (74.4); every Query_Layer call awaits it.
void initRepositories();

// Route tree (Requirement 16): `(onboarding)/` holds screens 01 to 09 and `(full)/` the other
// screens without the Tab_Bar, both directly in this root stack; `(tabs)/` holds the four tab
// stacks, `(today)`, `(library)`, `(races)` and `(club)`, with the 19 screens that show the Tab_Bar.
// Groups add no path segment, so each screen's route is `/<id>` (`src/navigation/screens.ts`).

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
