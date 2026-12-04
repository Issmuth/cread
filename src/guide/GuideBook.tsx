/**
 * Folio, the Guide (user, 4 Dec): by day a small leather-bound book with a face, gilt-ruled and
 * ribboned, whose front cover swings open on its hinge like a wing as it flies; after dark the ghost
 * of the same book, pale and glowing, its foot fraying into a swaying hem, hollow-eyed, trailing
 * fading echoes of itself along its flight.
 *
 * Drawn once in SVG; everything that moves is a view transform or opacity (no SVG prop is animated):
 * the flight along an arc, the lean toward the target, the eyes that look at it, and the idle bob,
 * blink, ribbon and hem, which read the motion clock and stop under the Motion_Policy.
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, Ellipse, G, Line, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';

import { BOOK_SIZE } from './guideLayout';

const W = BOOK_SIZE.width;
const H = BOOK_SIZE.height;

/** One leg of a flight: from a spot to a spot, over an arc that rises by `lift`. */
export interface Flight {
  readonly fx: number;
  readonly fy: number;
  readonly ft: number;
  readonly fs: number;
  readonly tx: number;
  readonly ty: number;
  readonly tt: number;
  readonly ts: number;
  readonly lift: number;
}

/** The point `t` of the way along a flight (a quadratic curve through a raised midpoint). */
export function flightAt(f: Flight, t: number): { x: number; y: number } {
  'worklet';
  const k = Math.min(1, Math.max(0, t));
  const cx = (f.fx + f.tx) / 2;
  const cy = Math.min(f.fy, f.ty) - f.lift;
  const a = (1 - k) * (1 - k);
  const b = 2 * (1 - k) * k;
  const c = k * k;
  return { x: a * f.fx + b * cx + c * f.tx, y: a * f.fy + b * cy + c * f.ty };
}

export interface GuideBookProps {
  readonly ghost: boolean;
  readonly flight: SharedValue<Flight>;
  /** 0 to 1 along the flight. */
  readonly progress: SharedValue<number>;
  /** Where the eyes look, -1 to 1 each way. */
  readonly lookX: SharedValue<number>;
  readonly lookY: SharedValue<number>;
  /** 0 hidden to 1 shown. */
  readonly shown: SharedValue<number>;
  /** The motion clock in ms; still under the Motion_Policy. */
  readonly clock: SharedValue<number>;
  readonly calm: boolean;
}

/** How hard Folio is flying: nothing at rest, most in mid-flight. */
function effort(t: number): number {
  'worklet';
  return t <= 0 || t >= 1 ? 0 : Math.sin(Math.PI * t);
}

function useBodyStyle({ flight, progress, shown, clock, calm }: GuideBookProps, lag = 0) {
  return useAnimatedStyle(() => {
    const f = flight.value;
    const t = progress.value - lag;
    const p = flightAt(f, t);
    const k = Math.min(1, Math.max(0, t));
    const now = calm ? 0 : clock.value;
    const bob = calm ? 0 : Math.sin(now / 640) * 3.2;
    const sway = calm ? 0 : Math.sin(now / 1130) * 2.2;
    // it banks into the flight, the way it is going
    const bank = (f.tx - f.fx > 0 ? 1 : -1) * 10 * effort(k);
    const tilt = f.ft + (f.tt - f.ft) * k + sway + bank;
    const scale = f.fs + (f.ts - f.fs) * k;
    return {
      opacity: shown.value,
      transform: [{ translateX: p.x - W / 2 }, { translateY: p.y - H / 2 + bob }, { rotate: `${tilt}deg` }, { scale }],
    };
  });
}

/** The eyes' pupils, looking where Folio looks. */
function usePupilStyle(lookX: SharedValue<number>, lookY: SharedValue<number>, reach: number) {
  return useAnimatedStyle(() => ({
    transform: [{ translateX: lookX.value * reach }, { translateY: lookY.value * reach * 1.1 }],
  }));
}

// ---------------------------------------------------------------------------------------------
// By day: the book

