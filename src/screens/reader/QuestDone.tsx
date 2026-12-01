/**
 * A quest finished while reading (device review, 30 Nov): a small coal slip drops in at the top of
 * the page, a gold wax seal is stamped onto it with a little bounce, and "Quest complete" with the
 * quest's name shows beside it. After a couple of seconds the slip lifts away. It never takes a touch
 * and does not hold up a turn. Under the Motion_Policy it only fades in and out. Transform and
 * opacity only (Android rules).
 */
import { memo, useEffect } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { WaxSeal } from '@/components/cards';
import { useCopy } from '@/copy';
import { hexToRgba } from '@/theme/readingPaper';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import type { FinishedQuest } from './useQuestDone';

const IN_MS = 420;
const STAMP_AT = 260;
const STAY_MS = 2600;
const OUT_MS = 380;
/** How far above its place the slip starts, in pt. */
const DROP = 90;

/** The seal's emblem for a quest's key. */
function emblemOf(key: string) {
  if (key === 'daily:passCheckpoint') return 'flag-checkered' as const;
  if (key === 'daily:readTogether') return 'users-three' as const;
  if (key === 'month') return 'calendar-blank' as const;
  return 'book-open' as const;
}

export interface QuestDoneProps {
  readonly quest: FinishedQuest;
  readonly topInset: number;
  readonly onDone: () => void;
}

export const QuestDone = memo(function QuestDone({ quest, topInset, onDone }: QuestDoneProps) {
  const t = useCopy();
  const tokens = useTokens();
  const calm = useMotionPolicy();
  const shown = useSharedValue(0);
  const drop = useSharedValue(calm ? 0 : 1);
  const stamp = useSharedValue(calm ? 1 : 0);

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(t('reader.questDoneLabel', { quest: quest.title }));
    shown.set(withSequence(withTiming(1, { duration: calm ? 260 : 200 }), withDelay(STAY_MS, withTiming(0, { duration: OUT_MS }))));
    if (!calm) {
      drop.set(
        withSequence(
          withTiming(0, {
            duration: IN_MS,
            easing: Easing.out(Easing.back(1.4)),
          }),
          withDelay(
            STAY_MS - IN_MS + 200,
            withTiming(1, {
              duration: OUT_MS,
              easing: Easing.in(Easing.cubic),
            }),
          ),
        ),
      );
      stamp.set(withDelay(STAMP_AT, withSpring(1, { damping: 9, stiffness: 220, mass: 0.6 })));
    }
    const end = setTimeout(onDone, 200 + STAY_MS + OUT_MS);
    return () => clearTimeout(end);
    // plays once, as it mounts (keyed by the quest)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const slip = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: -drop.get() * DROP }],
  }));
  const seal = useAnimatedStyle(() => {
    const p = stamp.get();
    return {
      opacity: Math.min(1, p * 2),
      transform: [{ scale: 1.9 - 0.9 * p }, { rotate: `${(1 - p) * -18}deg` }],
    };
  });

  const coal = tokens.colour.phoneDarkBackground;
  return (
    <View pointerEvents="none" style={[styles.layer, { top: topInset + 14 }]} testID="reader-quest-done">
      <Animated.View
        style={[
          styles.slip,
          {
            backgroundColor: hexToRgba(coal, 0.95),
            boxShadow: `0 6px 18px ${hexToRgba('#000000', 0.35)}`,
          },
          slip,
        ]}
      >
        <Animated.View style={seal}>
          <WaxSeal emblem={emblemOf(quest.key)} tone="gold" pressed size="sm" />
        </Animated.View>
        <View style={styles.words}>
          <ThemedText textStyle="cpHeadSmall" colour="cpHeadSmallColor">
            {t('reader.questDone')}
          </ThemedText>
          <ThemedText textStyle="sealinfoB" colour="phoneDarkColor" numberOfLines={2}>
            {quest.title}
          </ThemedText>
        </View>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  layer: {
    position: 'absolute',
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 5,
  },
  slip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    maxWidth: 340,
    paddingVertical: 10,
    paddingLeft: 12,
    paddingRight: 20,
    borderRadius: 18,
  },
  words: { flexShrink: 1 },
});
