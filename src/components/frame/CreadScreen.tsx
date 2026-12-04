/**
 * `CreadScreen`: the `.phone` / `.screen` frame every screen draws in (Requirement 19).
 *
 * Layers, bottom to top, in the Prototype's stacking order:
 * 1. `PaperBackground`: `paper` under the `--tex` tile, or `coal` on the `.phone.dark` screens, plus
 *    the Spooky_Theme vignette; fixed, edge to edge behind both system bars (19.1, 2.7, 8.5).
 * 2. `webs`: the Spooky_Layer's `.webs` slot, behind the content, never taking touches. A screen
 *    that names itself in `spooky` gets its Spooky_Layer here and in `haunt` (Requirement 66). The
 *    Reader_Screen, whose pages are cards over a dark backdrop, draws it over the content instead
 *    (`websAbove`), as it lay over the bare page.
 * 3. The content: a scroll area with no scroll indicator over the whole screen, padded per
 *    `frameMetrics` so it starts and ends clear of the status bar and the navigation bar (19.3, 19.4,
 *    19.7, 19.8), or a fixed view on the Reader_Screen and Aids_Screen.
 * 4. `StatusFade` (`.status`, z 6) on every screen but the Reader_Screen and Aids_Screen (19.2); in the
 *    Spooky_Theme it shows as the content scrolls under it.
 * 5. `bar`: the Tab_Bar or the message composer (`.tabs`, `.composer`, z 7) (19.9).
 * 6. `haunt`: the Spooky_Layer's `.haunt` slot (z 9), in front of everything, never taking touches.
 * 7. The sheet layer: every Bottom_Sheet declared in the screen, over all of it (`sheetPortal`).
 * The paper, the webs and the haunt run edge to edge, under both system bars, as the content does.
 *
 * A new frame arrives in stages (`useArrival`): its paper, bars and Tab_Bar in the first commit, so
 * the navigation's transition starts at once; its contents in a transition just after, fading in;
 * and the Spooky_Layer once they are in. Its contents read the screen's focus as a deferred value
 * (`screenFocus`), so leaving a screen does not hold up the next one.
 *
 * The root view reports touches to the Spooky_Layer through a Gesture Handler observer that never
 * claims them, so every press still reaches its control (67.16).
 *
 * The screen publishes the colours under the status bar and the navigation bar (2.6, 2.10): its
 * background colour unless `bars` names another (the Aids_Screen's page preview); the
 * Reader_Screen hides the status bar (37.1). Icons inherit `.phone { color }`.
 */
import { useIsFocused } from 'expo-router';
import { memo, useDeferredValue, useState, type ComponentRef, type ReactNode, type RefObject } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewProps, type StyleProp, type ViewStyle } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { createSheetLayerStore, SheetLayer, SheetLayerProvider } from '@/components/sheets/sheetPortal';
import { OfflineStamp } from '@/components/states/OfflineStamp';
import { SpookyTouchObserver, useSpookyLayer } from '@/components/spooky';
import { IconStyleProvider } from '@/components/vector';
import type { SpookyScreenId } from '@/engines/spookyScene';
import { GuideScope } from '@/guide/GuideTarget';
import type { TourId } from '@/guide/tours';
import { useTourTrigger } from '@/guide/useTourTrigger';
import type { BarRequest } from '@/theme/systemBars';
import { useTokens } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';
import { useSystemBars } from '@/theme/useSystemBars';

import { frameMetrics, type FrameLayout } from './frameLayout';
import { FrameLiquidScope, useFrameLiquid } from './frameLiquid';
import { PaperBackground } from './PaperBackground';
import { StatusFade } from './StatusFade';
import { ScreenFocusProvider } from './screenFocus';
import { useArrival } from './useArrival';
import { useFrameKeyboard } from './useFrameKeyboard';
import { useFrameRefresh } from './useFrameRefresh';

/** `.haunt { z-index: 9 }` in spooky.css. */
export const HAUNT_Z = 9;

/** The Reader_Screen's paper, which follows the reading aids (37.1). */
export interface FramePaper {
  readonly colour: string;
  readonly texture: boolean;
}

export type FrameScrollProps = Omit<
  ScrollViewProps,
  'style' | 'contentContainerStyle' | 'showsVerticalScrollIndicator' | 'showsHorizontalScrollIndicator' | 'children'
