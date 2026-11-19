/**
 * `useLiquidElement()`: one Liquid_Element's state, frame callback and gates (Requirement 70).
 *
 * - The element's sim lives in a shared value, created on the UI thread at its first measured frame,
 *   and a reaction to the motion clock (about 30 steps a second, shared by every element and looping
 *   effect so all of them change on the same frames) steps it there; each new picture is written to a
 *   shared value the canvas reads as shader uniforms, so a frame causes no React render (70.13).
 * - The reaction runs, and the canvas is mounted, only while the Spooky_Theme is on, the screen is
 *   in focus, the app is not in the background, the element lies inside the visible area plus
 *   60 pt, its shader compiled and it has not thrown (70.5, 70.11, 70.14, 70.15). Visibility is
 *   checked on layout, when the viewport scrolls, when the screen comes into focus or the app back
 *   to the foreground, and every 3 s while running. A view not laid out yet measures as nothing: it
 *   is measured again on the next frames rather than taken as off view, so an element on a screen
 *   laid out in the background (a preloaded tab) or mid-transition does not stay in its plain look.
 * - `live` is 1 while the canvas shows the element's picture: the host hides its plain paint then.
 */
import type { SkRuntimeEffect } from '@shopify/react-native-skia';
import { useScreenFocused } from '@/components/frame/screenFocus';
import { useEffect, useRef, useState } from 'react';
import { PixelRatio, useWindowDimensions, type LayoutChangeEvent, type View } from 'react-native';
import {
    measure,
    runOnJS,
    runOnUI,
    useAnimatedReaction,
    useAnimatedRef,
    useSharedValue,
    type AnimatedRef,
    type SharedValue,
} from 'react-native-reanimated';

import {
    LIQUID_MEASURE_MS,
    blankPicture,
    createLiquidItem,
    createLiquidQuality,
    drawItem,
    hurryItem,
    inLiquidArea,
    liquidPad,
    liquidScale,
    liquidShader,
    noteDrawnFrame,
    runFrame,
    type LiquidItem,
    type LiquidKind,
    type LiquidLayout,
    type LiquidPad,
    type LiquidPicture,
} from '@/engines/liquidElement';
import { useTheme } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { useMotionClock } from '@/components/spooky/motionClock';

import { liquidEffect } from './liquidEffects';
import { liquidQuality, useAppActive, useLiquidViewport } from './liquidGates';

export interface LiquidElementOptions {
  readonly kind: LiquidKind;
  /** The element's place among its kind on the screen, in document order: it picks the seed. */
  readonly index: number;
  /** A bar's or groove's fill, 0 to 1. */
  readonly progress?: number;
  /** A candle's wax height in pt; the element's height when not given. */
  readonly waxHeight?: number;
  /** A button's corner radius in pt; 16 when not given. */
  readonly radius?: number;
}

/** How many frames a view that measures as nothing is measured again before it waits for a layout or scroll. */
const MEASURE_RETRIES = 30;

/** What `LiquidCanvas` draws from. */
export interface LiquidCanvasSource {
  readonly effect: SkRuntimeEffect;
  readonly picture: SharedValue<LiquidPicture>;
  readonly layout: SharedValue<LiquidLayout>;
  readonly quality: SharedValue<number>;
  readonly pad: LiquidPad;
  readonly scale: number;
  readonly pixelRatio: number;
}

export interface LiquidHandle {
  /** Attach to the element's own view (an `Animated.View`), which the canvas is positioned in. */
  readonly ref: AnimatedRef<View>;
  readonly onLayout: (event: LayoutChangeEvent) => void;
  /** 1 while the canvas shows the element's picture, 0 while the plain look shows. */
  readonly live: SharedValue<number>;
  /** The press: every run sets off at once (69.8). */
  readonly hurry: () => void;
  /** Set while the canvas is mounted. */
  readonly canvas: LiquidCanvasSource | null;
}

