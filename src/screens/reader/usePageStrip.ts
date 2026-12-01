/**
 * The Reader_Screen's page strip and zoomed-out view (37.2, 42.5), after the earlier reader
 * (`cread-original/src/app/reader/[bookId].tsx`):
 * - the shown page lies in a strip between the pages either side, `PAGE_GAP` apart; a horizontal
 *   drag pulls the strip with the finger, and the release settles one page on, one page back or
 *   where it was (`releaseTurn`). Past the first or last page the strip gives a little and springs
 *   back; a pull on past the last page still turns on, so the Finished_Screen opens;
 * - a tap on the left or right of the page turns it the same way, a tap in the middle opens the
 *   zoomed-out view, and in the zoomed-out view a tap anywhere on the pages closes it (3 : 4 : 3);
 * - a vertical flick up opens the zoomed-out view, down closes it: the strip shrinks and lifts in
 *   place (`zoomMetrics`), so the pages either side show at the edges;
 * - while Line focus is on, a vertical drag that starts on the band moves the band instead;
 * - a turn into the gate (an unpassed Checkpoint's leaf) stays there while the Checkpoint_Screen
 *   opens over it, so the page turn flows into the question; `release` puts the strip back on the
 *   page once the reader is shown again.
 *
 * Each page sits at its own place in the strip (`index` ± 1 pages), and the strip moves by one
 * offset. A turn ends by moving the strip's place on by a page and dropping the pull in the same UI
 * frame, so the page under the finger never jumps while React shows the new page around it. Under
 * the Motion_Policy turns and the zoom are instant.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { useWindowDimensions } from 'react-native';
import { usePanGesture, type GestureTouchEvent } from 'react-native-gesture-handler';
import { runOnJS, runOnUI, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { EDGE_GIVE, FLING_DISTANCE, FLING_VELOCITY, PAGE_GAP, releaseTurn, tapZone, ZOOM_EASE, ZOOM_MS, zoomMetrics } from './readerZoom';

/** The pan starts after this much movement either way; a tap moves less. */
const PAN_SLOP = 12;
/** A settling strip moves on the zoom's curve. */
const SETTLE = { duration: ZOOM_MS, easing: ZOOM_EASE };

const AXIS_NONE = 0;
const AXIS_ACROSS = 1;
const AXIS_DOWN = 2;

export interface BandDrag {
  readonly enabled: boolean;
  /** The band's top and height in the screen's box. */
  readonly top: number;
  readonly height: number;
  readonly moveTo: (y: number) => void;
}

export interface PageStripInput {
  /** Turn on or back; each returns whether the page moved, or `'gate'` when it opened a Checkpoint. */
  readonly forward: () => boolean | 'gate';
  readonly backward: () => boolean;
  /** Whether there is a page laid out on either side. */
  readonly canBack: boolean;
  readonly canOn: boolean;
  /** Whether the zoomed-out view may open (not in Hunt_Mode). */
  readonly zoomable: boolean;
  /** Opens zoomed out (the Reader_Menu_Screen's route). */
  readonly startZoomed: boolean;
  readonly band: BandDrag;
}

