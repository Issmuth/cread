/**
 * The goal-met moment over the Reader_Screen (device review, 30 Nov): when today's pages reach the
 * Daily_Goal, the streak candle rises out of the foot of the page, unlit; a spark catches its wick,
 * the flame takes with a flash and a warm glow that spreads up the page, embers lift off it, and
 * "Goal met · your candle is lit, {s} days" shows beneath. After a few seconds it all sinks away.
 *
 * It never takes a touch: the page under it keeps turning, and a turn does not wait for it. Under the
 * Motion_Policy the candle is already lit and the whole picture only fades in and out. Every motion is
 * a transform or an opacity (Android rules: the glow is an outset shadow, which is cheap).
 */
import { memo, useEffect, useState } from 'react';
import { AccessibilityInfo, StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withSequence, withTiming } from 'react-native-reanimated';

import { Candle } from '@/components/cards';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useCopy } from '@/copy';
import { candleState } from '@/engines/candle';
import { useClock } from '@/query/clock';
import { hexToRgba } from '@/theme/readingPaper';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { BoldText } from '../shared/BoldText';

/** The timeline, in ms from the start. */
const RISE_MS = 650;
const IGNITE_AT = 850;
const FLASH_MS = 420;
const WORDS_AT = 1050;
const LEAVE_AT = 4300;
const LEAVE_MS = 600;
/** How far below its place the candle starts, and sinks back to. */
const RISE_FROM = 170;
/** The embers: their sideways drift and how high they lift, in pt. */
const EMBERS = [
  { x: -14, y: -78, delay: 0, size: 3 },
  { x: 9, y: -104, delay: 120, size: 2.5 },
  { x: -4, y: -126, delay: 260, size: 2 },
  { x: 17, y: -70, delay: 380, size: 2 },
  { x: -19, y: -96, delay: 520, size: 1.5 },
] as const;
const EMBER_MS = 1300;
/** The glow's disc, in pt. */
const GLOW = 120;

const out = Easing.out(Easing.cubic);

function Ember({
  x,
  y,
  delay,
  size,
  colour,
  calm,
}: (typeof EMBERS)[number] & {
  readonly colour: string;
  readonly calm: boolean;
}) {
  const t = useSharedValue(0);
  useEffect(() => {
    if (!calm)
      t.set(
        withDelay(
          IGNITE_AT + delay,
          withTiming(1, {
            duration: EMBER_MS,
            easing: Easing.out(Easing.quad),
          }),
        ),
      );
  }, [t, delay, calm]);
  const style = useAnimatedStyle(() => {
    const p = t.get();
    return {
      opacity: p === 0 ? 0 : p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85,
      transform: [{ translateX: x * p + Math.sin(p * 6) * 3 }, { translateY: y * p }],
    };
  });
  return (
    <Animated.View
      style={[
        styles.ember,
        {
          width: size * 2,
          height: size * 2,
          borderRadius: size,
          marginLeft: -size,
          backgroundColor: colour,
          boxShadow: `0 0 6px 2px ${colour}`,
        },
        style,
      ]}
    />
  );
}

export interface GoalLitProps {
  /** The streak with today lit. */
  readonly days: number;
  readonly bottomInset: number;
  readonly onDone: () => void;
}

