/**
 * The animated splash. The native splash (Android 12+ SplashScreen API, `expo-splash-screen` in
 * app.json) shows the logo at rest, centred on the paper colour. This overlay takes over in the same
 * place on the app's first render: once it has drawn the animation's first frame, which is that same
 * logo, it hides the native splash, then plays the book flip from `motion/cread-flip` once (an animated
 * WebP made by `motion/cread-flip/splash.js`, drawn with Skia on the UI thread). It fades out when the
 * animation has played (or was tapped away) and the app is ready (`useAppReady`).
 *
 * Fitting any screen: the background is a flat colour that fills the window, and the animation is
 * placed by the logo's centre (the window's centre, where Android puts the splash icon) at the logo's
 * native-splash size. A window too narrow for the open book scales the animation down to fit while the
 * book opens; the closed logo starts at the native size, so the hand-off never jumps.
 */
import { Canvas, Image as SkiaImage, useAnimatedImage, type SkImage } from '@shopify/react-native-skia';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, StyleSheet, useWindowDimensions } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useFrameCallback, useSharedValue, withTiming } from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { hideNativeSplash, markSplashGone, useAppReady } from './splash';

const FLIP = require('../../assets/splash/logo-flip.webp');

/** The native splash background (app.json `expo-splash-screen.backgroundColor`). */
export const SPLASH_BACKGROUND = '#d8c8b2';

/**
 * The animation's size in dp at the native splash logo's size (`imageWidth` 165 in app.json puts the
 * logo at 136 dp). Measured by `motion/cread-flip/splash.js` (splash/meta.json); the frame is centred
 * on the logo's centre. `bookLeft`: how far the open book reaches left of that centre.
 */
const FRAME = { width: 337.18, height: 273.51, bookLeft: 168.25 } as const;
/** Space kept between the open book and the window's edge. */
const EDGE = 8;
const FRAME_MS = 1000 / 30;
const FADE_MS = 380;
/** The native splash's exit fade (`holdSplash` sets it). */
const NATIVE_FADE_MS = 200;

export function SplashOverlay() {
  const appReady = useAppReady();
  const [played, setPlayed] = useState(false);
  const [gone, setGone] = useState(false);
  const { width } = useWindowDimensions();
  const flip = useAnimatedImage(FLIP, () => {
    // without the animation the overlay is just the paper; the app's readiness still ends it
    hideNativeSplash();
    setPlayed(true);
  });

  const frame = useSharedValue<SkImage | null>(null);
  const shown = useSharedValue(0);
  /** -2: nothing drawn; -1: frame 0 held while the native splash fades; then the clock's start. */
  const startedAt = useSharedValue(-2);
  const go = useSharedValue(false);
  const fit = Math.min(1, (width / 2 - EDGE) / FRAME.bookLeft);
  const scale = useSharedValue(1);
  const opacity = useSharedValue(1);

  const firstFrameDrawn = useCallback(() => {
    // one frame later, so the Canvas has drawn the frame before the native splash goes; the book
    // starts moving only once the native splash has faded (NATIVE_FADE_MS), so none of it is hidden
    requestAnimationFrame(() => {
      hideNativeSplash();
      setTimeout(() => {
        go.set(true);
        scale.set(withTiming(fit, { duration: 450, easing: Easing.inOut(Easing.cubic) }));
      }, NATIVE_FADE_MS + 50);
    });
  }, [fit, go, scale]);

  const playback = useFrameCallback(({ timestamp }) => {
    'worklet';
    if (flip === null) return;
    if (startedAt.value === -2) {
      startedAt.value = -1;
      shown.value = 0;
      frame.value = flip.getCurrentFrame();
      scheduleOnRN(firstFrameDrawn);
      return;
    }
    if (startedAt.value === -1) {
      if (!go.value) return;
      startedAt.value = timestamp;
    }
    const last = flip.getFrameCount() - 1;
    const due = Math.min(last, Math.floor((timestamp - startedAt.value) / FRAME_MS));
    if (due <= shown.value) return;
    // a late frame skips ahead rather than slowing the animation down
    while (shown.value < due) {
      // -1 (kFinished) means the frame just decoded is the last one, not that nothing was decoded
      if (flip.decodeNextFrame() < 0) {
        shown.value = last;
        break;
      }
      shown.value += 1;
    }
    const old = frame.value;
    frame.value = flip.getCurrentFrame();
    old?.dispose();
    if (shown.value >= last) scheduleOnRN(setPlayed, true);
  }, false);

  useEffect(() => {
    if (flip !== null && !played) playback.setActive(true);
    else playback.setActive(false);
  }, [flip, played, playback]);

  const leaving = played && appReady;
  useEffect(() => {
    if (!leaving) return;
    opacity.set(withTiming(0, { duration: FADE_MS, easing: Easing.out(Easing.quad) }, (finished) => {
      if (finished) scheduleOnRN(setGone, true);
    }));
  }, [leaving, opacity]);

  useEffect(() => {
    if (gone) markSplashGone();
  }, [gone]);

  const fade = useAnimatedStyle(() => ({ opacity: opacity.value }));
  const fitted = useAnimatedStyle(() => ({ transform: [{ scale: scale.value }] }));

  if (gone) return null;
  return (
    <Animated.View style={[StyleSheet.absoluteFill, styles.paper, fade]} pointerEvents={leaving ? 'none' : 'auto'}>
      <Pressable
        style={styles.centre}
        onPress={() => setPlayed(true)}
        accessibilityRole="image"
        accessibilityLabel="Cread"
        accessibilityHint="Tap to skip"
      >
        <Animated.View style={[styles.frame, fitted]}>
          <Canvas style={styles.frame}>
            <SkiaImage image={frame} x={0} y={0} width={FRAME.width} height={FRAME.height} fit="contain" />
          </Canvas>
        </Animated.View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  paper: { backgroundColor: SPLASH_BACKGROUND, zIndex: 1000, elevation: 1000 },
  centre: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  frame: { width: FRAME.width, height: FRAME.height },
});