export function usePageStrip(input: PageStripInput) {
  const { forward, backward, canBack, canOn, zoomable, startZoomed, band } = input;
  const calm = useMotionPolicy();
  const { width } = useWindowDimensions();
  const { scale, lift } = zoomMetrics(width);
  const pitch = width + PAGE_GAP;

  /** The shown page's place in the strip, in pages; the pages either side are at ± 1. */
  const [index, setIndex] = useState(0);
  const placed = useRef(0);
  /** The strip rests on the gate's leaf while the Checkpoint_Screen is over it. */
  const held = useRef(false);
  const [zoomed, setZoomed] = useState(startZoomed);

  const zoom = useSharedValue(startZoomed ? 1 : 0);
  /** The strip's place in pages (the shown page's index once settled) and the finger's pull in points. */
  const at = useSharedValue(0);
  const drag = useSharedValue(0);
  const moving = useSharedValue(false);
  const edges = useSharedValue({ back: canBack, on: canOn });
  const bandBox = useSharedValue({ on: band.enabled, top: band.top, height: band.height });
  const axis = useSharedValue(AXIS_NONE);
  const banding = useSharedValue(false);

  useEffect(() => edges.set({ back: canBack, on: canOn }), [edges, canBack, canOn]);
  useEffect(() => bandBox.set({ on: band.enabled, top: band.top, height: band.height }), [bandBox, band.enabled, band.top, band.height]);

  const setZoom = useCallback(
    (open: boolean) => {
      if (open && !zoomable) return;
      setZoomed(open);
      zoom.set(calm ? (open ? 1 : 0) : withTiming(open ? 1 : 0, SETTLE));
    },
    [calm, zoom, zoomable],
  );

  /** Ends a turn the strip has moved for: shows the page, or springs back when it did not move. */
  const settle = useCallback(
    (turn: -1 | 1) => {
      const turned = turn === 1 ? forward() : backward();
      if (turned === 'gate') {
        held.current = true;
        return;
      }
      if (!turned) {
        drag.set(calm ? 0 : withTiming(0, SETTLE));
        moving.set(false);
        return;
      }
      const next = placed.current + turn;
      placed.current = next;
      setIndex(next);
      runOnUI((n: number) => {
        'worklet';
        at.set(n);
        drag.set(0);
        moving.set(false);
      })(next);
    },
    [forward, backward, calm, drag, moving, at],
  );

  /** Back on the page from the gate's leaf, at once (the reader is covered when this runs). */
  const release = useCallback(() => {
    if (!held.current) return;
    held.current = false;
    drag.set(0);
    moving.set(false);
  }, [drag, moving]);

  /** On past the last page there is no page to slide in, but the turn still ends the book. */
  const onPastEnd = useCallback(() => {
    forward();
  }, [forward]);

  /** A turn by a tap or a screen-reader action: the strip slides a page, then settles. */
  const turnBy = useCallback(
    (turn: -1 | 1) => {
      if (moving.get()) return;
      if (!(turn === 1 ? canOn : canBack)) {
        if (turn === 1) onPastEnd();
        return;
      }
      if (calm) {
        settle(turn);
        return;
      }
      moving.set(true);
      drag.set(
        withTiming(-turn * pitch, SETTLE, (finished) => {
          'worklet';
          if (finished) runOnJS(settle)(turn);
        }),
      );
    },
    [moving, canOn, canBack, onPastEnd, calm, settle, drag, pitch],
  );

  /** A tap at `x` across the screen: a page turn or the zoomed-out view, by zone. */
  const tap = useCallback(
    (x: number) => {
      if (zoomed) {
        setZoom(false);
        return;
      }
      const zone = tapZone(x, width);
      if (zone === 0) setZoom(true);
      else turnBy(zone);
    },
    [zoomed, setZoom, width, turnBy],
  );

  const moveBand = band.moveTo;
  const gesture = usePanGesture({
    activeOffsetX: [-PAN_SLOP, PAN_SLOP],
    activeOffsetY: [-PAN_SLOP, PAN_SLOP],
    onTouchesDown: (e: GestureTouchEvent) => {
      'worklet';
      const touch = e.allTouches[0];
      const box = bandBox.get();
      banding.set(box.on && zoom.get() === 0 && touch !== undefined && touch.y >= box.top && touch.y <= box.top + box.height);
    },
    onActivate: (e) => {
      'worklet';
      if (moving.get()) axis.set(AXIS_NONE);
      else axis.set(Math.abs(e.translationX) >= Math.abs(e.translationY) ? AXIS_ACROSS : AXIS_DOWN);
    },
    onUpdate: (e) => {
      'worklet';
      if (banding.get()) {
        runOnJS(moveBand)(e.y);
        return;
      }
      if (axis.get() !== AXIS_ACROSS) return;
      // the finger moves the shrunken strip as far as it moves on screen
      const shrink = 1 - zoom.get() * (1 - scale);
      let pull = e.translationX / shrink;
      if ((pull < 0 && !edges.get().on) || (pull > 0 && !edges.get().back)) pull *= EDGE_GIVE;
      drag.set(pull);
    },
    onDeactivate: (e) => {
      'worklet';
      if (banding.get()) return;
      if (axis.get() === AXIS_DOWN) {
        const up = e.velocityY < -FLING_VELOCITY || e.translationY < -FLING_DISTANCE;
        const down = e.velocityY > FLING_VELOCITY || e.translationY > FLING_DISTANCE;
        if (up || down) runOnJS(setZoom)(up);
        return;
      }
      if (axis.get() !== AXIS_ACROSS) return;
      const shrink = 1 - zoom.get() * (1 - scale);
      const turn = releaseTurn(e.translationX / shrink, e.velocityX / shrink, pitch);
      if (turn === 0 || !(turn === 1 ? edges.get().on : edges.get().back)) {
        drag.set(calm ? 0 : withTiming(0, SETTLE));
        if (turn === 1) runOnJS(onPastEnd)();
        return;
      }
      moving.set(true);
      if (calm) {
        runOnJS(settle)(turn);
        return;
      }
      drag.set(
        withTiming(-turn * pitch, SETTLE, (finished) => {
          'worklet';
          if (finished) runOnJS(settle)(turn);
        }),
      );
    },
  });

  const zoomStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: zoom.get() * lift }, { scale: 1 - zoom.get() * (1 - scale) }],
  }));
  const stripStyle = useAnimatedStyle(() => ({ transform: [{ translateX: -at.get() * pitch + drag.get() }] }));

  return {
    index,
    pitch,
    scale,
    zoom,
    zoomed,
    setZoom,
    tap,
    turnBy,
    release,
    gesture,
    zoomStyle,
    stripStyle,
  };
}
