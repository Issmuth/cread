/**
 * `ThemedStack`: the Expo Router stack used by the root layout and the four tab stacks.
 *
 * Every screen draws its own frame (`CreadScreen`), paper included, so the native header is hidden
 * and the navigator draws no background of its own: behind a screen lies the root view, which the
 * Theme_System keeps the theme's paper, never the default white (2.5, 2.9). An opaque navigator
 * background would be painted under every screen on every frame for nothing; the root stack, the
 * tabs and a tab's stack painted the whole screen three times over before the screen's own paper.
 *
 * A new screen rises a little and fades in (`fade_from_bottom`), the quiet move of a page laid on
 * the desk; it starts as soon as the screen's frame is drawn (`useArrival`), so a tap is answered at
 * once while the screen's contents are still being built.
 */
import { Stack } from 'expo-router';

import { NAVIGATOR_BACKGROUND } from './navigatorBackground';

export function ThemedStack() {
  return <Stack screenOptions={{ headerShown: false, contentStyle: NAVIGATOR_BACKGROUND, animation: 'fade_from_bottom' }} />;
}
