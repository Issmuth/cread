/**
 * The found-line moment over the Reader_Screen (user review, 30 Nov: "a congratulatory animation when
 * the user finds the sentence"):
 *
 * - where the finger touched the line, a gold flash and a ring spread, and gold diamonds (the hunt's
 *   own pips) burst out, spin and fall away. After dark they rise like embers off a candle instead,
 *   drifting and flickering. Each burst is scattered afresh, so no two look the same;
 * - a coal slip drops in low on the page with a gold puzzle-piece seal stamped onto it, "Line found",
 *   and the week's pips with the new one popping in;
 * - the week's last line is a bigger moment: two waves of diamonds and "Hunt complete".
 *
 * It never takes a touch, and fades away after a few seconds. Under the Motion_Policy there is no
 * burst and the slip only fades in and out. Transform and opacity only (Android rules).
 */
import { memo, useEffect, useState } from 'react';
import { StyleSheet, useWindowDimensions, View } from 'react-native';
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
import { useTheme } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

/** One find to celebrate: where it was touched, and the week's count after it. */
export interface HuntCelebration {
  readonly key: number;
  /** The touch, in screen points; null for a screen-reader activation (the burst then is mid-page). */
  readonly at: { readonly x: number; readonly y: number } | null;
  readonly found: number;
  readonly total: number;
}

const FLECKS = 16;
const FLECKS_FINALE = 26;
const FLECK_MS = 1150;
const EMBER_MS = 1900;
const SECOND_WAVE_AT = 380;
const RING_MS = 750;
const SLIP_AT = 220;
const STAY_MS = 2900;
const OUT_MS = 420;
/** The slip's drop, in pt. */
const DROP = 40;
/** The fall of a day fleck at its end, in pt (a parabola: it rises, then drops). */
const GRAVITY = 220;
const RING = 64;
const PIP = 11;

interface Fleck {
  readonly angle: number;
  readonly reach: number;
  readonly size: number;
  readonly spin: number;
  readonly delay: number;
  readonly sway: number;
}

function scatter(count: number, wave: number): Fleck[] {
  return Array.from({ length: count }, (_, i) => ({
    // spread round the circle, each nudged off its slot
    angle: (i / count) * Math.PI * 2 + (Math.random() - 0.5) * 0.7,
    reach: 70 + Math.random() * 90 + wave * 40,
    size: 6 + Math.random() * 6,
    spin: (Math.random() < 0.5 ? -1 : 1) * (180 + Math.random() * 360),
    delay: wave * SECOND_WAVE_AT + Math.random() * 90,
    sway: 4 + Math.random() * 10,
  }));
}

function FleckView({ fleck, colour, ember }: { readonly fleck: Fleck; readonly colour: string; readonly ember: boolean }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.set(withDelay(fleck.delay, withTiming(1, { duration: ember ? EMBER_MS : FLECK_MS, easing: Easing.out(Easing.quad) })));
  }, [t, fleck.delay, ember]);
  const style = useAnimatedStyle(() => {
    const p = t.get();
    const dx = Math.cos(fleck.angle) * fleck.reach * p;
    // day: thrown out and pulled down; night: ember-light, they lift and sway as they go
    const dy = ember
      ? Math.sin(fleck.angle) * fleck.reach * 0.45 * p - 150 * p * p
      : Math.sin(fleck.angle) * fleck.reach * p + GRAVITY * p * p * 0.6;
    const sway = ember ? Math.sin(p * 9 + fleck.angle * 3) * fleck.sway : 0;
    const flicker = ember ? 0.75 + 0.25 * Math.sin(p * 40 + fleck.angle * 7) : 1;
    return {
      opacity: p === 0 ? 0 : (p < 0.1 ? p / 0.1 : 1 - (p - 0.1) / 0.9) * flicker,
      transform: [
        { translateX: dx + sway },
        { translateY: dy },
        { rotate: `${45 + fleck.spin * p}deg` },
        { scale: ember ? 1 - 0.5 * p : 1 - 0.3 * p },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.fleck,
        {
          width: fleck.size,
          height: fleck.size,
          marginLeft: -fleck.size / 2,
          marginTop: -fleck.size / 2,
          borderRadius: ember ? fleck.size / 2 : 1.5,
          backgroundColor: colour,
          boxShadow: `0 0 ${ember ? 8 : 4}px ${ember ? 2 : 0}px ${hexToRgba(colour, ember ? 0.9 : 0.6)}`,
        },
        style,
      ]}
    />
  );
}

