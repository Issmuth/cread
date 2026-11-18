/**
 * `TabBar`: the Prototype's floating `<nav class="tabs">` (16.3, 16.4, 19.9), not a native tab bar.
 *
 * Four tabs in the order of `TABS` in app.js: Today (castle-turret), Library (books), Races (sword)
 * and Club (users-three). The current tab is `.tab.on`: its icon with its label beside it on
 * `coal-deep`, recessed; every other tab is its icon alone in `cream-2`, its label kept only as the
 * accessibility label (`.tab:not(.on) span` is visually hidden). In the Spooky_Theme the Today tab
 * reads "Tonight". A press moves the tab down 2 pt (`a.tab:active`) and always calls `onSelect`,
 * also on the current tab, so the navigator can return to that tab's root screen (16.7).
 * Presentational: the router wires `current` and `onSelect`.
 */
import { memo } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useAnimatedStyle } from 'react-native-reanimated';

import { AnimatedShadowView } from '@/components/controls/InsetShadow';
import { usePressFeedback } from '@/components/controls/usePressFeedback';
import { Icon, IconStyleProvider, type IconName } from '@/components/vector';
import { useCopy } from '@/copy';
import { useTokens } from '@/theme/ThemeProvider';
import { ThemedText } from '@/theme/ThemedText';

import { FloatingBar } from './FloatingBar';

export type TabId = 'today' | 'library' | 'races' | 'club';

type TabLabelKey = 'tabs.today' | 'tabs.library' | 'tabs.races' | 'tabs.club';

interface TabSpec {
  readonly id: TabId;
  readonly icon: IconName;
  readonly label: TabLabelKey;
}

/** app.js `TABS`. */
export const TABS: readonly TabSpec[] = [
  { id: 'today', icon: 'castle-turret', label: 'tabs.today' },
  { id: 'library', icon: 'books', label: 'tabs.library' },
  { id: 'races', icon: 'sword', label: 'tabs.races' },
  { id: 'club', icon: 'users-three', label: 'tabs.club' },
];

export interface TabBarProps {
  /** The tab marked current (16.5). */
  readonly current: TabId;
  readonly onSelect: (tab: TabId) => void;
  /** The nav's own label (`aria-label="App sections"`), from the Copy_Table. */
  readonly accessibilityLabel?: string;
}

export const TabBar = memo(function TabBar({ current, onSelect, accessibilityLabel }: TabBarProps) {
  return (
    <FloatingBar kind="tabs" testID="tab-bar" accessibilityRole="tablist" accessibilityLabel={accessibilityLabel}>
      {TABS.map((tab) => (
        <Tab key={tab.id} spec={tab} on={tab.id === current} onSelect={onSelect} />
      ))}
    </FloatingBar>
  );
});

interface TabProps {
  readonly spec: TabSpec;
  readonly on: boolean;
  readonly onSelect: (tab: TabId) => void;
}

const Tab = memo(function Tab({ spec, on, onSelect }: TabProps) {
  const tokens = useTokens();
  const t = useCopy();
  const s = tokens.size;
  const label = t(spec.label);
  const { progress, onPressIn, onPressOut } = usePressFeedback();
  const lift = s.aTabActiveTranslateY;
  const pressed = useAnimatedStyle(() => ({ transform: [{ translateY: lift * progress.value }] }));

  return (
    <Pressable
      testID={`tab-${spec.id}`}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: on }}
      onPress={() => onSelect(spec.id)}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
    >
      <AnimatedShadowView
        style={[
          styles.tab,
          {
            height: s.tabHeight,
            minWidth: s.tabMinWidth,
            paddingVertical: s.tabPaddingVertical,
            paddingHorizontal: s.tabPaddingHorizontal,
            borderRadius: s.tabBorderRadius,
            gap: s.tabGap,
          },
          on && {
            backgroundColor: tokens.colour.tabOnBackground,
            boxShadow: tokens.shadow.tabOn,
            paddingVertical: s.tabOnPaddingVertical,
            paddingHorizontal: s.tabOnPaddingHorizontal,
          },
          pressed,
        ]}
      >
        <IconStyleProvider size={s.tabIconFontSize} colour={on ? 'tabOnColor' : 'tabsColor'}>
          <Icon name={spec.icon} />
        </IconStyleProvider>
        {on ? (
          <ThemedText textStyle="tab" colour="tabOnColor">
            {label}
          </ThemedText>
        ) : null}
      </AnimatedShadowView>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // display: flex; align-items: center; justify-content: center
  tab: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
});