export function useLiquidElement({ kind, index, progress = 0, waxHeight, radius = 0 }: LiquidElementOptions): LiquidHandle {
  const { name: theme } = useTheme();
  const focused = useScreenFocused();
  const appActive = useAppActive();
  const calm = useMotionPolicy();
  const viewport = useLiquidViewport();
  const { width: windowWidth, height: windowHeight } = useWindowDimensions();
  const effect = liquidEffect(liquidShader(kind));
  const quality = liquidQuality();
  const pixelRatio = PixelRatio.get();
  const scale = liquidScale(pixelRatio);
  const pad = liquidPad(kind);

  const [size, setSize] = useState({ width: 0, height: 0 });
  const [inView, setInView] = useState(false);
  const [broken, setBroken] = useState(false);
  const spooky = theme === 'spooky';
  const active = effect !== null && spooky && focused && appActive && inView && !broken;

  const ref = useAnimatedRef<View>();
  const layout = useSharedValue<LiquidLayout>({ width: 0, height: 0, wax: 0, radius, rev: 0 });
  const item = useSharedValue<LiquidItem | null>(null);
  const picture = useSharedValue<LiquidPicture>(blankPicture(kind));
  const live = useSharedValue(0);
  const calmNow = useSharedValue(calm);
  const target = useSharedValue(progress);
  const shown = useSharedValue(false);
  const checked = useSharedValue(0);
  /** Set when the canvas mounts (draw again) and when the Spooky_Theme starts (bars run in again). */
  const fresh = useSharedValue(0);
  const rev = useRef(0);
  /** Bumped to measure the element again: on focus, on return to the foreground, after a failed measure. */
  const recheck = useSharedValue(0);
  const retries = useRef(0);

  useEffect(() => {
    rev.current += 1;
    // a new layout earns a fresh round of measuring
    retries.current = 0;
    layout.set({ width: size.width, height: size.height, wax: waxHeight ?? size.height, radius, rev: rev.current });
  }, [layout, size, waxHeight, radius]);

  useEffect(() => {
    calmNow.set(calm);
  }, [calmNow, calm]);

  useEffect(() => {
    target.set(Math.max(0, Math.min(1, progress)));
  }, [target, progress]);

  // Liquid.start(): each time the Spooky_Theme comes on, rest poses are taken again and bars run in from empty.
  useEffect(() => {
    if (spooky) fresh.set(2);
  }, [fresh, spooky]);

  const running = useSharedValue(false);
  const clock = useMotionClock(active);

  const onFrame = (now: number) => {
    'worklet';
    const L = layout.get();
    let it = item.get();
    if (it === null) {
      if (L.width <= 0) return;
      it = createLiquidItem(kind, index);
      item.set(it);
    }
    // the clock starts again from 0 when nothing has used it for a while
    if (it.last > now) it.last = -1;
    if (checked.get() > now) checked.set(0);
    const restart = fresh.get();
    if (restart > 0) {
      fresh.set(0);
      it.drawn = -1;
      if (restart > 1) {
        if (it.kind === 'candle') it.rested = false;
        else {
          it.sim.rested = false;
          if (it.kind === 'bar' || it.kind === 'groove') it.frac = 0;
        }
      }
    }
    // the IntersectionObserver: look again every 3 s whether the element is still on view
    if (now - checked.get() > LIQUID_MEASURE_MS) {
      checked.set(now);
      const m = measure(ref);
      if (m !== null && !inLiquidArea(m, windowWidth, windowHeight)) {
        shown.set(false);
        runOnJS(setInView)(false);
        return;
      }
    }
    try {
      const q = quality.quality.get();
      const res = runFrame(it, { now, calm: calmNow.get(), target: target.get(), quality: q, layout: L });
      if (!res.draw) return;
      picture.set(drawItem(it, scale, q, pixelRatio));
      live.set(1);
      let s = quality.store.get();
      if (s === null) {
        s = createLiquidQuality();
        quality.store.set(s);
      }
      if (noteDrawnFrame(s, now, res.gap)) quality.quality.set(s.quality);
    } catch {
      // one bad element falls back to its plain look and must not stop the rest (70.11)
      live.set(0);
      runOnJS(setBroken)(true);
    }
  };

  useAnimatedReaction(
    () => clock.get(),
    (now, before) => {
      if (running.get() && now !== before) onFrame(now);
    },
  );

  useEffect(() => {
    if (active) fresh.set(Math.max(fresh.get(), 1));
    else live.set(0);
    running.set(active);
  }, [active, fresh, live, running]);

  // a screen coming into focus or the app coming back may have been laid out while hidden
  useEffect(() => {
    if (!spooky || !focused || !appActive) return;
    retries.current = 0;
    recheck.set(recheck.get() + 1);
  }, [spooky, focused, appActive, recheck]);

  const measureAgain = () => {
    if (retries.current >= MEASURE_RETRIES) return;
    retries.current += 1;
    requestAnimationFrame(() => recheck.set(recheck.get() + 1));
  };

  // on view: checked after each layout change and each scroll of the viewport (70.5)
  useAnimatedReaction(
    () => [viewport === null ? 0 : viewport.get(), layout.get().rev, recheck.get()],
    () => {
      const m = measure(ref);
      if (m === null || (m.width === 0 && m.height === 0)) {
        runOnJS(measureAgain)();
        return;
      }
      const v = inLiquidArea(m, windowWidth, windowHeight);
      if (v !== shown.get()) {
        shown.set(v);
        runOnJS(setInView)(v);
      }
    },
  );

  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
  };

  const hurry = () => {
    runOnUI(() => {
      'worklet';
      const it = item.get();
      if (it !== null) hurryItem(it);
    })();
  };

  const canvas: LiquidCanvasSource | null =
    active && effect !== null ? { effect, picture, layout, quality: quality.quality, pad, scale, pixelRatio } : null;

  return { ref, onLayout, live, hurry, canvas };
}