function Burst({ x, y, finale, gold, ember }: { readonly x: number; readonly y: number; readonly finale: boolean; readonly gold: string; readonly ember: boolean }) {
  const [flecks] = useState(() => (finale ? [...scatter(FLECKS, 0), ...scatter(FLECKS_FINALE - FLECKS, 1)] : scatter(FLECKS, 0)));
  const ring = useSharedValue(0);
  const flash = useSharedValue(0);
  useEffect(() => {
    ring.set(withTiming(1, { duration: RING_MS, easing: Easing.out(Easing.cubic) }));
    flash.set(withTiming(1, { duration: 520, easing: Easing.out(Easing.quad) }));
  }, [ring, flash]);
  const ringStyle = useAnimatedStyle(() => ({
    opacity: ring.get() === 0 ? 0 : 1 - ring.get(),
    transform: [{ scale: 0.25 + ring.get() * (finale ? 3.4 : 2.6) }],
  }));
  const flashStyle = useAnimatedStyle(() => {
    const p = flash.get();
    return { opacity: p === 0 ? 0 : p < 0.2 ? p / 0.2 : 1 - (p - 0.2) / 0.8, transform: [{ scale: 0.4 + p * 1.2 }] };
  });
  const colour = ember ? '#ff9a3c' : gold;
  return (
    <View style={[styles.burst, { left: x, top: y }]}>
      <Animated.View
        style={[
          styles.flash,
          { backgroundColor: hexToRgba(colour, 0.35), boxShadow: `0 0 40px 24px ${hexToRgba(colour, 0.35)}` },
          flashStyle,
        ]}
      />
      <Animated.View style={[styles.ring, { borderColor: colour }, ringStyle]} />
      {flecks.map((f, i) => (
        <FleckView key={i} fleck={f} colour={i % 3 === 0 ? '#fff1c4' : colour} ember={ember} />
      ))}
    </View>
  );
}