/** The front cover's box in Folio's box: it swings on its left edge, the spine. */
const COVER = { x: 6, y: 6, width: 52, height: 62 } as const;
/** Eye centres in the cover's own box. */
const EYES = [
  { x: 24, y: 25 },
  { x: 37, y: 25 },
] as const;
const PUPIL = 4.6;
const LID = { width: 11.4, height: 13.4 } as const;
const LEATHER = '#7c241e';
const GILT = '#d6b05c';

const DayBook = memo(function DayBook(props: GuideBookProps) {
  const { progress, clock, calm, lookX, lookY } = props;
  const body = useBodyStyle(props);
  // the cover swings open as it flies, and breathes a little at rest
  const cover = useAnimatedStyle(() => {
    const now = calm ? 0 : clock.value;
    const flap = effort(progress.value) * (0.5 + 0.5 * Math.sin(now / 55));
    const rest = calm ? 0 : 0.04 * (0.5 + 0.5 * Math.sin(now / 900));
    return { transform: [{ perspective: 260 }, { rotateY: `${-(flap * 62 + rest * 30)}deg` }] };
  });
  const ribbon = useAnimatedStyle(() => {
    const now = calm ? 0 : clock.value;
    const swing = Math.sin(now / 520) * 7 + effort(progress.value) * 18;
    return { transform: [{ rotate: `${swing}deg` }] };
  });
  // a blink every few seconds, two frames long
  const lid = useAnimatedStyle(() => {
    const now = calm ? 0 : clock.value;
    const closed = !calm && now % 4300 < 130;
    return { transform: [{ scaleY: closed ? 1 : 0.02 }] };
  });
  const pupil = usePupilStyle(lookX, lookY, 1.7);

  return (
    <Animated.View style={[styles.box, body]}>
      <View style={[StyleSheet.absoluteFill, styles.dayShadow]}>
        <Svg {...HIDDEN_FROM_SCREEN_READERS} width={W} height={H} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id="folio-back" x1="0" y1="0" x2="1" y2="1">
              <Stop offset="0" stopColor="#5a1814" />
              <Stop offset="1" stopColor="#3b0f0c" />
            </LinearGradient>
            <LinearGradient id="folio-leaf" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor="#efe1c1" />
              <Stop offset="0.85" stopColor="#f7edd6" />
              <Stop offset="1" stopColor="#dcc79c" />
            </LinearGradient>
          </Defs>
          {/* the back board, a little proud of the leaves */}
          <Rect x={7} y={8} width={57} height={63} rx={5} fill="url(#folio-back)" />
          {/* the text block, its fore-edge showing at the right and the foot */}
          <Rect x={10} y={10} width={51} height={58} rx={2} fill="url(#folio-leaf)" />
          <G stroke="#c9b48a" strokeWidth={0.5}>
            <Line x1={59} y1={12} x2={59} y2={66} />
            <Line x1={60.5} y1={12} x2={60.5} y2={66} />
            <Line x1={14} y1={66.5} x2={58} y2={66.5} />
          </G>
          {/* the first page, seen when the cover swings open */}
          <G stroke="#8f7d5d" strokeWidth={1} strokeLinecap="round" opacity={0.5}>
            {[18, 23, 28, 33, 38, 43, 48, 53, 58].map((y, i) => (
              <Line key={y} x1={17} y1={y} x2={i % 3 === 2 ? 42 : 54} y2={y} />
            ))}
          </G>
        </Svg>
        {/* the ribbon marker, hanging out of the leaves at the foot, behind the cover */}
        <Animated.View style={[styles.ribbon, ribbon]}>
          <Svg {...HIDDEN_FROM_SCREEN_READERS} width={8} height={20}>
            <Path d="M1 0 L7 0 L7 19 L4 15.5 L1 19 Z" fill="#b2352a" />
            <Path d="M1 0 L3 0 L3 17 L1 19 Z" fill="#000" opacity={0.18} />
          </Svg>
        </Animated.View>
        <Animated.View style={[styles.cover, cover]}>
          <Svg {...HIDDEN_FROM_SCREEN_READERS} width={COVER.width} height={COVER.height} style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="folio-leather" x1="0" y1="0" x2="1" y2="1">
                <Stop offset="0" stopColor="#9a3328" />
                <Stop offset="0.55" stopColor="#7c241e" />
                <Stop offset="1" stopColor="#5e1915" />
              </LinearGradient>
              <RadialGradient id="folio-sheen" cx="30%" cy="22%" rx="60%" ry="45%">
                <Stop offset="0" stopColor="#fff" stopOpacity={0.22} />
                <Stop offset="1" stopColor="#fff" stopOpacity={0} />
              </RadialGradient>
            </Defs>
            <Rect x={0} y={0} width={COVER.width} height={COVER.height} rx={5} fill="url(#folio-leather)" />
            {/* the spine's turn-in and its gilt bands */}
            <Rect x={0} y={0} width={8} height={COVER.height} rx={4} fill="#000" opacity={0.24} />
            <G stroke={GILT} strokeWidth={1}>
              <Line x1={1.5} y1={9} x2={7} y2={9} />
              <Line x1={1.5} y1={53} x2={7} y2={53} />
            </G>
            {/* double gilt rule with corner tools */}
            <Rect x={12} y={5} width={36} height={52} rx={3} fill="none" stroke={GILT} strokeWidth={1.2} />
            <Rect x={14.5} y={7.5} width={31} height={47} rx={2} fill="none" stroke={GILT} strokeWidth={0.6} opacity={0.75} />
            <G fill={GILT}>
              <Path d="M12 9 L16 5 L12 5 Z" />
              <Path d="M48 9 L44 5 L48 5 Z" />
              <Path d="M12 53 L16 57 L12 57 Z" />
              <Path d="M48 53 L44 57 L48 57 Z" />
            </G>
            {/* the face */}
            <G fill="#e57962" opacity={0.32}>
              <Ellipse cx={18.5} cy={33} rx={3} ry={2.2} />
              <Ellipse cx={42.5} cy={33} rx={3} ry={2.2} />
            </G>
            {EYES.map((e) => (
              <Ellipse key={e.x} cx={e.x} cy={e.y} rx={5.1} ry={6.1} fill="#fbf3e1" stroke="#3a1610" strokeWidth={0.9} />
            ))}
            <Path d="M26 36.5 Q30.5 41 35 36.5" fill="none" stroke="#2b100b" strokeWidth={1.6} strokeLinecap="round" />
            <Line x1={23} y1={48} x2={38} y2={48} stroke={GILT} strokeWidth={0.8} opacity={0.8} />
            <Rect x={0} y={0} width={COVER.width} height={COVER.height} rx={5} fill="url(#folio-sheen)" />
          </Svg>
          {EYES.map((e) => (
            <Animated.View
              key={`p${e.x}`}
              style={[styles.pupil, { left: e.x - PUPIL / 2, top: e.y - PUPIL / 2 + 0.6 }, pupil]}
            >
              <View style={styles.glint} />
            </Animated.View>
          ))}
          {EYES.map((e) => (
            <Animated.View
              key={`l${e.x}`}
              style={[styles.lid, { left: e.x - LID.width / 2, top: e.y - LID.height / 2 }, lid]}
            />
          ))}
        </Animated.View>
      </View>
    </Animated.View>
  );
});

