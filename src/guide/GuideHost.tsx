/**
 * `GuideHost`: the tour on the screen now (`useGuideRun`), drawn over every screen from the root
 * layout. For each tip it puts the screen in the tip's stage (the Reader_Screen zoomed out to its
 * menu, or on its page), finds the target, scrolls the frame to it when it sits below the fold, waits
 * for it to stop moving, lights it (one hole per lit part, each with its label), flies Folio beside it
 * and shows the dialog in the other half of the screen. While a tip shows, the lit place follows its
 * target, so a block that moves as the screen above it fills in stays lit where it is. A tip whose
 * target has gone is passed over and stays unseen.
 *
 * Folio comes in from the edge by day and rises out of nothing after dark, and leaves the same way;
 * the screen goes back to its page and its top. A tap anywhere goes on; "Skip tips" and the back
 * button end the screen's tips. Under the Motion_Policy nothing flies or glides: each tip simply
 * appears.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { BackHandler, Pressable, StyleSheet, useWindowDimensions, View, type HostInstance, type LayoutChangeEvent } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withDelay, withTiming, type SharedValue } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMotionClock } from '@/components/spooky/motionClock';
import { useCopy } from '@/copy';
import { markGuideSeen } from '@/state/guide';
import { ThemedText } from '@/theme/ThemedText';
import { useTheme } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { flightAt, GuideBook, type Flight } from './GuideBook';
import { GuideDialog } from './GuideDialog';
import {
  BOOK_SIZE,
  bookSpot,
  dialogSide,
  dialogTop,
  inBand,
  litHoles,
  onScreen,
  plateSide,
  revealOffset,
  sameHoles,
  unionHole,
  type BookSpot,
  type Box,
  type GuideFrame,
  type Hole,
} from './guideLayout';
import { endTour, skipTour, useGuideRun, type GuideRun } from './guideRun';
import { Spotlight, SPOTLIGHT_LOOK, type SpotlightHole } from './Spotlight';
import { findScroller, findStage, findTarget } from './targets';
import type { TourId, TourStep } from './tours';

/** The dialog's height before it has been measured. */
const DIALOG_GUESS = 190;
const EASE = Easing.inOut(Easing.cubic);
const GLIDE_MS = 520;
const FADE_MS = 160;
/** How long the Reader_Screen's zoom to its menu or page takes, with a little to spare. */
const STAGE_MS = 520;
/** A target is still once two measures this far apart agree; it is given this many tries. */
const STILL_MS = 90;
const STILL_TRIES = 14;
/** How often a shown tip checks that its target has not moved. */
const FOLLOW_MS = 300;

type Located = Hole[] | 'missing';

