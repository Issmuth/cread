/**
 * `TabBar`: the Prototype's floating `<nav class="tabs">` (16.3, 16.4, 19.9), not a native tab bar.
 *
 * Five tabs: the four of `TABS` in app.js, Today (castle-turret), Library (books), Races (sword) and
 * Club (users-three), and You, pictured by the reader's own face or photo (UI review, 30 Nov). The current tab is `.tab.on`: its icon with its label beside it on
 * `coal-deep`, recessed; every other tab is its icon alone in `cream-2`, its label kept only as the
 * accessibility label (`.tab:not(.on) span` is visually hidden). In the Spooky_Theme the Today tab
 * reads "Tonight". A press moves the tab down 2 pt (`a.tab:active`) and always calls `onSelect`,
 * also on the current tab, so the navigator can return to that tab's root screen (16.7).
 * Presentational: the router wires `current` and `onSelect`.
 */
import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { useAnimatedStyle } from 'react-native-reanimated';

import { AnimatedShadowView } from '@/components/controls/InsetShadow';
import { usePressFeedback } from '@/components/controls/usePressFeedback';
import { Icon, IconStyleProvider, type IconName } from '@/components/vector';
import { useCopy } from '@/copy';
import { GuideTarget } from '@/guide/GuideTarget';
import { useTokens } from '@/theme/ThemeProvider';
import { ThemedText } from '@/theme/ThemedText';

import { FloatingBar } from './FloatingBar';

export type TabId = 'today' | 'library' | 'races' | 'club' | 'reader';

type TabLabelKey = 'tabs.today' | 'tabs.library' | 'tabs.races' | 'tabs.club' | 'tabs.reader';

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
  // pictured by the reader's own face or photo (`reader` below), not an icon
  { id: 'reader', icon: 'users-three', label: 'tabs.reader' },
];

/**
 * Five tabs fit the bar's width (about 369 pt on a 393 pt phone) only a little tighter than the
 * Prototype's four: 4 pt less on each side of a tab and 2 pt less between them.
 */
const TIGHTER = 4;

export interface TabBarProps {
  /** The tab marked current (16.5). */
  readonly current: TabId;
  readonly onSelect: (tab: TabId) => void;
  /** The nav's own label (`aria-label="App sections"`), from the Copy_Table. */
  readonly accessibilityLabel?: string;
  /** The reader tab's picture, the User's face or photo (an `Avatar`), in place of an icon. */
  readonly reader?: ReactNode;
}

export const TabBar = memo(function TabBar({ current, onSelect, accessibilityLabel, reader }: TabBarProps) {
  return (
    <FloatingBar kind="tabs" testID="tab-bar" accessibilityRole="tablist" accessibilityLabel={accessibilityLabel}>
      {/* the whole pill, for the Guide's tip on the tabs (`today.tabs`) */}
      <GuideTarget id="tabbar" style={StyleSheet.absoluteFill} />
      {TABS.map((tab) => (
        <Tab key={tab.id} spec={tab} on={tab.id === current} onSelect={onSelect} picture={tab.id === 'reader' ? reader : undefined} />
      ))}
    </FloatingBar>
  );
});

interface TabProps {
  readonly spec: TabSpec;
  readonly on: boolean;
  readonly onSelect: (tab: TabId) => void;
  readonly picture?: ReactNode;
}

const Tab = memo(function Tab({ spec, on, onSelect, picture }: TabProps) {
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
            minWidth: s.tabMinWidth - 2 * TIGHTER,
            paddingVertical: s.tabPaddingVertical,
            paddingHorizontal: s.tabPaddingHorizontal - TIGHTER,
            borderRadius: s.tabBorderRadius,
            gap: s.tabGap,
          },
          on && {
            backgroundColor: tokens.colour.tabOnBackground,
            boxShadow: tokens.shadow.tabOn,
            paddingVertical: s.tabOnPaddingVertical,
            paddingHorizontal: s.tabOnPaddingHorizontal - TIGHTER,
          },
          pressed,
        ]}
      >
        {picture ?? (
          <IconStyleProvider size={s.tabIconFontSize} colour={on ? 'tabOnColor' : 'tabsColor'}>
            <Icon name={spec.icon} />
          </IconStyleProvider>
        )}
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