export const GoalLit = memo(function GoalLit({ days, bottomInset, onDone }: GoalLitProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const calm = useMotionPolicy();
  const clock = useClock();
  const [lit, setLit] = useState(calm);
  const [candle] = useState(() => candleState({ current: days, litToday: true }, clock.now()));

  const shown = useSharedValue(0); // the scrim and words: 0 hidden, 1 shown
  const rise = useSharedValue(calm ? 1 : 0); // the candle: 0 below the page, 1 in place
  const flash = useSharedValue(0);
  const glow = useSharedValue(0);
  const words = useSharedValue(0);

  useEffect(() => {
    AccessibilityInfo.announceForAccessibility(t('reader.goalLitLabel', { s: days }));
    const leave = withDelay(LEAVE_AT, withTiming(0, { duration: LEAVE_MS, easing: Easing.in(Easing.cubic) }));
    const end = setTimeout(onDone, LEAVE_AT + LEAVE_MS);
    shown.set(withSequence(withTiming(1, { duration: 380 }), leave));
    if (calm) {
      glow.set(withSequence(withTiming(0.7, { duration: 380 }), withDelay(LEAVE_AT - 380, withTiming(0, { duration: LEAVE_MS }))));
      words.set(withTiming(1, { duration: 380 }));
      return () => clearTimeout(end);
    }
    rise.set(
      withSequence(
        withTiming(1, { duration: RISE_MS, easing: out }),
        withDelay(
          LEAVE_AT - RISE_MS,
          withTiming(0, {
            duration: LEAVE_MS,
            easing: Easing.in(Easing.cubic),
          }),
        ),
      ),
    );
    flash.set(withDelay(IGNITE_AT, withTiming(1, { duration: FLASH_MS, easing: out })));
    glow.set(
      withDelay(
        IGNITE_AT,
        withSequence(
          withTiming(1, { duration: 260, easing: out }),
          withTiming(0.72, { duration: 900 }),
          withDelay(LEAVE_AT - IGNITE_AT - 1160, withTiming(0, { duration: LEAVE_MS })),
        ),
      ),
    );
    words.set(withDelay(WORDS_AT, withTiming(1, { duration: 450, easing: out })));
    const ignite = setTimeout(() => setLit(true), IGNITE_AT);
    return () => {
      clearTimeout(ignite);
      clearTimeout(end);
    };
    // the moment plays once, as it mounts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const scrim = useAnimatedStyle(() => ({ opacity: shown.get() }));
  const stand = useAnimatedStyle(() => ({
    opacity: shown.get(),
    transform: [{ translateY: (1 - rise.get()) * RISE_FROM }],
  }));
  const flashStyle = useAnimatedStyle(() => {
    const p = flash.get();
    return {
      opacity: p === 0 ? 0 : 1 - p,
      transform: [{ scale: 0.3 + p * 2.2 }],
    };
  });
  const glowStyle = useAnimatedStyle(() => ({
    opacity: glow.get(),
    transform: [{ scale: 0.6 + glow.get() * 0.4 }],
  }));
  const wordsStyle = useAnimatedStyle(() => ({
    opacity: Math.min(words.get(), shown.get()),
    transform: [{ translateY: (1 - words.get()) * 14 }],
  }));

  const dark = tokens.colour.phoneDarkBackground;
  // the flame's middle stop (`.candle .flame`'s gradient)
  const ember = '#ffc35c';
  const flameGlow = tokens.shadow.candleFlame[0]?.color ?? 'rgba(226,112,47,0.5)';
  // the flame's tip, from the candle's foot: the column, a short candle's wax and the dish
  const candleHeight = s.doneTopCandleHeight;
  const flameAt = (candleHeight * candle.waxPct) / 100 + s.candleFlameHeight / 2 + s.dishHeight + s.dishMarginVertical * 2;
  // the candle's middle, in pt: a percentage `left` in the moving stand was taken from the full-width foot
  const mid = s.dishWidth / 2;
  const daysText = days === 1 ? t('chapterDone.litDayOne') : t('chapterDone.litDays', { s: days });

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.layer]} testID="reader-goal-lit">
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundImage: `linear-gradient(0deg, ${hexToRgba(dark, 0.94)} 0%, ${hexToRgba(dark, 0.78)} 30%, ${hexToRgba(dark, 0)} 62%)`,
          },
          scrim,
        ]}
      />
      <View style={[styles.foot, { paddingBottom: bottomInset + s.readFootHeight }]}>
        <Animated.View style={[{ width: s.dishWidth }, stand]} {...HIDDEN_FROM_SCREEN_READERS}>
          <Animated.View
            style={[
              styles.glow,
              {
                left: mid - GLOW / 2,
                bottom: flameAt,
                backgroundColor: hexToRgba('#e2702f', 0.18),
                boxShadow: `0 0 80px 50px ${hexToRgba('#e2702f', 0.32)}, 0 0 220px 120px ${hexToRgba('#e2702f', 0.16)}`,
              },
              glowStyle,
            ]}
          />
          <Candle state={{ waxPct: candle.waxPct, lit }} short dish testID="goal-lit-candle" />
          <Animated.View
            style={[
              styles.flash,
              {
                left: mid - 20,
                bottom: flameAt - 20,
                backgroundColor: hexToRgba('#fff6d6', 0.9),
                boxShadow: `0 0 28px 14px ${flameGlow}`,
              },
              flashStyle,
            ]}
          />
          <View style={[styles.embers, { left: mid, bottom: flameAt }]}>
            {EMBERS.map((e, i) => (
              <Ember key={i} {...e} colour={ember} calm={calm} />
            ))}
          </View>
        </Animated.View>
        <Animated.View style={[styles.words, { marginTop: s.leadMarginTop }, wordsStyle]}>
          <ThemedText textStyle="obH2" colour="phoneDarkColor" style={styles.center}>
            {t('reader.goalLitTitle')}
          </ThemedText>
          <BoldText
            text={t('reader.goalLitLine', { days: daysText })}
            textStyle="lead"
            colour="darkLeadColor"
            boldColour="darkLeadBColor"
            style={[styles.center, { marginTop: s.leadMarginTop / 2 }]}
          />
        </Animated.View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  layer: { zIndex: 4 },
  foot: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
  },
  center: { textAlign: 'center' },
  // stretched: a shrink-wrapped line with a bold run was measured short on Android and cut "15 days." to "15"
  words: { alignSelf: 'stretch', paddingHorizontal: 24 },
  // a disc centred on the flame: a 2 pt box's huge shadow was drawn off to one side on Android
  glow: {
    position: 'absolute',
    width: GLOW,
    height: GLOW,
    marginBottom: -GLOW / 2,
    borderRadius: GLOW / 2,
  },
  flash: { position: 'absolute', width: 40, height: 40, borderRadius: 20 },
  embers: { position: 'absolute', width: 0, height: 0 },
  ember: { position: 'absolute' },
});
