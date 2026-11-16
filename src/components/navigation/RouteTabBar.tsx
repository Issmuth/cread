/**
 * `RouteTabBar`: the Tab_Bar wired to the router, for the `bar` slot of a tab screen's `CreadScreen`.
 *
 * As in the Prototype, where each of the 19 tab screens carries its own `<nav class="tabs"
 * data-on aria-label="App sections">`, the bar is drawn inside the screen frame (under the haunt
 * layer), not by the tab navigator. `current` is the tab the screen belongs to (16.5); a press opens
 * the pressed tab's root screen (16.7).
 */
import { memo } from 'react';

import { TabBar, type TabId } from '@/components/frame/TabBar';
import { useCopy } from '@/copy';
import { useTabSelect } from '@/navigation/useTabSelect';

export interface RouteTabBarProps {
  readonly current: TabId;
}

export const RouteTabBar = memo(function RouteTabBar({ current }: RouteTabBarProps) {
  const t = useCopy();
  const onSelect = useTabSelect(current);
  return <TabBar current={current} onSelect={onSelect} accessibilityLabel={t('tabs.label')} />;
});
