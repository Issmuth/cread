import { router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { useEffect } from 'react';

import { NAVIGATOR_BACKGROUND } from '@/components/navigation/navigatorBackground';
import { screenPath, TAB_ROOT } from '@/navigation';
import { whenIdle } from '@/screens/reading/idle';

// The 19 tab screens draw the Tab_Bar inside their own frame (`RouteTabBar`), as the Prototype does,
// so the navigator draws none. Back follows the order the tabs were visited in (16.8).
const noTabBar = () => null;

/** How long after the first screen settles the first tab is laid out, and the gap between tabs. */
const PRELOAD_START_MS = 800;
const PRELOAD_GAP_MS = 500;

/**
 * Lays out each tab's root screen in the background once the app has settled, one tab at a time, so
 * a press on a tab shows a screen that is already drawn and has its data, not a blank frame while it
 * mounts and loads. A preloaded screen is not focused, so its motion stays paused until it is shown.
 */
function usePreloadedTabs() {
  useEffect(() => {
    const roots = Object.values(TAB_ROOT).map(screenPath);
    let timer: ReturnType<typeof setTimeout> | undefined;
    let cancelIdle = () => {};
    const next = (i: number) => {
      if (i >= roots.length) return;
      cancelIdle = whenIdle(() => {
        router.prefetch(roots[i]);
        timer = setTimeout(() => next(i + 1), PRELOAD_GAP_MS);
      });
    };
    timer = setTimeout(() => next(0), PRELOAD_START_MS);
    return () => {
      clearTimeout(timer);
      cancelIdle();
    };
  }, []);
}

export default function TabsLayout() {
  usePreloadedTabs();
  return (
    <Tabs
      backBehavior="history"
      tabBar={noTabBar}
      screenOptions={{ headerShown: false, sceneStyle: NAVIGATOR_BACKGROUND }}
    >
      <Tabs.Screen name="(today)" />
      <Tabs.Screen name="(library)" />
      <Tabs.Screen name="(races)" />
      <Tabs.Screen name="(club)" />
      <Tabs.Screen name="(reader)" />
    </Tabs>
  );
}