// ---------------------------------------------------------------------------------------------
// After dark: the ghost of the book

/** The book's body down to where it frays, in Folio's box. */
const GHOST_BODY = 'M10 12 Q10 6 16 6 L57 6 Q63 6 63 12 L63 56 L10 56 Z';
/** The frayed hem below it, drawn in its own box from y 56. */
const GHOST_HEM =
  'M0 0 L53 0 L53 10 Q53 19 48.5 17 Q44.5 15 42 21 Q39.5 27.5 35.5 20.5 Q32.5 15 29 22 Q25.5 28.5 22 21 Q19 15 15 20 Q10.5 25 7.5 18 Q5 13 2.5 17 Q0 20 0 12 Z';
/** The whole silhouette, for the echoes. */
const GHOST_SHAPE =
  'M10 12 Q10 6 16 6 L57 6 Q63 6 63 12 L63 66 Q63 75 58.5 73 Q54.5 71 52 77 Q49.5 83.5 45.5 76.5 Q42.5 71 39 78 Q35.5 84.5 32 77 Q29 71 25 76 Q20.5 81 17.5 74 Q15 69 12.5 73 Q10 76 10 68 Z';
const SOCKETS = [
  { x: 30, y: 27, rot: 10 },
  { x: 44, y: 27, rot: -10 },
] as const;
const GHOST_PUPIL = 2.8;
const GHOST_MIST = '#d9f0ec';
const GHOST_DARK = '#0c1619';

