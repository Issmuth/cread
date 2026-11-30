/**
 * `RouteTabBar`: the Tab_Bar wired to the router, for the `bar` slot of a tab screen's `CreadScreen`.
 *
 * As in the Prototype, where each of the 19 tab screens carries its own `<nav class="tabs"
 * data-on aria-label="App sections">`, the bar is drawn inside the screen frame (under the haunt
 * layer), not by the tab navigator. `current` is the tab the screen belongs to (16.5); a press opens
 * the pressed tab's root screen (16.7). The reader tab shows the User's face from their reader card,
 * the chosen colour or the photo they uploaded.
 */
import { memo } from 'react';

import { Avatar } from '@/components/cards';
import { TabBar, type TabId } from '@/components/frame/TabBar';
import { useCopy } from '@/copy';
import type { FaceChoice } from '@/domain';
import { useTabSelect } from '@/navigation/useTabSelect';
import { useReaderCard } from '@/query';
import { useTokens } from '@/theme/ThemeProvider';

/** The face drawn before the reader card has loaded: the first colour of the face picker. */
const LOADING_FACE: FaceChoice = { kind: 'colour', colour: 'coal' };

export interface RouteTabBarProps {
  readonly current: TabId;
}

export const RouteTabBar = memo(function RouteTabBar({ current }: RouteTabBarProps) {
  const t = useCopy();
  const onSelect = useTabSelect();
  const face = useReaderCard().data?.face ?? LOADING_FACE;
  // the tab icon's size, so the face sits where the other tabs' icons do
  const side = useTokens().size.tabIconFontSize + 4;
  return (
    <TabBar
      current={current}
      onSelect={onSelect}
      accessibilityLabel={t('tabs.label')}
      reader={<Avatar picture={{ kind: 'face', choice: face }} size={side} />}
    />
  );
});