>;

export interface CreadScreenProps {
  readonly layout?: FrameLayout;
  /** One of the `.phone.dark` screens: Lapsed, Reader_Menu, Checkpoint and Chapter_Done (19.1). */
  readonly dark?: boolean;
  /** Overrides the background (the Reader_Screen's reading-aid paper). */
  readonly paper?: FramePaper;
  /** Overrides the colours published for the system bars. */
  readonly bars?: Partial<BarRequest>;
  /** The Prototype screen id (`.shot` id) whose Spooky_Layer this frame draws in the Spooky_Theme. */
  readonly spooky?: SpookyScreenId;
  /**
   * The screen's Guide tour (`src/guide/tours.ts`): its `GuideTarget`s register under it, and the tour
   * starts once the frame has settled while focused. Leave it out while the tour should not run.
   */
  readonly guide?: TourId;
  /** The `.webs` layer, drawn behind the content (overrides the Spooky_Layer's). */
  readonly webs?: ReactNode;
  /** Draws the `.webs` layer over the content, under the bar and the haunt. */
  readonly websAbove?: boolean;
  /** The `.haunt` layer, drawn in front of everything. */
  readonly haunt?: ReactNode;
  /** The `<TabBar />` or the message composer. */
  readonly bar?: ReactNode;
  /** Extra style for the scroll content (or the fixed content view). */
  readonly contentStyle?: StyleProp<ViewStyle>;
  readonly scrollRef?: RefObject<ComponentRef<typeof ScrollView> | null>;
  readonly scrollProps?: FrameScrollProps;
  /** Pull-to-refresh asks the server again for what the screen shows (lists of the reader's data). */
  readonly refreshable?: boolean;
  readonly testID?: string;
  readonly children?: ReactNode;
}

