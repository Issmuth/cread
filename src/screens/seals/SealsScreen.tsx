/**
 * Seals_Screen (49, `#seals`, index.html:1523-1556, app.css:597-605, app.js:605-613, Requirement 62): the
 * info panel of the selected seal ("{a}/{z}" or "Pressed", its name, its rule and a bar at a / z) over
 * the 24 seals in their six families, each headed "{pressed} of {total}".
 *
 * - The next unpressed Streak seal is selected first (62.3); pressing a seal selects it and the panel,
 *   a polite live region, says so (62.4).
 * - The panel sticks as the seals go by (`.sealinfo{position:sticky;top:-12px}`): sticky offsets count
 *   from inside the scroll area's top padding, so it stops 12 pt above where the content starts. The
 *   screen's scroll offset moves it down by what has scrolled past.
 * - Its bar runs on a viewport of its own: the panel never leaves the view, and the moving panel must
 *   not be measured out of view between a scroll and its offset.
 */
import { memo, useCallback, useState } from 'react';
import { Pressable, StyleSheet, View, type LayoutChangeEvent, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WaxSeal } from '@/components/cards';
import { BlockHead, ProgressBar } from '@/components/controls';
import { CreadScreen, frameMetrics, type FrameScrollProps } from '@/components/frame';
import { LiquidViewportProvider } from '@/components/liquid';
import { QuerySection } from '@/components/QuerySection';
import { sealNameKey, sealRuleKey, useCopy } from '@/copy';
import { SEAL_FAMILIES, type Seal } from '@/domain';
import { useSeals } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTheme, useTokens } from '@/theme/ThemeProvider';

import { Nav2 } from '../library/parts/Nav2';
import { Press } from '../today/parts/Well';
import { WaxBar } from './WaxBar';

/** `.seals{grid-template-columns:repeat(4,1fr)}`. */
const COLUMNS = 4;
/** About the panel and two families. */
const PLACEHOLDER_HEIGHT = 420;
/** onScroll at about one frame, for the sticky panel. */
const SCROLL_THROTTLE_MS = 16;

/** The next unpressed Streak seal, else the first unpressed seal, else the first (62.3). */
export function firstSelected(seals: readonly Seal[]): Seal | undefined {
  return seals.find((s) => s.family === 'streak' && !s.pressed) ?? seals.find((s) => !s.pressed) ?? seals[0];
}

export function SealsScreen() {
  const seals = useSeals();
  const scrollY = useSharedValue(0);
  const onScroll = useCallback((e: NativeSyntheticEvent<NativeScrollEvent>) => scrollY.set(e.nativeEvent.contentOffset.y), [scrollY]);
  const scrollProps: FrameScrollProps = { onScroll, scrollEventThrottle: SCROLL_THROTTLE_MS };
  return (
    <CreadScreen refreshable testID="screen-seals" spooky="seals" scrollProps={scrollProps}>
      <QuerySection query={seals} placeholderHeight={PLACEHOLDER_HEIGHT}>
        {(list) => <Seals seals={list} scrollY={scrollY} />}
      </QuerySection>
    </CreadScreen>
  );
}

function Seals({ seals, scrollY }: { readonly seals: readonly Seal[]; readonly scrollY: ReturnType<typeof useSharedValue<number>> }) {
  const t = useCopy();
  const s = useTokens().size;
  const [picked, setPicked] = useState<string | null>(null);
  const selected = seals.find((x) => x.id === picked) ?? firstSelected(seals);
  return (
    <>
      <Nav2 screen="seals" title={t('sealsScreen.title')} />
      {selected !== undefined ? <SealInfo seal={selected} scrollY={scrollY} /> : null}
      {SEAL_FAMILIES.map((family, f) => {
        const members = seals.filter((x) => x.family === family);
        const pressed = members.filter((x) => x.pressed).length;
        return (
          <View key={family} style={{ marginTop: s.blockMarginTop }} testID={`seals-family-${family}`}>
            <BlockHead title={t(`sealsScreen.family.${family}`)} note={t('sealsScreen.count', { p: pressed, z: members.length })} />
            <SealRows seals={members} offset={f * COLUMNS} selected={selected?.id} onSelect={setPicked} />
          </View>
        );
      })}
    </>
  );
}

