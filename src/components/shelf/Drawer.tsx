/**
 * `Drawer`: one drawer of the catalogue cabinet (`.drawer`, `::before`, `.lab`, `.lab::before`/`::after`,
 * `.pull`, `.drawer:active` in design/app.css) (13.8, 13.10).
 *
 * 90 pt high, 5 pt corners, `--wood` over its gradient with the bevel shadows and a bevelled inner
 * panel inset 6 pt. Centred, 11 pt apart: the brass-framed label holder (3 pt frame, 4 × 10 pt padding,
 * the name in the typed font, bold, 11 pt, capitals, 0.04 em apart, a 6 pt rivet 4 pt clear of the
 * frame on each side) above the 46 × 17 pt cup pull. While pressed the drawer scales to 1.01 about its
 * centre over 0.16 s and back over 0.16 s; only its transform changes (71.6).
 *
 * Two approximations of what React Native cannot draw: the frame's `border-image` gradient is
 * painted as a background under the label (its colour then varies across the 3 pt like the image's
 * edge does), and the pull's elliptical top corners (`23px / 15px`) are a round 15 pt corner on a box
 * scaled 23⁄15 sideways, with the gradient angle corrected for the scale.
 */
import { memo, useMemo, type ComponentRef } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { backgroundStyle, splitShadow } from '@/components/controls/background';
import { ShadowView } from '@/components/controls/InsetShadow';
import { useSpookyTouch } from '@/components/spooky/spookyEffects';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import type { GradientToken, LinearLayer } from '@/theme/types';

import { Surface } from './Surface';
import { DRAWER_EASE, DRAWER_MS, usePressTween } from './usePressTween';

export interface DrawerProps {
  readonly label: string;
  readonly onPress: () => void;
  /** Defaults to the label. */
  readonly accessibilityLabel?: string;
  readonly testID?: string;
}

/** CSS angle that, drawn on a box then scaled `sx` sideways, gives `angle` on the scaled box. */
export function preScaleAngle(angle: number, sx: number): number {
  const a = (angle * Math.PI) / 180;
  return (Math.atan2(sx * Math.sin(a), Math.cos(a)) * 180) / Math.PI;
}

export const Drawer = memo(function Drawer({ label, onPress, accessibilityLabel, testID }: DrawerProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const { progress, onPressIn, onPressOut } = usePressTween(DRAWER_MS, DRAWER_EASE);
  const scaleTo = s.drawerActiveScale;
  const press = useAnimatedStyle(() => ({ transform: [{ scale: 1 + (scaleTo - 1) * progress.value }] }));
  // After dark a touched drawer may pour out hatchlings (67.11).
  const spooky = useSpookyTouch<ComponentRef<typeof View>>('drawer');

  const look = useMemo(() => {
    const lab = splitShadow(tokens.shadow.drawerLab);
    const borderImage: GradientToken = tokens.gradient.drawerLabBorderImage.map((l) => ({ ...l, position: undefined }));
    // The pull: a round corner of the vertical radius, stretched to the horizontal one.
    const sx = s.drawerPullBorderTopLeftRadius / s.drawerPullBorderTopLeftRadiusY;
    const pullGradient: GradientToken = tokens.gradient.drawerPull.map((l) =>
      l.kind === 'linear' ? ({ ...l, angle: preScaleAngle(l.angle, sx) } satisfies LinearLayer) : l,
    );
    const rivet = { width: s.drawerLabBeforeWidth, height: s.drawerLabBeforeHeight, marginTop: s.drawerLabBeforeMarginTop, borderRadius: s.drawerLabBeforeWidth / 2 };
    return {
      frame: { ...backgroundStyle(borderImage), padding: s.drawerLabBorderWidth, boxShadow: [...lab.outer] },
      lab: { ...backgroundStyle(tokens.gradient.drawerLab), paddingVertical: s.drawerLabPaddingVertical, paddingHorizontal: s.drawerLabPaddingHorizontal, boxShadow: [...lab.inner] },
      rivetL: { ...rivet, ...backgroundStyle(tokens.gradient.drawerLabBefore), left: s.drawerLabBeforeLeft, boxShadow: [...tokens.shadow.drawerLabBefore] },
      rivetR: { ...rivet, ...backgroundStyle(tokens.gradient.drawerLabAfter), right: s.drawerLabAfterRight, boxShadow: [...tokens.shadow.drawerLabAfter] },
      pull: {
        ...backgroundStyle(pullGradient),
        width: s.drawerPullWidth / sx,
        height: s.drawerPullHeight,
        borderTopLeftRadius: s.drawerPullBorderTopLeftRadiusY,
        borderTopRightRadius: s.drawerPullBorderTopRightRadiusY,
        borderBottomLeftRadius: s.drawerPullBorderBottomLeftRadius / sx,
        borderBottomRightRadius: s.drawerPullBorderBottomRightRadius / sx,
        boxShadow: [...tokens.shadow.drawerPull],
        transform: [{ scaleX: sx }],
      },
      bevel: {
        top: s.drawerBeforeTop,
        right: s.drawerBeforeRight,
        bottom: s.drawerBeforeBottom,
        left: s.drawerBeforeLeft,
        borderRadius: s.drawerBeforeBorderRadius,
        boxShadow: [...tokens.shadow.drawerBefore],
      },
    };
  }, [tokens, s]);

  return (
    <Pressable
      ref={spooky.ref}
      onTouchStart={spooky.onTouchStart}
      testID={testID}
      accessibilityRole="link"
      accessibilityLabel={accessibilityLabel ?? label}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={styles.cell}
    >
      <Animated.View style={press}>
        <Surface
          radii={{ tl: s.drawerBorderRadius, tr: s.drawerBorderRadius, br: s.drawerBorderRadius, bl: s.drawerBorderRadius }}
          background={tokens.gradient.drawer}
          texture="wood"
          shadow={tokens.shadow.drawer}
          style={{ height: s.drawerHeight }}
          contentStyle={[styles.face, { gap: s.drawerGap }]}
        >
          <View {...HIDDEN_FROM_SCREEN_READERS} pointerEvents="none" style={[styles.abs, look.bevel]} />
          <View style={look.frame}>
            <ShadowView style={look.lab}>
              <View style={[styles.abs, styles.rivetY, look.rivetL]} />
              <ThemedText textStyle="drawerLab" colour="drawerLabColor" numberOfLines={1}>
                {label}
              </ThemedText>
              <View style={[styles.abs, styles.rivetY, look.rivetR]} />
            </ShadowView>
          </View>
          <ShadowView testID="drawer-pull" style={look.pull} />
        </Surface>
      </Animated.View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  cell: { flex: 1 },
  // .drawer { display: grid; justify-items: center; align-content: center }
  face: { alignItems: 'center', justifyContent: 'center' },
  abs: { position: 'absolute' },
  // .drawer .lab::before, ::after { top: 50% }
  rivetY: { top: '50%' },
});