export const CreadScreen = memo(function CreadScreen({
  layout = 'screen',
  dark = false,
  paper,
  bars,
  spooky,
  guide,
  webs: websSlot,
  websAbove = false,
  haunt: hauntSlot,
  bar,
  contentStyle,
  scrollRef,
  scrollProps,
  refreshable = false,
  testID,
  children,
}: CreadScreenProps) {
  const tokens = useTokens();
  const insets = useSafeAreaInsets();
  const metrics = frameMetrics(layout, tokens.size, insets);
  const [sheets] = useState(createSheetLayerStore);
  // Liquid_Element seeds and viewport, and the eyes' touch point (68.2, 70.5)
  const liquid = useFrameLiquid(scrollProps);
  const calm = useMotionPolicy();
  // the screen's focus for its contents, deferred so they catch up after a navigation has drawn (`screenFocus`)
  const focused = useDeferredValue(useIsFocused());
  // the frame first, then the contents, then the spooky decorations (`useArrival`)
  const arrival = useArrival(calm);
  const spookyLayer = useSpookyLayer(arrival.settled ? spooky : undefined, focused);
  const webs = websSlot !== undefined ? websSlot : spookyLayer.webs;
  const haunt = hauntSlot !== undefined ? hauntSlot : spookyLayer.haunt;
  const background = paper ?? {
    colour: dark ? tokens.colour.phoneDarkBackground : tokens.colour.phoneBackground,
    texture: !dark,
  };

  useSystemBars({
    top: bars?.top ?? background.colour,
    bottom: bars?.bottom ?? background.colour,
    statusHidden: bars?.statusHidden ?? layout === 'reader',
  });

  const area = { top: metrics.area.top, bottom: metrics.area.bottom };
  // the scroll area ends above the keyboard, and the chat's composer rises with it
  const refreshControl = useFrameRefresh(refreshable && metrics.scrolls, metrics.padding.top);
  const keyboard = useFrameKeyboard(calm, insets.bottom, area.top, { ref: scrollRef, onLayout: scrollProps?.onLayout });
  const scrollArea = { top: area.top, bottom: area.bottom + keyboard.lift };
  // the Guide's tour: it starts once the frame has settled while focused, and scrolls this frame to a tip below the fold
  useTourTrigger(guide, focused && arrival.settled, {
    ref: keyboard.ref,
    clearTop: metrics.padding.top,
    clearBottom: metrics.padding.bottom,
    calm,
  });
  const barLift = layout === 'chat' ? keyboard.lift : 0;
  const padding = {
    paddingTop: metrics.padding.top,
    paddingBottom: metrics.padding.bottom,
    paddingHorizontal: metrics.padding.horizontal,
  };

  return (
    <ScreenFocusProvider value={focused}>
      {/* only the focused frame's targets count: a tab preloaded or kept in the history has its own copies */}
      <GuideScope value={focused ? guide : undefined}>
        <SheetLayerProvider value={sheets}>
          <SpookyTouchObserver testID={testID} style={styles.root} onTouch={spookyLayer.onTouch}>
            <PaperBackground colour={background.colour} texture={background.texture} />
            {webs !== undefined && !websAbove ? (
              <Animated.View testID="frame-webs" pointerEvents="none" style={[styles.webs, area, arrival.decorStyle]}>
                {webs}
              </Animated.View>
            ) : null}
            <IconStyleProvider colour={dark ? 'phoneDarkColor' : 'phoneColor'}>
              <Animated.View pointerEvents="box-none" style={[StyleSheet.absoluteFill, arrival.contentsStyle]}>
                {metrics.scrolls ? (
                  <ScrollView
                    {...scrollProps}
                    refreshControl={refreshControl}
                    {...liquid.scroll}
                    ref={keyboard.ref}
                    onLayout={keyboard.onLayout}
                    testID="frame-scroll"
                    style={[styles.area, scrollArea]}
                    contentContainerStyle={[styles.content, padding, contentStyle]}
                    // a tap on a search result or button with the keyboard up acts at once, not only closes it
                    keyboardShouldPersistTaps="handled"
                    contentInsetAdjustmentBehavior="never"
                    automaticallyAdjustContentInsets={false}
                    showsVerticalScrollIndicator={false}
                    showsHorizontalScrollIndicator={false}
                  >
                    <FrameLiquidScope viewport={liquid.viewport}>{arrival.contents ? children : null}</FrameLiquidScope>
                  </ScrollView>
                ) : (
                  <View testID="frame-fixed" onTouchStart={liquid.onTouchStart} style={[StyleSheet.absoluteFill, padding, contentStyle]}>
                    <FrameLiquidScope viewport={liquid.viewport}>{arrival.contents ? children : null}</FrameLiquidScope>
                  </View>
                )}
              </Animated.View>
              {webs !== undefined && websAbove ? (
                <View testID="frame-webs" pointerEvents="none" style={[styles.webs, area]}>
                  {webs}
                </View>
              ) : null}
              {metrics.statusFade ? <StatusFade dark={dark} scrolled={liquid.viewport} /> : null}
              {bar !== undefined ? (
                <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { transform: [{ translateY: -barLift }] }]}>
                  {bar}
                </View>
              ) : null}
            </IconStyleProvider>
            {/* no connection: what shows is the phone's kept copy, stamped just above the bar where no title
                sits (the reader stays clear for the page) */}
            {layout !== 'reader' ? <OfflineStamp bottom={metrics.padding.bottom - OFFLINE_STAMP_GAP} /> : null}
            {haunt !== undefined ? (
              <View testID="frame-haunt" pointerEvents="none" style={[styles.haunt, area]}>
                {haunt}
              </View>
            ) : null}
            <SheetLayer store={sheets} />
          </SpookyTouchObserver>
        </SheetLayerProvider>
      </GuideScope>
    </ScreenFocusProvider>
  );
});

/** How far the offline stamp sits into the content's bottom padding, toward the bar. */
const OFFLINE_STAMP_GAP = 8;

const styles = StyleSheet.create({
  // .phone { overflow: clip }
  root: { flex: 1, overflow: 'hidden' },
  // .webs { position: absolute; inset: 0; overflow: hidden }
  webs: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden', zIndex: 0 },
  // .screen { position: absolute; inset: 0 }: the content is at least the frame's height, so a
  // `margin-top: auto` footer (`.ob`, `.rm`, `.cp` are flex columns) reaches the bottom padding.
  content: { flexGrow: 1 },
  area: { position: 'absolute', left: 0, right: 0 },
  // .haunt { position: absolute; inset: 0; z-index: 9; overflow: hidden }
  haunt: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, overflow: 'hidden', zIndex: HAUNT_Z },
});