function GhostShape({ opacity }: { readonly opacity: number }) {
  return (
    <Svg {...HIDDEN_FROM_SCREEN_READERS} width={W} height={H}>
      <Path d={GHOST_SHAPE} fill={GHOST_MIST} opacity={opacity} />
    </Svg>
  );
}

/** A fading copy a little way back along the flight, seen only while Folio's ghost flies. */
const Echo = memo(function Echo({ props, lag, strength }: { props: GuideBookProps; lag: number; strength: number }) {
  const body = useBodyStyle(props, lag);
  const fade = useAnimatedStyle(() => ({ opacity: effort(props.progress.value) * strength * props.shown.value }));
  return (
    <Animated.View style={[styles.box, body]}>
      <Animated.View style={[StyleSheet.absoluteFill, fade]}>
        <GhostShape opacity={1} />
      </Animated.View>
    </Animated.View>
  );
});

const GhostBook = memo(function GhostBook(props: GuideBookProps) {
  const { clock, calm, lookX, lookY, progress } = props;
  const body = useBodyStyle(props);
  // the hem sways, and streams back while it flies
  const hem = useAnimatedStyle(() => {
    const now = calm ? 0 : clock.value;
    const skew = Math.sin(now / 420) * 9 + effort(progress.value) * 16;
    return { transform: [{ skewX: `${skew}deg` }] };
  });
  // a cold flicker now and then
  const flicker = useAnimatedStyle(() => {
    const now = calm ? 0 : clock.value;
    const dip = !calm && now % 5200 < 180 ? 0.55 : 1;
    return { opacity: (0.9 + 0.1 * Math.sin(now / 260)) * dip };
  });
  const pupil = usePupilStyle(lookX, lookY, 1.6);

  return (
    <>
      <Echo props={props} lag={0.2} strength={0.12} />
      <Echo props={props} lag={0.1} strength={0.24} />
      <Animated.View style={[styles.box, body]}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.ghostGlow, flicker]}>
          <Svg {...HIDDEN_FROM_SCREEN_READERS} width={W} height={H} style={StyleSheet.absoluteFill}>
            <Defs>
              <LinearGradient id="ghost-body" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#f1fbf9" stopOpacity={0.96} />
                <Stop offset="1" stopColor={GHOST_MIST} stopOpacity={0.84} />
              </LinearGradient>
              {/* the book's marks thin out before its foot frays, so no edge shows where the hem begins */}
              <LinearGradient id="ghost-spine" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#7fb3ad" stopOpacity={0.3} />
                <Stop offset="0.75" stopColor="#7fb3ad" stopOpacity={0.2} />
                <Stop offset="1" stopColor="#7fb3ad" stopOpacity={0} />
              </LinearGradient>
              <LinearGradient id="ghost-leaves" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor="#a9d3cd" stopOpacity={0.7} />
                <Stop offset="1" stopColor="#a9d3cd" stopOpacity={0} />
              </LinearGradient>
            </Defs>
            <Path d={GHOST_BODY} fill="url(#ghost-body)" />
            {/* what is left of the spine, the gilt and the leaves */}
            <Rect x={10} y={8} width={7} height={48} fill="url(#ghost-spine)" />
            <G stroke="#86c2ba" strokeWidth={0.8} fill="none" opacity={0.6}>
              <Rect x={21} y={11} width={36} height={40} rx={3} />
              <Line x1={11} y1={15} x2={16.5} y2={15} />
              <Line x1={11} y1={45} x2={16.5} y2={45} />
            </G>
            <Rect x={59} y={9} width={2.6} height={47} fill="url(#ghost-leaves)" opacity={0.5} />
            {/* hollow eyes and an open mouth */}
            {SOCKETS.map((e) => (
              <Ellipse key={e.x} cx={e.x} cy={e.y} rx={5} ry={6.6} fill={GHOST_DARK} transform={`rotate(${e.rot} ${e.x} ${e.y})`} />
            ))}
            <Ellipse cx={37} cy={42} rx={3.3} ry={4.6} fill={GHOST_DARK} />
          </Svg>
          <Animated.View style={[styles.hem, hem]}>
            <Svg {...HIDDEN_FROM_SCREEN_READERS} width={53} height={H - 56}>
              <Defs>
                <LinearGradient id="ghost-hem" x1="0" y1="0" x2="0" y2="1">
                  <Stop offset="0" stopColor={GHOST_MIST} stopOpacity={0.84} />
                  <Stop offset="1" stopColor={GHOST_MIST} stopOpacity={0.05} />
                </LinearGradient>
              </Defs>
              <Path d={GHOST_HEM} fill="url(#ghost-hem)" />
            </Svg>
          </Animated.View>
          {SOCKETS.map((e) => (
            <Animated.View
              key={`p${e.x}`}
              style={[styles.ghostPupil, { left: e.x - GHOST_PUPIL / 2, top: e.y - GHOST_PUPIL / 2 + 1.2 }, pupil]}
            />
          ))}
        </Animated.View>
      </Animated.View>
    </>
  );
});