/** `.press.sealinfo`: "{a}/{z}" or "Pressed", the name, the rule and the bar (62.2). */
const SealInfo = memo(function SealInfo({ seal, scrollY }: { readonly seal: Seal; readonly scrollY: ReturnType<typeof useSharedValue<number>> }) {
  const t = useCopy();
  const { name: theme, tokens } = useTheme();
  const s = tokens.size;
  const insets = useSafeAreaInsets();
  const stickAt = frameMetrics('screen', s, insets).padding.top + s.sealinfoTop;
  const still = useSharedValue(0);
  const top = useSharedValue(0);
  const onLayout = (e: LayoutChangeEvent) => top.set(e.nativeEvent.layout.y);
  // position: sticky; top: -12px
  const sticky = useAnimatedStyle(() => ({ transform: [{ translateY: Math.max(0, scrollY.get() - top.get() + stickAt) }] }));
  const nameKey = sealNameKey(seal.id);
  const ruleKey = sealRuleKey(seal.id);
  const name = nameKey === undefined ? '' : t(nameKey);
  const done = seal.progress >= seal.target;
  return (
    <Animated.View onLayout={onLayout} accessibilityLiveRegion="polite" style={[styles.sticky, sticky]}>
      <Press
        style={{
          paddingVertical: s.sealinfoPaddingVertical,
          paddingHorizontal: s.sealinfoPaddingHorizontal,
          backgroundColor: tokens.colour.sealinfoBackground,
        }}
        testID="seals-info"
      >
        <View style={styles.head}>
          <ThemedText textStyle="sealinfoB" style={styles.name} testID="seals-info-name">
            {name}
          </ThemedText>
          <ThemedText textStyle="sealinfoN" colour="sealinfoNColor" testID="seals-info-n">
            {done ? t('sealsScreen.pressed') : t('sealsScreen.progress', { a: seal.progress, z: seal.target })}
          </ThemedText>
        </View>
        <ThemedText
          textStyle="sealinfoP"
          colour="sealinfoPColor"
          style={{ marginTop: s.sealinfoPMarginTop, marginBottom: s.sealinfoPMarginBottom }}
          testID="seals-info-rule"
        >
          {ruleKey === undefined ? '' : t(ruleKey)}
        </ThemedText>
        {theme === 'spooky' ? (
          <LiquidViewportProvider offset={still}>
            <ProgressBar pct={Math.min(100, (seal.progress / Math.max(1, seal.target)) * 100)} size="sealinfo" testID="seals-info-bar" />
          </LiquidViewportProvider>
        ) : (
          <WaxBar pct={(seal.progress / Math.max(1, seal.target)) * 100} tone={seal.tone} testID="seals-info-bar" />
        )}
      </Press>
    </Animated.View>
  );
});

interface SealRowsProps {
  readonly seals: readonly Seal[];
  /** The family's place among the 24, for the wax variant. */
  readonly offset: number;
  readonly selected: string | undefined;
  readonly onSelect: (id: string) => void;
}

/** `.seals` of buttons (`aria-pressed` the selected one). */
const SealRows = memo(function SealRows({ seals, offset, selected, onSelect }: SealRowsProps) {
  const s = useTokens().size;
  const rows: Seal[][] = [];
  for (let i = 0; i < seals.length; i += COLUMNS) rows.push(seals.slice(i, i + COLUMNS));
  return (
    <View style={{ gap: s.sealsRowGap }}>
      {rows.map((row, r) => (
        <View key={r} style={[styles.row, { gap: s.sealsColumnGap }]}>
          {Array.from({ length: COLUMNS }, (_, c) => {
            const seal = row[c];
            if (seal === undefined) return <View key={c} style={styles.cell} />;
            return (
              <SealButton key={seal.id} seal={seal} position={offset + r * COLUMNS + c} selected={seal.id === selected} onSelect={onSelect} />
            );
          })}
        </View>
      ))}
    </View>
  );
});

const SealButton = memo(function SealButton({
  seal,
  position,
  selected,
  onSelect,
}: {
  readonly seal: Seal;
  readonly position: number;
  readonly selected: boolean;
  readonly onSelect: (id: string) => void;
}) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const key = sealNameKey(seal.id);
  const name = key === undefined ? '' : t(key);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={name}
      onPress={() => onSelect(seal.id)}
      style={({ pressed }) => [
        styles.cell,
        {
          gap: s.sealsButtonGap,
          paddingVertical: s.sealsButtonPaddingVertical,
          paddingHorizontal: s.sealsButtonPaddingHorizontal,
          borderRadius: s.sealsButtonBorderRadius,
        },
        selected && { boxShadow: [...tokens.shadow.sealsButtonPressed] },
        pressed && { transform: [{ scale: s.sealsButtonActiveScale }] },
      ]}
      testID={`seals-${seal.id}`}
    >
      <WaxSeal emblem={seal.emblem} tone={seal.tone} pressed={seal.pressed} position={position} />
      <ThemedText textStyle="sealsButton" colour={selected ? 'sealsButtonPressedColor' : 'sealsButtonColor'} style={styles.label} android_hyphenationFrequency="full">
        {name}
      </ThemedText>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // .sealinfo { position: sticky; z-index: 3 }
  sticky: { zIndex: 3 },
  // .sealinfo .n { float: right }
  head: { flexDirection: 'row', alignItems: 'baseline' },
  name: { flex: 1, minWidth: 0 },
  row: { flexDirection: 'row' },
  // .seals button { display: grid; justify-items: center; align-content: start }
  cell: { flex: 1, alignItems: 'center', justifyContent: 'flex-start' },
  // as wide as the cell: a label sized to its text can wrap on Android and lose its second line
  // as wide as the cell; a name wider than it at a large text size breaks with a hyphen ("Rus-sian")
  label: { alignSelf: 'stretch', textAlign: 'center' },
});
