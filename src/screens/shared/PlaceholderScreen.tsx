/**
 * `PlaceholderScreen`: the frame a route shows until its screen task builds the real screen.
 *
 * It draws the screen frame with the screen's name from the Copy_Table and, on the 19 tab screens,
 * the Tab_Bar with the screen's tab marked current (16.5), so every route opens and can be
 * navigated before the screens exist. Each screen task replaces its placeholder.
 */
import { memo } from 'react';

import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { useCopy } from '@/copy';
import { SCREENS, tabOf, type ScreenId } from '@/navigation/screens';
import { ThemedText } from '@/theme/ThemedText';

export interface PlaceholderScreenProps {
  readonly id: ScreenId;
}

export const PlaceholderScreen = memo(function PlaceholderScreen({ id }: PlaceholderScreenProps) {
  const t = useCopy();
  const tab = tabOf(id);
  const layout = tab !== null ? 'tabs' : SCREENS[id].place === 'onboarding' ? 'onboarding' : 'screen';
  return (
    <CreadScreen
      testID={`screen-${id}`}
      layout={layout}
      spooky={id}
      bar={tab !== null ? <RouteTabBar current={tab} /> : undefined}
    >
      <ThemedText textStyle="title" accessibilityRole="header">
        {t(`screens.${id}`)}
      </ThemedText>
    </CreadScreen>
  );
});
