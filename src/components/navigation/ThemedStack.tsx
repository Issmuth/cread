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
 *
 * The Checkpoint_Screen only fades: it opens from the gate's leaf, which already lies on its coal,
 * so the turn of the page flows straight into the question (device review, 30 Nov).
 */
import { Stack } from 'expo-router';

import { NAVIGATOR_BACKGROUND } from './navigatorBackground';

const FADES: ReadonlySet<string> = new Set(['checkpoint', '(full)/checkpoint']);

export function ThemedStack() {
  return (
    <Stack
      screenOptions={({ route }) => ({
        headerShown: false,
        contentStyle: NAVIGATOR_BACKGROUND,
        animation: FADES.has(route.name) ? 'fade' : 'fade_from_bottom',
        animationDuration: FADES.has(route.name) ? 180 : undefined,
      })}
    />
  );
}
