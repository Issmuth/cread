/**
 * `LoadingTray`: what a section shows while its data loads (74.8), in place of a flat block. The
 * section's frame is pressed into the paper like the search field (`.search`'s deboss), an engraved
 * open book rests in the middle, and a soft band of light passes over it now and then, as a candle
 * carried past a shelf; the book brightens as the light reaches it. It stays still under the
 * Motion_Policy and leaves the page as soon as the data is in.
 */
import { memo, useEffect, useState } from 'react';
import { StyleSheet, type LayoutChangeEvent } from 'react-native';
import Animated, { cancelAnimation, Easing, useAnimatedStyle, useSharedValue, withDelay, withRepeat, withTiming } from 'react-native-reanimated';

import { ShadowView } from '@/components/controls/InsetShadow';
import { Icon } from '@/components/vector';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTokens } from '@/theme/ThemeProvider';
import type { ColourKey } from '@/theme/tokens';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

/** One pass of the light, then a rest before the next. */
const PASS_MS = 1400;
const REST_MS = 500;
/** The band of light, as a share of the tray's width. */
const BAND_SHARE = 0.45;
/** The light passing over: a warm white at its centre, nothing at its edges. */
const BAND = 'linear-gradient(90deg, rgba(255,244,222,0) 0%, rgba(255,244,222,0.16) 50%, rgba(255,244,222,0) 100%)';
/** The book at rest and in the light. */
const BOOK_DIM = 0.35;
const BOOK_LIT = 0.7;
/** Below this height the tray holds only the deboss and the light, not the book. */
const BOOK_MIN_HEIGHT = 56;

export interface LoadingTrayProps {
  readonly height: number;
  /** The tray's colour token: `paperHi` on paper, `coal` on the dark screens. */
  readonly colour?: ColourKey;
  /** The book's colour token, to read on the tray. */
  readonly ink?: ColourKey;
  readonly testID?: string;
}

export const LoadingTray = memo(function LoadingTray({ height, colour = 'paperHi', ink = 'ink2', testID }: LoadingTrayProps) {
  const { colour: c, size, shadow } = useTokens();
  const calm = useMotionPolicy();
  const [width, setWidth] = useState(0);
  const pass = useSharedValue(0);

  useEffect(() => {
    if (calm) return;
    pass.set(withRepeat(withDelay(REST_MS, withTiming(1, { duration: PASS_MS, easing: Easing.inOut(Easing.quad) })), -1, false));
    return () => cancelAnimation(pass);
  }, [calm, pass]);

  const band = width * BAND_SHARE;
  const light = useAnimatedStyle(() => ({ transform: [{ translateX: -band + pass.get() * (width + band) }] }));
  // brightest as the band's centre crosses the middle of the tray
  const book = useAnimatedStyle(() => ({ opacity: BOOK_DIM + (BOOK_LIT - BOOK_DIM) * Math.sin(pass.get() * Math.PI) }));
  const onLayout = (e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width);

  return (
    <ShadowView
      testID={testID}
      accessibilityState={{ busy: true }}
      onLayout={onLayout}
      style={[styles.tray, { height, borderRadius: size.searchBorderRadius, backgroundColor: c[colour], boxShadow: shadow.search }]}
    >
      {height >= BOOK_MIN_HEIGHT ? (
        <Animated.View {...HIDDEN_FROM_SCREEN_READERS} style={calm ? { opacity: BOOK_DIM } : book}>
          <Icon name="book-open" size={size.rmActsIconFontSize} colour={ink} />
        </Animated.View>
      ) : null}
      {!calm && width > 0 ? (
        <Animated.View {...HIDDEN_FROM_SCREEN_READERS} pointerEvents="none" style={[styles.band, { width: band, backgroundImage: BAND }, light]} />
      ) : null}
    </ShadowView>
  );
});

const styles = StyleSheet.create({
  tray: { overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
  band: { position: 'absolute', top: 0, bottom: 0, left: 0 },
});
