/**
 * What a Tab_Bar press does (16.7, 16.14): open the pressed tab's root screen, also when the pressed
 * tab is the one marked current on a screen that is not its root.
 *
 * - The root is in the Navigation_History: return to it, removing every entry after it.
 * - The current tab, root not in the history (its stack was entered above the root): the root
 *   takes the current screen's place.
 * - Another tab: switch to that tab at its root.
 */
import { useCallback } from 'react';

import type { TabId } from '@/components/frame/TabBar';

import { useOpen } from './navigator';
import { TAB_ROOT } from './screens';

export function useTabSelect(): (tab: TabId) => void {
  const open = useOpen();
  return useCallback((tab: TabId) => open(TAB_ROOT[tab]), [open]);
}
