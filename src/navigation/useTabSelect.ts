/**
 * What a Tab_Bar press does (16.7): open the pressed tab's root screen, also when the pressed tab is
 * the one marked current on a screen that is not its root.
 *
 * - The current tab: `dismissTo` the root, which pops the tab's stack back to its root screen, or
 *   replaces the current screen with it when the stack was entered above the root.
 * - Another tab: `navigate` to the root, which switches to that tab's stack and shows its root.
 *
 * Returning to an earlier history entry with the same subject instead of adding one (16.14) is the
 * job of the Navigation_History hooks.
 */
import { router } from 'expo-router';
import { useCallback } from 'react';

import type { TabId } from '@/components/frame/TabBar';

import { screenPath, TAB_ROOT } from './screens';

export function useTabSelect(current: TabId): (tab: TabId) => void {
  return useCallback(
    (tab: TabId) => {
      const root = screenPath(TAB_ROOT[tab]);
      if (tab === current) router.dismissTo(root);
      else router.navigate(root);
    },
    [current],
  );
}
