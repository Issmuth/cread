/**
 * `Spine`: a book seen from the side (`.spine`, `.spine.tinted`; `tint()` in design/app.js)
 * (Requirement 14). A bare cloth spine, as plain as a front cover is a picture: the book's own cloth
 * and title colours, its title printed on the cloth, and nothing else.
 *
 * Painting order, bottom first: the cloth (`--sp-bg`), the title printed on it (`SpineTitle`), the
 * cloth's grain (`--grain-soft`), the spine's roundness (`.spine.tinted`'s `--curve`) and its
 * darker head and tail, so the grain and the shading run over the print as over the cloth around it;
 * then the finished bead (`.spine.done i`) or open-to-swap dot (`.spine.open i`). A `bare` Spine is a
 * Room_Screen arch picture: the cloth without its title (14.7).
 *
 * A leaning Spine turns 8° counter-clockwise about its bottom-right corner and takes 16 pt on its
 * left, except in a Niche ended by the Spooky_Theme bookend (14.6). A Spine with `onPress` is a link
 * that lifts 5 pt while pressed (`a.spine:active`).
 */
import { memo, useMemo, type ComponentRef } from 'react';
import { Pressable, StyleSheet, View, type AccessibilityRole, type AccessibilityState, type ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { backgroundStyle } from '@/components/controls/background';
import { useHitSlop } from '@/components/controls/useHitSlop';
import { useSpookyTouch } from '@/components/spooky/spookyEffects';
import type { SpineSpec } from '@/domain';
import { deriveSpinePaint } from '@/engines/spineText';
import { useTokens } from '@/theme/ThemeProvider';

import { useNiche, useNicheItem } from './nicheContext';
import { spineCorners } from './spineLook';
import { SpineTitle } from './SpineTitle';
import { TextureFill } from './TextureFill';
import { LIFT_EASE, LIFT_MS, usePressTween } from './usePressTween';

export interface SpineProps {
  readonly book: SpineSpec;
  /** On a shelf of finished books (14.9). */
  readonly done?: boolean;
  /** A paper book open to swap (14.10). */
  readonly open?: boolean;
  /** A Room_Screen arch picture: the cloth without its title (14.7). */
  readonly bare?: boolean;
  /**
   * Lying in a Shelf_Screen pile (`.lay .spine`): the pile's `--curve` and outline, and a press slides
   * it 7 pt along its own width instead of lifting it. The pile turns it on its side.
   */
  readonly lying?: boolean;
  /**
   * Pulled out of someone else's shelf, the one chosen (`button.spine[aria-pressed=true]`, app.css:687):
   * raised 12 pt in an ember ring, and reported to screen readers as selected.
   */
  readonly pulled?: boolean;
  readonly onPress?: () => void;
  /** Defaults to the spine title. */
  readonly accessibilityLabel?: string;
  readonly accessibilityRole?: AccessibilityRole;
  readonly accessibilityState?: AccessibilityState;
  readonly testID?: string;
}

export const Spine = memo(function Spine({
  book,
  done = false,
  open = false,
  bare = false,
  lying = false,
  pulled = false,
  onPress,
  accessibilityLabel,
  accessibilityRole = 'link',
  accessibilityState,
  testID,
}: SpineProps) {
  const tokens = useTokens();
  const s = tokens.size;
  const niche = useNiche();
  const onLayout = useNicheItem();
  const { w, h } = book;
  const lean = book.lean === true && niche?.ended !== true;
  const hitSlop = useHitSlop(w, h);
  const { progress, onPressIn, onPressOut } = usePressTween(LIFT_MS, LIFT_EASE, onPress !== undefined);
  // After dark a touched book may raise dust or let out hatchlings (67.12).
  const spooky = useSpookyTouch<ComponentRef<typeof View>>('book');

  const look = useMemo(() => {
    const radii = spineCorners(s);
    const corners: ViewStyle = {
      borderTopLeftRadius: radii.tl,
      borderTopRightRadius: radii.tr,
      borderBottomRightRadius: radii.br,
      borderBottomLeftRadius: radii.bl,
    };
    return {
      paint: deriveSpinePaint(book.cloth, book.titleColour),
      corners,
      curve: backgroundStyle(tokens.gradient[lying ? 'laySpineCurve' : 'spineTintedCurve']),
      shadow: [...tokens.shadow[lying ? 'laySpine' : 'spine']],
      done: { ...backgroundStyle(tokens.gradient.spineDoneI), boxShadow: [...tokens.shadow.spineDoneI] },
      open: { ...backgroundStyle(tokens.gradient.spineOpenI), boxShadow: [...tokens.shadow.spineOpenI] },
    };
  }, [book.cloth, book.titleColour, lying, tokens, s]);

  const leanRotate = s.spineLeanRotate;
  const lift = lying ? s.layASpineActiveTranslateY : s.aSpineActiveTranslateY;
  const out = pulled ? s.buttonSpinePressedTranslateY : 0;
  const motion = useAnimatedStyle(() => ({
    transform: lean
      ? [{ rotate: `${leanRotate}deg` }, { translateY: out + lift * progress.value }]
      : [{ translateY: out + lift * progress.value }],
  }));

  const box = (
    <Animated.View
      ref={spooky.ref}
      onTouchStart={spooky.onTouchStart}
      testID={onPress === undefined ? testID : undefined}
      onLayout={onPress === undefined ? onLayout : undefined}
      style={[
        styles.spine,
        look.corners,
        { width: w, height: h, boxShadow: pulled ? [...tokens.shadow.buttonSpinePressed] : look.shadow },
        lean ? styles.lean : null,
        lean && onPress === undefined ? { marginLeft: s.spineLeanMarginLeft } : null,
        motion,
      ]}
    >
      <View style={[StyleSheet.absoluteFill, styles.clip, look.corners, { backgroundColor: book.cloth }]}>
        {bare ? null : <SpineTitle title={book.title} w={w} h={h} paint={look.paint} />}
        <TextureFill name="grainSoft" />
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, look.curve]} />
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.ends]} />
        {done ? (
          <View
            testID="spine-done"
            style={[styles.bead, look.done, { bottom: s.spineDoneIBottom, width: s.spineDoneIWidth, height: s.spineDoneIHeight, marginLeft: s.spineDoneIMarginLeft, borderRadius: s.spineDoneIWidth / 2 }]}
          />
        ) : null}
        {open ? (
          <View
            testID="spine-open"
            style={[styles.bead, look.open, { bottom: s.spineOpenIBottom, width: s.spineOpenIWidth, height: s.spineOpenIHeight, marginLeft: s.spineOpenIMarginLeft, borderRadius: s.spineOpenIWidth / 2 }]}
          />
        ) : null}
      </View>
    </Animated.View>
  );

  if (onPress === undefined) return box;
  return (
    <Pressable
      testID={testID}
      onLayout={onLayout}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel ?? book.title}
      accessibilityState={pulled ? { ...accessibilityState, selected: true } : accessibilityState}
      hitSlop={hitSlop}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
      style={[styles.press, lean ? { marginLeft: s.spineLeanMarginLeft } : null]}
    >
      {box}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  // .spine { flex: none; position: relative }
  spine: { flexGrow: 0, flexShrink: 0 },
  press: { flexGrow: 0, flexShrink: 0 },
  // .spine.lean { transform-origin: 100% 100% }
  lean: { transformOrigin: 'right bottom' },
  clip: { overflow: 'hidden' },
  // the head and tail of the spine, a little darker where the cloth turns over the boards
  ends: { backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0) 4%, rgba(0,0,0,0) 96%, rgba(0,0,0,0.32) 100%)' },
  // .spine.done i / .spine.open i { position: absolute; left: 50% }
  bead: { position: 'absolute', left: '50%' },
});