function measure(node: HostInstance): Promise<Box> {
  return new Promise((resolve) => node.measureInWindow((x, y, width, height) => resolve({ x, y, width, height })));
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const sameBox = (a: Box, b: Box) =>
  Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1 && Math.abs(a.width - b.width) < 1 && Math.abs(a.height - b.height) < 1;

/** Measures until the target stops moving (a scroll still running, blocks above it still filling in). */
async function measureStill(node: HostInstance): Promise<Box> {
  let box = await measure(node);
  for (let i = 0; i < STILL_TRIES; i += 1) {
    await wait(STILL_MS);
    const next = await measure(node);
    if (sameBox(box, next)) return next;
    box = next;
  }
  return box;
}

/** A step's lit holes in the overlay, its target measured where it is now (no scroll). */
async function holesNow(tour: TourId, step: TourStep, origin: { x: number; y: number }): Promise<Hole[] | null> {
  if (step.target === null) return [];
  const node = findTarget(tour, step.target);
  if (node === null) return null;
  const box = await measure(node);
  return litHoles({ ...box, x: box.x - origin.x, y: box.y - origin.y }, step.parts, step.round);
}

/**
 * Where a step's target is in the overlay, scrolled into view first when it is below the fold
 * (`onScroll` hears of it, so the tour can scroll the screen back to its top when it ends), measured
 * once it has stopped moving.
 */
async function locate(
  tour: TourId,
  step: TourStep,
  frame: GuideFrame,
  origin: { x: number; y: number },
  onScroll: () => void,
): Promise<Located> {
  if (step.target === null) return [];
  const node = findTarget(tour, step.target);
  if (node === null) return 'missing';
  const inOverlay = (b: Box): Box => ({ ...b, x: b.x - origin.x, y: b.y - origin.y });
  let box = inOverlay(await measureStill(node));
  const scroller = findScroller(tour);
  const view = scroller?.ref.current;
  const inner = view?.getInnerViewRef();
  if (scroller != null && view != null && inner != null) {
    const band = { top: scroller.clearTop, bottom: frame.height - scroller.clearBottom };
    if (!inBand(box, band, frame)) {
      // fails for a target outside the scroll area (the Tab_Bar), which needs no scroll
      const top = await new Promise<number | null>((resolve) => node.measureLayout(inner, (_x, y) => resolve(y), () => resolve(null)));
      if (top !== null) {
        onScroll();
        view.scrollTo({ y: revealOffset(top, band), animated: !scroller.calm });
        box = inOverlay(await measureStill(node));
      }
    }
  }
  if (!onScreen(box, frame)) return 'missing';
  return litHoles(box, step.parts, step.round);
}

export function GuideHost() {
  const run = useGuideRun((state) => state.run);
  if (run === null) return null;
  return <GuideTour key={run.key} run={run} />;
}

interface Placed {
  readonly index: number;
  /** Empty for a tip that points at nothing (the greeting). */
  readonly holes: readonly Hole[];
}

/** One hole's shared values, for the spotlight to cut on the UI thread. */
function useHoleValues(width: number, height: number): SpotlightHole {
  const x = useSharedValue(width / 2);
  const y = useSharedValue(height / 2);
  const w = useSharedValue(0);
  const h = useSharedValue(0);
  const radius = useSharedValue(0);
  return useMemo(() => ({ x, y, width: w, height: h, radius }), [x, y, w, h, radius]);
}

/** The label inside a lit tap zone ("Back", "Next page"). */
function HoleMark({ hole, text, shown, ghost }: { hole: Hole; text: string; shown: SharedValue<number>; ghost: boolean }) {
  const fade = useAnimatedStyle(() => ({ opacity: shown.value }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[styles.markBox, { left: hole.x, top: hole.y, width: hole.width, height: hole.height }, fade]}
    >
      <View style={[styles.mark, ghost ? styles.markGhost : styles.markDay]}>
        <ThemedText textStyle="btnSm" style={{ color: ghost ? '#0c1619' : '#2a2118' }}>
          {text}
        </ThemedText>
      </View>
    </Animated.View>
  );
}

function GuideTour({ run }: { readonly run: GuideRun }) {
  const t = useCopy();
  const ghost = useTheme().name === 'spooky';
  const calm = useMotionPolicy();
  const insets = useSafeAreaInsets();
  // the overlay's own size: the window's can leave out the navigation bar, which the screens draw under
  const windowSize = useWindowDimensions();
  const [size, setSize] = useState({ width: windowSize.width, height: windowSize.height });
  const { width, height } = size;
  const frame = useMemo<GuideFrame>(() => ({ width, height, top: insets.top, bottom: insets.bottom }), [width, height, insets.top, insets.bottom]);
  const clock = useMotionClock(!calm);
  const look = ghost ? SPOTLIGHT_LOOK.spooky : SPOTLIGHT_LOOK.day;

  const root = useRef<HostInstance>(null);
  const origin = useRef({ x: 0, y: 0 });
  const [index, setIndex] = useState(0);
  const [passed, setPassed] = useState(0);
  const [placed, setPlaced] = useState<Placed | null>(null);
  const [dialogHeight, setDialogHeight] = useState(DIALOG_GUESS);
  const [leaving, setLeaving] = useState(false);
  /** True from a press until the next tip is in place (and before the first), so presses don't pile up. */
  const busy = useRef(true);
  const gone = useRef(false);
  const started = useRef(false);
  const scrolled = useRef(false);

  // the spotlight cuts up to three holes at once (the Reader_Screen's tap zones need two)
  const hole0 = useHoleValues(width, height);
  const hole1 = useHoleValues(width, height);
  const hole2 = useHoleValues(width, height);
  const holeValues = useMemo(() => [hole0, hole1, hole2], [hole0, hole1, hole2]);
  const dim = useSharedValue(0);
  const ring = useSharedValue(0);
  const bookShown = useSharedValue(0);
  const dialogShown = useSharedValue(0);
  const progress = useSharedValue(1);
  const lookX = useSharedValue(0);
  const lookY = useSharedValue(0);
  const flight = useSharedValue<Flight>({ fx: width + 60, fy: height / 2, ft: 0, fs: 1, tx: width + 60, ty: height / 2, tt: 0, ts: 1, lift: 0 });

  /** Where Folio is now, mid-flight or at rest. */
  const bookNow = useCallback((): BookSpot => {
    const f = flight.get();
    const k = Math.min(1, Math.max(0, progress.get()));
    const p = flightAt(f, k);
    return { x: p.x, y: p.y, tilt: f.ft + (f.tt - f.ft) * k, scale: f.fs + (f.ts - f.fs) * k, lookX: 0, lookY: 0 };
  }, [flight, progress]);

  const fly = useCallback(
    (from: BookSpot, to: { x: number; y: number; tilt: number; scale: number }, ms: number) => {
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      flight.set({ fx: from.x, fy: from.y, ft: from.tilt, fs: from.scale, tx: to.x, ty: to.y, tt: to.tilt, ts: to.scale, lift: Math.min(90, distance * 0.3) });
      progress.set(0);
      progress.set(withTiming(1, { duration: calm ? 0 : ms, easing: EASE }));
    },
    [calm, flight, progress],
  );

  const leave = useCallback(() => {
    if (gone.current) return;
    gone.current = true;
    busy.current = true;
    setLeaving(true);
    const fade = (ms: number) => ({ duration: calm ? 0 : ms });
    dialogShown.set(withTiming(0, fade(FADE_MS)));
    ring.set(withTiming(0, fade(FADE_MS)));
    dim.set(withTiming(0, fade(360)));
    const from = bookNow();
    if (ghost) {
      // it drifts up and thins away
      fly(from, { x: from.x, y: from.y - 90, tilt: from.tilt, scale: from.scale * 0.9 }, 700);
      bookShown.set(withTiming(0, fade(600)));
    } else {
      // it flaps off over the top corner
      fly(from, { x: width + BOOK_SIZE.width, y: -BOOK_SIZE.height, tilt: 18, scale: 0.8 }, 620);
      bookShown.set(withDelay(calm ? 0 : 420, withTiming(0, fade(180))));
    }
    // the screen goes back to its page, and to its top if a tip scrolled it down
    findStage(run.tour)?.('page');
    if (scrolled.current) findScroller(run.tour)?.ref.current?.scrollTo({ y: 0, animated: !calm });
    setTimeout(() => endTour({ key: run.key }), calm ? 0 : 700);
  }, [calm, ghost, width, run.key, run.tour, bookNow, fly, dialogShown, ring, dim, bookShown]);

  // a tour taken away mid-way (its screen lost focus) still leaves the screen on its page
  useEffect(() => () => void findStage(run.tour)?.('page'), [run.tour]);

  const next = useCallback(() => {
    if (busy.current) return;
    if (index + 1 >= run.steps.length) {
      leave();
      return;
    }
    busy.current = true;
    dialogShown.set(withTiming(0, { duration: calm ? 0 : FADE_MS }));
    setTimeout(() => setIndex((i) => i + 1), calm ? 0 : FADE_MS);
  }, [index, run.steps.length, calm, leave, dialogShown]);

  const skip = useCallback(() => {
    skipTour(run.tour);
    leave();
  }, [run.tour, leave]);

  // the back button ends the tips
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      skip();
      return true;
    });
    return () => sub.remove();
  }, [skip]);

  // put the screen in the tip's stage, find the target; pass over it when it has gone
  useEffect(() => {
    if (leaving) return;
    const step = run.steps[index];
    if (step === undefined) {
      leave();
      return;
    }
    let cancelled = false;
    const onScroll = () => {
      scrolled.current = true;
    };
    void (async () => {
      const moved = findStage(run.tour)?.(step.stage ?? 'page') ?? false;
      if (moved) {
        // the lit place goes dark while the screen changes under it
        ring.set(withTiming(0, { duration: calm ? 0 : FADE_MS }));
        await wait(calm ? 80 : STAGE_MS);
      }
      if (cancelled) return;
      const found = await locate(run.tour, step, frame, origin.current, onScroll);
      if (cancelled) return;
      if (found === 'missing') {
        setPassed((n) => n + 1);
        setIndex((i) => i + 1);
        return;
      }
      markGuideSeen([step.id]);
      setPlaced({ index, holes: found });
    })();
    return () => {
      cancelled = true;
    };
    // the frame and `leave` are read once per tip
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, leaving, run]);

  // while a tip shows, its lit place follows the target
  useEffect(() => {
    if (placed === null || placed.index !== index || leaving) return;
    const step = run.steps[index];
    if (step === undefined || step.target === null) return;
    let cancelled = false;
    const timer = setInterval(() => {
      void holesNow(run.tour, step, origin.current).then((holes) => {
        if (cancelled || holes === null || holes.length === 0 || sameHoles(holes, placed.holes)) return;
        setPlaced({ index, holes });
      });
    }, FOLLOW_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [placed, index, leaving, run]);

  const lit = placed === null ? null : unionHole(placed.holes);
  const side = placed === null ? 'bottom' : dialogSide(lit, frame);
  const top = dialogTop(side, dialogHeight, frame);
  const spot = placed === null ? null : bookSpot(lit, side, { top, height: dialogHeight }, frame);

  // light the target, fly Folio to it and bring the dialog in
  useEffect(() => {
    if (placed === null || spot === null || placed.index !== index || leaving) return;
    const glide = (v: SharedValue<number>, to: number) => v.set(calm || !started.current ? to : withTiming(to, { duration: GLIDE_MS, easing: EASE }));
    holeValues.forEach((values, i) => {
      // a hole not in use closes to a point on Folio
      const hole = placed.holes[i] ?? { x: spot.x, y: spot.y, width: 0, height: 0, radius: 0 };
      glide(values.x, hole.x);
      glide(values.y, hole.y);
      glide(values.width, hole.width);
      glide(values.height, hole.height);
      glide(values.radius, hole.radius);
    });
    ring.set(withTiming(placed.holes.length === 0 ? 0 : 1, { duration: calm ? 0 : 300 }));
    dim.set(withTiming(1, { duration: calm ? 0 : 300 }));

    const to = { x: spot.x, y: spot.y, tilt: spot.tilt, scale: spot.scale };
    if (!started.current) {
      // by day it flies in from the side; after dark it rises out of nothing where it will be
      const from = ghost
        ? { ...to, y: to.y + 60, scale: to.scale * 0.7, lookX: 0, lookY: 0 }
        : { x: width + BOOK_SIZE.width, y: to.y + 90, tilt: -14, scale: to.scale, lookX: 0, lookY: 0 };
      fly(from, to, ghost ? 900 : 820);
      bookShown.set(withTiming(1, { duration: calm ? 0 : ghost ? 800 : 200 }));
    } else {
      const from = bookNow();
      fly(from, to, Math.min(900, 520 + Math.hypot(to.x - from.x, to.y - from.y) * 0.6));
    }
    lookX.set(withTiming(spot.lookX, { duration: calm ? 0 : 420 }));
    lookY.set(withTiming(spot.lookY, { duration: calm ? 0 : 420 }));
    if (dialogShown.get() < 1) {
      dialogShown.set(withDelay(calm ? 0 : started.current ? 240 : 420, withTiming(1, { duration: calm ? 0 : 240 })));
    }
    started.current = true;
    busy.current = false;
    // only a new tip, or a new place for it, starts a flight
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [placed, spot?.x, spot?.y, spot?.tilt, leaving]);

  const onRootLayout = (e: LayoutChangeEvent) => {
    const { width: w, height: h } = e.nativeEvent.layout;
    setSize((old) => (old.width === w && old.height === h ? old : { width: w, height: h }));
    root.current?.measureInWindow((x, y) => {
      origin.current = { x, y };
    });
  };
  const onDialogLayout = (e: LayoutChangeEvent) => {
    const h = Math.round(e.nativeEvent.layout.height);
    setDialogHeight((old) => (old === h ? old : h));
  };

  const dialogFade = useAnimatedStyle(() => ({
    opacity: dialogShown.value,
    transform: [{ translateY: (1 - dialogShown.value) * (side === 'bottom' ? 10 : -10) }],
  }));

  const step = run.steps[index];
  const of = run.steps.length - passed;
  const at = Math.min(of, index + 1 - passed);
  const marks = placed !== null && placed.index === index && step?.marks !== undefined ? step.marks : [];

  return (
    <View
      ref={root}
      onLayout={onRootLayout}
      style={StyleSheet.absoluteFill}
      pointerEvents={leaving ? 'none' : 'auto'}
      accessibilityViewIsModal
      accessibilityLabel={t('guide.label')}
      testID="guide"
    >
      <Spotlight width={width} height={height} holes={holeValues} shown={dim} ringShown={ring} look={look} clock={clock} calm={calm} />
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={next}
        accessibilityRole="button"
        accessibilityLabel={t('guide.tapOn')}
        testID="guide-backdrop"
      />
      {placed !== null
        ? marks.map((mark, i) => {
            const hole = placed.holes[i];
            return hole === undefined ? null : <HoleMark key={`${index}-${mark}-${i}`} hole={hole} text={t(mark)} shown={dialogShown} ghost={ghost} />;
          })
        : null}
      {step !== undefined ? (
        <GuideDialog
          line={t(step.line)}
          at={Math.max(1, at)}
          of={Math.max(1, of)}
          top={top}
          plate={spot === null ? 'left' : plateSide(spot, frame)}
          style={dialogFade}
          onNext={next}
          onSkip={skip}
          onLayout={onDialogLayout}
        />
      ) : null}
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <GuideBook
          ghost={ghost}
          flight={flight}
          progress={progress}
          lookX={lookX}
          lookY={lookY}
          shown={bookShown}
          clock={clock}
          calm={calm}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  markBox: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  mark: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 14 },
  markDay: {
    backgroundColor: 'rgba(255,238,205,0.94)',
    boxShadow: [{ offsetX: 0, offsetY: 2, blurRadius: 6, spreadDistance: 0, color: 'rgba(0,0,0,0.35)' }],
  },
  markGhost: {
    backgroundColor: 'rgba(200,250,236,0.92)',
    boxShadow: [{ offsetX: 0, offsetY: 0, blurRadius: 10, spreadDistance: 1, color: 'rgba(150,240,215,0.7)' }],
  },
});
