/**
 * `Niche`: the debossed recess a shelf's books stand in (`.niche`, `.niche.short`, `.niche.home`,
 * `.bookcase .niche:not(:first-child)`, `.bookcase.full .niche`, `.niche.covers` in design/app.css)
 * (13.1, 13.2, 13.9).
 *
 * A 6 pt `coal-rim` border on the top and sides, the `pit` background darkening to black over its
 * lowest 14 pt (drawn in SVG: React Native cannot place a stop at `calc(100% - 14px)`), the inset top
 * shadow, and one bottom-aligned row 3 pt apart.
 *
 * `mode`:
 * - `scroll` (default): the row scrolls sideways when it is wider than the Niche, settles where an
 *   object starts 14 pt inside the rim or at an end, and shows a 40 pt shade at an end while more
 *   than 12 pt hides beyond it, fading over 0.2 s (instantly under the Motion_Policy).
 * - `fixed`: a Shelf_Screen plank in Spines view, filled by the Shelf_Layout: no scroll, no shade.
 * - `covers`: a Shelf_Screen plank in Covers view (`.home` height, 6 pt padding, `space-around`).
 *
 * The Spooky_Theme plaster wall, oak plank and bookend (68.4, 68.5) are task 8.5: the token overrides
 * already apply here, and `ended` is the seam that straightens a leaning Spine beside the bookend.
 */
import { memo, useEffect, useMemo, useState, type ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { backgroundStyle } from '@/components/controls/background';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTokens } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { CssLayerSvg } from './CssLayerSvg';
import { NicheContext, type NicheContextValue, type NicheVariant } from './nicheContext';
import { scrollRowEnds } from './nicheGeometry';
import { Surface } from './Surface';
import { useNicheScroll } from './useNicheScroll';

export type NicheMode = 'scroll' | 'fixed' | 'covers';

export interface NicheProps {
  readonly variant?: NicheVariant;
  readonly mode?: NicheMode;
  /** Follows a Ledge in the same bookcase: square top corners. */
  readonly joined?: boolean;
  /** Ended by the Spooky_Theme bookend (68.5, task 8.5). */
  readonly ended?: boolean;
  /** Announced as a group, as `role="group" aria-label` on the Their_Shelf Niches. */
  readonly accessibilityLabel?: string;
  readonly children?: ReactNode;
  readonly testID?: string;
}

/** `.niche::before` / `::after { transition: opacity .2s }`. */
const SHADE_MS = 200;

function Shade({ side, on, style }: { side: 'less' | 'more'; on: boolean; style: ViewStyle }) {
  const calm = useMotionPolicy();
  const opacity = useSharedValue(on ? 1 : 0);
  useEffect(() => {
    opacity.set(withTiming(on ? 1 : 0, { duration: calm ? 0 : SHADE_MS }));
  }, [on, calm, opacity]);
  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      {...HIDDEN_FROM_SCREEN_READERS}
      testID={`niche-shade-${side}`}
      pointerEvents="none"
      style={[styles.shade, style, side === 'less' ? styles.left : styles.right, fade]}
    />
  );
}

export const Niche = memo(function Niche({
  variant: variantProp = 'tall',
  mode = 'scroll',
  joined = false,
  ended = false,
  accessibilityLabel,
  children,
  testID,
}: NicheProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const variant: NicheVariant = mode === 'covers' ? 'home' : variantProp;
  const scrolls = mode === 'scroll';
  const scroll = useNicheScroll(s.nichePaddingHorizontal);
  const [width, setWidth] = useState(0);

  const height = variant === 'home' ? s.nicheHomeHeight : variant === 'short' ? s.nicheShortHeight : s.nicheHeight;
  const innerHeight = height - s.nicheBorderTopWidth - s.nicheBorderBottomWidth;
  const innerWidth = Math.max(0, width - s.nicheBorderLeftWidth - s.nicheBorderRightWidth);

  const context = useMemo<NicheContextValue>(
    () => ({ variant, covers: mode === 'covers', ended, registry: scrolls ? scroll.registry : null }),
    [variant, mode, ended, scrolls, scroll.registry],
  );

  const look = useMemo(() => {
    const top = joined ? 0 : s.nicheBorderTopLeftRadius;
    return {
      radii: { tl: top, tr: joined ? 0 : s.nicheBorderTopRightRadius, br: s.nicheBorderBottomRightRadius, bl: s.nicheBorderBottomLeftRadius },
      border: { top: s.nicheBorderTopWidth, right: s.nicheBorderRightWidth, bottom: s.nicheBorderBottomWidth, left: s.nicheBorderLeftWidth },
      // The layers `backgroundStyle` cannot place: stops at `calc()` positions.
      floor: tokens.gradient.niche.filter((l) => l.kind === 'linear' && l.stops.some((st) => st.positions.some((p) => p.includes('calc(')))),
      ends: scrollRowEnds(s),
      shadeLess: { width: s.nicheBeforeWidth, ...backgroundStyle(tokens.gradient.nicheBefore) },
      shadeMore: { width: s.nicheAfterWidth, ...backgroundStyle(tokens.gradient.nicheAfter) },
    };
  }, [joined, s, tokens]);

  const row: ViewStyle[] = [styles.row, { gap: s.nicheGap, height: innerHeight }];
  let content: ReactNode;
  if (scrolls) {
    content = (
      <>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          snapToOffsets={scroll.offsets.length > 0 ? [...scroll.offsets] : undefined}
          decelerationRate="fast"
          scrollEventThrottle={16}
          onLayout={scroll.onLayout}
          onContentSizeChange={scroll.onContentSizeChange}
          onScroll={scroll.onScroll}
          contentContainerStyle={[...row, { paddingLeft: look.ends.start, paddingRight: look.ends.end }]}
          testID={testID === undefined ? undefined : `${testID}-scroll`}
        >
          {children}
        </ScrollView>
        <Shade side="less" on={scroll.shades.less} style={look.shadeLess} />
        <Shade side="more" on={scroll.shades.more} style={look.shadeMore} />
      </>
    );
  } else if (mode === 'covers') {
    content = <View style={[...row, styles.covers, { paddingHorizontal: s.bookcaseFullNicheCoversPaddingHorizontal }]}>{children}</View>;
  } else {
    content = <View style={[...row, { paddingHorizontal: s.nichePaddingHorizontal }]}>{children}</View>;
  }

  return (
    <NicheContext.Provider value={context}>
      <Surface
        testID={testID}
        radii={look.radii}
        border={look.border}
        borderColour={tokens.colour.nicheBorderColor}
        background={tokens.gradient.niche}
        shadow={tokens.shadow.niche}
        style={{ height }}
        viewProps={{
          onLayout: (e) => setWidth(e.nativeEvent.layout.width),
          accessibilityLabel,
          role: accessibilityLabel === undefined ? undefined : 'group',
        }}
        under={look.floor.length > 0 ? <CssLayerSvg layers={look.floor} width={innerWidth} height={innerHeight} /> : null}
      >
        {content}
      </Surface>
    </NicheContext.Provider>
  );
});

const styles = StyleSheet.create({
  // .niche { display: flex; align-items: flex-end }
  row: { flexDirection: 'row', alignItems: 'flex-end' },
  covers: { justifyContent: 'space-around' },
  // .niche::before, ::after { position: sticky; z-index: 2; align-self: stretch }
  shade: { position: 'absolute', top: 0, bottom: 0, zIndex: 2 },
  left: { left: 0 },
  right: { right: 0 },
});
