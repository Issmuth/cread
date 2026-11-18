/**
 * `Faceout`: a book seen from the front (`.faceout`, `.faceout img`, `::before`, `::after`, `.mark` in
 * design/app.css) (13.5).
 *
 * The real cover, 132 pt high (122 pt in a `.home` Niche) at its own aspect ratio, with 2/3/3/2 pt
 * corners; behind it an 8 pt striped page block 6 pt to its right from 2 pt below its top, and,
 * while the User is reading it, the bookmark tab showing round(100 × p / P) %; over it the hinge
 * groove and cloth sheen gradients on `--grain` with the inset edge. 2 pt before it and 10 pt after it
 * (none in a Covers plank). A Faceout with `onPress` is a link that lifts 5 pt while pressed.
 *
 * `filter: drop-shadow(6px 0 5px rgba(0,0,0,.55))` has no token (the generator reads `box-shadow`
 * only) and React Native has no drop-shadow filter on iOS: the same shadow is cast by the cover, the
 * page block and the tab, the three shapes the filter outlines.
 */
import { memo, useMemo, type ComponentRef } from 'react';
import { Image, Pressable, StyleSheet, View, type BoxShadowValue, type ImageSourcePropType } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { backgroundStyle } from '@/components/controls/background';
import { useSpookyTouch } from '@/components/spooky/spookyEffects';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import type { GradientToken } from '@/theme/types';

import { bundledImageSize } from './bundledImageSize';
import { CssLayerSvg } from './CssLayerSvg';
import { useNiche, useNicheItem } from './nicheContext';
import { bookmarkPercent } from './nicheGeometry';
import { Surface } from './Surface';
import { LIFT_EASE, LIFT_MS, usePressTween } from './usePressTween';

/** `.faceout { filter: drop-shadow(6px 0 5px rgba(0,0,0,.55)) }` (app.css:776). */
const DROP: readonly BoxShadowValue[] = [{ offsetX: 6, offsetY: 0, blurRadius: 5, color: 'rgba(0,0,0,0.55)' }];
const NO_BACKGROUND: GradientToken = [];

export interface FaceoutProps {
  readonly source: ImageSourcePropType;
  /** Width ÷ height of the cover; read from the bundled image when absent. */
  readonly aspect?: number;
  /** Where the User is in the book, when they are reading it. */
  readonly progress?: { readonly page: number; readonly pages: number };
  readonly onPress?: () => void;
  /** The cover's alternative text, e.g. "Crime and Punishment, 26 percent read". */
  readonly accessibilityLabel: string;
  readonly testID?: string;
}

function aspectOf(source: ImageSourcePropType): number | undefined {
  const px = bundledImageSize(source);
  return px === undefined ? undefined : px.width / px.height;
}

export const Faceout = memo(function Faceout({ source, aspect, progress, onPress, accessibilityLabel, testID }: FaceoutProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const niche = useNiche();
  const onLayout = useNicheItem();
  const { progress: lift, onPressIn, onPressOut } = usePressTween(LIFT_MS, LIFT_EASE, onPress !== undefined);
  const h = niche?.variant === 'home' ? s.nicheHomeFaceoutImgHeight : s.faceoutImgHeight;
  const w = h * (aspect ?? aspectOf(source) ?? 2 / 3);
  const covers = niche?.covers === true;
  const rise = s.faceoutActiveTranslateY;
  // After dark a touched book may raise dust or let out hatchlings (67.12).
  const spooky = useSpookyTouch<ComponentRef<typeof View>>('book');
  const motion = useAnimatedStyle(() => ({ transform: [{ translateY: rise * lift.value }] }));

  const look = useMemo(() => {
    const corners = {
      tl: s.faceoutImgBorderTopLeftRadius,
      tr: s.faceoutImgBorderTopRightRadius,
      br: s.faceoutImgBorderBottomRightRadius,
      bl: s.faceoutImgBorderBottomLeftRadius,
    };
    return {
      corners,
      radius: { borderTopLeftRadius: corners.tl, borderTopRightRadius: corners.tr, borderBottomRightRadius: corners.br, borderBottomLeftRadius: corners.bl },
      pages: { tl: s.faceoutBeforeBorderTopLeftRadius, tr: s.faceoutBeforeBorderTopRightRadius, br: s.faceoutBeforeBorderBottomRightRadius, bl: s.faceoutBeforeBorderBottomLeftRadius },
      mark: {
        ...backgroundStyle(tokens.gradient.faceoutMark),
        top: s.faceoutMarkTop,
        right: s.faceoutMarkRight,
        minWidth: s.faceoutMarkMinWidth,
        height: s.faceoutMarkHeight,
        paddingHorizontal: s.faceoutMarkPaddingHorizontal,
        borderTopLeftRadius: s.faceoutMarkBorderTopLeftRadius,
        borderTopRightRadius: s.faceoutMarkBorderTopRightRadius,
        boxShadow: [...DROP, ...tokens.shadow.faceoutMark],
      },
    };
  }, [s, tokens]);

  const mark = progress === undefined ? null : `${bookmarkPercent(progress.page, progress.pages)}%`;
  const margin = covers
    ? { marginLeft: s.bookcaseFullNicheCoversFaceoutMargin, marginRight: s.bookcaseFullNicheCoversFaceoutMargin }
    : { marginLeft: s.faceoutMarginLeft, marginRight: s.faceoutMarginRight };

  return (
    <Pressable
      ref={spooky.ref}
      onTouchStart={spooky.onTouchStart}
      testID={testID}
      onLayout={onLayout}
      disabled={onPress === undefined}
      accessibilityRole={onPress === undefined ? 'image' : 'link'}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={[styles.faceout, margin]}
    >
      <Animated.View style={[{ width: w, height: h }, motion]}>
        <Surface
          radii={look.pages}
          background={NO_BACKGROUND}
          shadow={tokens.shadow.faceoutBefore}
          under={<CssLayerSvg layers={tokens.gradient.faceoutBefore} width={s.faceoutBeforeWidth} height={h - s.faceoutBeforeTop} />}
          style={[styles.abs, { top: s.faceoutBeforeTop, bottom: s.faceoutBeforeBottom, right: s.faceoutBeforeRight, width: s.faceoutBeforeWidth, boxShadow: [...DROP] }]}
        />
        {mark === null ? null : (
          <View testID="faceout-mark" style={[styles.abs, styles.mark, look.mark]}>
            <ThemedText textStyle="faceoutMark" colour="faceoutMarkColor" numberOfLines={1} style={styles.markText}>
              {mark}
            </ThemedText>
          </View>
        )}
        {/* a bundled cover brings the file's width and height, which outrank absoluteFill: sized outright */}
        <Image source={source} style={[styles.abs, { left: 0, top: 0, width: w, height: h }, look.radius, { boxShadow: [...DROP] }]} />
        <Surface
          radii={look.corners}
          background={NO_BACKGROUND}
          texture="grain"
          shadow={tokens.shadow.faceoutAfter}
          under={<CssLayerSvg layers={tokens.gradient.faceoutAfter} width={w} height={h} />}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // .faceout { flex: none; position: relative; line-height: 0 }
  faceout: { flexGrow: 0, flexShrink: 0 },
  abs: { position: 'absolute' },
  mark: { alignItems: 'center' },
  markText: { textAlign: 'center' },
});