export const GuideBook = memo(function GuideBook(props: GuideBookProps) {
  return props.ghost ? <GhostBook {...props} /> : <DayBook {...props} />;
});

const styles = StyleSheet.create({
  box: { position: 'absolute', left: 0, top: 0, width: W, height: H },
  dayShadow: { filter: [{ dropShadow: { offsetX: 0, offsetY: 6, standardDeviation: 5, color: 'rgba(0,0,0,0.45)' } }] },
  ghostGlow: { filter: [{ dropShadow: { offsetX: 0, offsetY: 0, standardDeviation: 7, color: 'rgba(150,240,220,0.8)' } }] },
  cover: {
    position: 'absolute',
    left: COVER.x,
    top: COVER.y,
    width: COVER.width,
    height: COVER.height,
    transformOrigin: 'left center',
    backfaceVisibility: 'hidden',
  },
  ribbon: { position: 'absolute', left: 42, top: 64, width: 8, height: 20, transformOrigin: 'top center' },
  pupil: {
    position: 'absolute',
    width: PUPIL,
    height: PUPIL,
    borderRadius: PUPIL / 2,
    backgroundColor: '#1c100b',
  },
  glint: { position: 'absolute', left: 0.8, top: 0.7, width: 1.6, height: 1.6, borderRadius: 0.8, backgroundColor: '#fff' },
  lid: {
    position: 'absolute',
    width: LID.width,
    height: LID.height,
    borderRadius: LID.width / 2,
    backgroundColor: LEATHER,
    transformOrigin: 'top center',
  },
  hem: { position: 'absolute', left: 10, top: 56, width: 53, height: H - 56, transformOrigin: 'top center' },
  ghostPupil: {
    position: 'absolute',
    width: GHOST_PUPIL,
    height: GHOST_PUPIL,
    borderRadius: GHOST_PUPIL / 2,
    backgroundColor: '#dcfff5',
    boxShadow: [{ offsetX: 0, offsetY: 0, blurRadius: 4, spreadDistance: 1, color: 'rgba(170,255,230,0.9)' }],
  },
});
