/**
 * The track and thumb of a toggle row (`.tog i`, app.css:400-403) and a switch (`.switch i`,
 * 209-213), Day_Theme look, with the Spooky_Theme overrides (spooky.css:139-146).
 *
 * The thumb slides over 0.2 s on `cubic-bezier(.3,1.4,.5,1)`; the track and thumb colours change over
 * 0.2 s by fading the checked layer in (71.6). Under the Motion_Policy the change is instant. Under
 * the Spooky_Theme the track clips its thumb (`overflow: hidden`) and the thumb is an eye
 * (`EyeThumb`, 68.2).
 */
import { memo, useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedRef, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

import { useTheme } from '@/theme/ThemeProvider';
import { useMotionPolicy } from '@/theme/useMotionPolicy';

import { backgroundStyle } from './background';
import { EyeThumb } from './EyeThumb';
import { AnimatedShadowView } from './InsetShadow';
import { trackLook, type TrackKind } from './trackLook';
import { CSS_EASE } from './usePressFeedback';

/** `transition: transform .2s cubic-bezier(.3,1.4,.5,1), background .2s`. */
const TOGGLE_MS = 200;
const THUMB_EASE = Easing.bezier(0.3, 1.4, 0.5, 1);

export interface ToggleTrackProps {
  readonly kind: TrackKind;
  readonly checked: boolean;
}

export const ToggleTrack = memo(function ToggleTrack({ kind, checked }: ToggleTrackProps) {
  const { name: theme, tokens } = useTheme();
  const calm = useMotionPolicy();
  const look = trackLook(tokens, theme, kind);
  const trackRef = useAnimatedRef<View>();
  const slide = useSharedValue(checked ? 1 : 0);
  const fade = useSharedValue(checked ? 1 : 0);

  useEffect(() => {
    const duration = calm ? 0 : TOGGLE_MS;
    slide.set(withTiming(checked ? 1 : 0, { duration, easing: THUMB_EASE }));
    fade.set(withTiming(checked ? 1 : 0, { duration, easing: CSS_EASE }));
  }, [checked, calm, slide, fade]);

  const thumbMove = useAnimatedStyle(() => ({ transform: [{ translateX: slide.value * look.travel }] }));
  const onLayer = useAnimatedStyle(() => ({ opacity: fade.value }));
  const offLayer = useAnimatedStyle(() => ({ opacity: 1 - fade.value }));
  const eye = theme === 'spooky';
  const round = { borderRadius: look.radius };
  const thumbBox = { top: look.inset, left: look.inset, width: look.thumb, height: look.thumb };
  const thumbRound = { borderRadius: look.thumb / 2 };

  const thumb = (
    <Animated.View style={[styles.thumb, thumbBox, thumbMove]}>
      {eye ? (
        <EyeThumb look={look} checked={checked} fade={fade} trackRef={trackRef} />
      ) : (
        <>
          <Animated.View
            style={[StyleSheet.absoluteFill, thumbRound, backgroundStyle(look.off.thumbFill), look.off.thumb, offLayer]}
          />
          <Animated.View
            style={[StyleSheet.absoluteFill, thumbRound, backgroundStyle(look.on.thumbFill), look.on.thumb, onLayer]}
          />
        </>
      )}
    </Animated.View>
  );

  return (
    <Animated.View ref={trackRef} collapsable={false} style={[styles.track, { width: look.width, height: look.height }, round]}>
      <AnimatedShadowView style={[StyleSheet.absoluteFill, round, look.off.track, offLayer]} />
      <AnimatedShadowView style={[StyleSheet.absoluteFill, round, look.on.track, onLayer]} />
      {/* .spooky :is(.tog,.switch,.spook) i { overflow: hidden }, clipping the thumb but not the track's own glow */}
      {eye ? <View style={[StyleSheet.absoluteFill, round, styles.clip]}>{thumb}</View> : thumb}
    </Animated.View>
  );
});

const styles = StyleSheet.create({
  // flex: none; position: relative
  track: { flexGrow: 0, flexShrink: 0, position: 'relative' },
  // ::after { position: absolute }
  thumb: { position: 'absolute' },
  clip: { overflow: 'hidden' },
});
