/**
 * `ThemedStack`: the Expo Router stack used by the root layout and the four tab stacks.
 *
 * Every screen draws its own frame (`CreadScreen`), so the native header is hidden, and the
 * navigator's own background is the theme's paper, never the default white (2.5, 2.9).
 */
import { Stack } from 'expo-router';

import { useTokens } from '@/theme/ThemeProvider';

export function ThemedStack() {
  const { colour } = useTokens();
  return <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colour.paper } }} />;
}