/** The week's pips on the slip, the new one popping in. */
function SlipPips({ found, total, gold }: { readonly found: number; readonly total: number; readonly gold: string }) {
  const calm = useMotionPolicy();
  const pop = useSharedValue(calm ? 1 : 0);
  useEffect(() => {
    if (!calm) pop.set(withDelay(SLIP_AT + 520, withSpring(1, { damping: 7, stiffness: 240, mass: 0.6 })));
  }, [pop, calm]);
  const popStyle = useAnimatedStyle(() => ({
    opacity: Math.min(1, pop.get() * 3),
    transform: [{ rotate: '45deg' }, { scale: pop.get() }],
  }));
  return (
    <View style={styles.pips}>
      {Array.from({ length: total }, (_, i) => {
        const isNew = i === found - 1;
        const on = i < found;
        return (
          <View key={i} style={styles.pipSlot}>
            <View style={[styles.pip, { backgroundColor: hexToRgba(gold, 0.18), borderColor: hexToRgba(gold, 0.45) }]} />
            {on ? (
              <Animated.View
                style={[
                  styles.pip,
                  { backgroundColor: gold, borderColor: gold },
                  isNew && { boxShadow: `0 0 10px 3px ${hexToRgba(gold, 0.7)}` },
                  isNew ? popStyle : null,
                ]}
              />
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

export interface HuntFoundProps {
  readonly celebration: HuntCelebration;
  readonly bottomInset: number;
  readonly onDone: () => void;
}

export const HuntFound = memo(function HuntFound({ celebration, bottomInset, onDone }: HuntFoundProps) {
  const t = useCopy();
  const { name: theme, tokens } = useTheme();
  const calm = useMotionPolicy();
  const window = useWindowDimensions();
  const { found, total } = celebration;
  const finale = total > 0 && found >= total;
  const gold = tokens.colour.pipsIOnBackground;

  const shown = useSharedValue(0);
  const drop = useSharedValue(calm ? 0 : 1);
  const stamp = useSharedValue(calm ? 1 : 0);
  useEffect(() => {
    const stay = finale ? STAY_MS + 800 : STAY_MS;
    shown.set(withDelay(calm ? 0 : SLIP_AT, withSequence(withTiming(1, { duration: 260 }), withDelay(stay, withTiming(0, { duration: OUT_MS })))));
    if (!calm) {
      drop.set(withDelay(SLIP_AT, withSpring(0, { damping: 11, stiffness: 190, mass: 0.7 })));
      stamp.set(withDelay(SLIP_AT + 260, withSpring(1, { damping: 9, stiffness: 220, mass: 0.6 })));
    }
    const end = setTimeout(onDone, SLIP_AT + 260 + stay + OUT_MS);
    return () => clearTimeout(end);
    // plays once, as it mounts (keyed by the find)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const slip = useAnimatedStyle(() => ({ opacity: shown.get(), transform: [{ translateY: drop.get() * DROP }] }));
  const seal = useAnimatedStyle(() => {
    const p = stamp.get();
    return { opacity: Math.min(1, p * 2), transform: [{ scale: 1.9 - 0.9 * p }, { rotate: `${(1 - p) * -18}deg` }] };
  });

  const at = celebration.at ?? { x: window.width / 2, y: window.height * 0.4 };
  const coal = tokens.colour.phoneDarkBackground;
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.layer]} testID="reader-hunt-found">
      {calm ? null : (
        <Burst key={`${celebration.key}`} x={at.x} y={at.y} finale={finale} gold={gold} ember={theme === 'spooky'} />
      )}
      <View style={[styles.foot, { bottom: bottomInset + tokens.size.readFootHeight + 24 }]}>
        <Animated.View
          style={[
            styles.slip,
            { backgroundColor: hexToRgba(coal, 0.95), boxShadow: `0 8px 22px ${hexToRgba('#000000', 0.4)}, 0 0 0 1px ${hexToRgba(gold, 0.35)}` },
            slip,
          ]}
        >
          <Animated.View style={seal}>
            <WaxSeal emblem={finale ? 'trophy' : 'puzzle-piece'} tone="gold" pressed size="sm" />
          </Animated.View>
          <View style={styles.words}>
            <ThemedText textStyle="sealinfoB" colour="phoneDarkColor">
              {finale ? t('reader.hunt.celebrateAll') : t('reader.hunt.celebrate')}
            </ThemedText>
            <SlipPips found={found} total={total} gold={gold} />
            <ThemedText textStyle="cpHeadSmall" colour="cpHeadSmallColor">
              {finale ? t('reader.hunt.celebrateAllLine', { total }) : t('reader.hunt.celebrateCount', { n: found, total })}
            </ThemedText>
          </View>
        </Animated.View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  layer: { zIndex: 5 },
  burst: { position: 'absolute', width: 0, height: 0 },
  fleck: { position: 'absolute', left: 0, top: 0 },
  ring: {
    position: 'absolute',
    left: -RING / 2,
    top: -RING / 2,
    width: RING,
    height: RING,
    borderRadius: RING / 2,
    borderWidth: 2,
  },
  flash: { position: 'absolute', left: -30, top: -30, width: 60, height: 60, borderRadius: 30 },
  foot: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  slip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    maxWidth: 340,
    paddingVertical: 12,
    paddingLeft: 14,
    paddingRight: 22,
    borderRadius: 18,
  },
  words: { flexShrink: 1, gap: 6 },
  pips: { flexDirection: 'row', gap: 8, paddingVertical: 2 },
  pipSlot: { width: PIP + 2, height: PIP + 2, alignItems: 'center', justifyContent: 'center' },
  pip: { position: 'absolute', width: PIP, height: PIP, borderRadius: 2, borderWidth: 1, transform: [{ rotate: '45deg' }] },
});
