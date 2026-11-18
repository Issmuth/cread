/**
 * `Spine`: a book seen from the side (`.spine`, `.spine.tinted` and the "bindings" section of
 * design/app.css; `bindSpine` and `tint()` in design/app.js) (Requirement 14).
 *
 * Painting order, bottom first: the cloth (`--sp-bg`), `--grain-soft`, the Binding's `--deco` (bands,
 * hubs, rules, lattice, weave, creases, the twin's second label; drawn in SVG at their CSS positions),
 * its Ornaments (8 × 8 pt in the title colour; the Spooky_Theme's night tools come from `Ornament`),
 * `--curve`, the title label, then the finished bead (`.spine.done i`) or open-to-swap dot
 * (`.spine.open i`). A `bare` Spine is a Room_Screen arch picture: colours and cloth bands only (14.7).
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
import { Ornament } from '@/components/vector';
import type { SpineSpec } from '@/domain';
import { deriveSpinePaint } from '@/engines/spineText';
import { useTokens } from '@/theme/ThemeProvider';

import { placeLayer } from './cssLayers';
import { CssLayerSvg } from './CssLayerSvg';
import { useNiche, useNicheItem } from './nicheContext';
import { curveKey, decoKey, ornamentKind, ornamentLayers, spineCorners, spineRecolour } from './spineLook';
import { SpineTitle } from './SpineTitle';
import { TextureFill } from './TextureFill';
import { LIFT_EASE, LIFT_MS, usePressTween } from './usePressTween';

export interface SpineProps {
  readonly book: SpineSpec;
  /** On a shelf of finished books (14.9). */
  readonly done?: boolean;
  /** A paper book open to swap (14.10). */
  readonly open?: boolean;
  /** A Room_Screen arch picture: no Binding, title or Ornament (14.7). */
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
  const binding = bare ? undefined : book.binding;
  const lean = book.lean === true && niche?.ended !== true;
  const hitSlop = useHitSlop(w, h);
  const { progress, onPressIn, onPressOut } = usePressTween(LIFT_MS, LIFT_EASE, onPress !== undefined);
  // After dark a touched book may raise dust or let out hatchlings (67.12).
  const spooky = useSpookyTouch<ComponentRef<typeof View>>('book');

  const look = useMemo(() => {
    const paint = deriveSpinePaint(book.cloth, book.titleColour);
    const recolour = spineRecolour(paint);
    const deco = tokens.gradient[decoKey(binding)];
    const kind = bare ? null : ornamentKind(book.orn);
    const radii = spineCorners(s, binding);
    const corners: ViewStyle = {
      borderTopLeftRadius: radii.tl,
      borderTopRightRadius: radii.tr,
      borderBottomRightRadius: radii.br,
      borderBottomLeftRadius: radii.bl,
    };
    return {
      paint,
      recolour,
      deco,
      corners,
      ornaments: kind === null ? [] : ornamentLayers(deco).map((layer) => ({ kind, rect: placeLayer(layer, w, h) })),
      curve: backgroundStyle(tokens.gradient[lying ? 'laySpineCurve' : curveKey(binding)]),
      shadow: [...tokens.shadow[lying ? 'laySpine' : 'spine']],
      done: { ...backgroundStyle(tokens.gradient.spineDoneI), boxShadow: [...tokens.shadow.spineDoneI] },
      open: { ...backgroundStyle(tokens.gradient.spineOpenI), boxShadow: [...tokens.shadow.spineOpenI] },
    };
  }, [book.cloth, book.titleColour, book.orn, binding, bare, lying, tokens, s, w, h]);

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
        <TextureFill name="grainSoft" />
        <CssLayerSvg layers={look.deco} width={w} height={h} recolour={look.recolour} />
        {look.ornaments.map(({ kind, rect }, i) => (
          <Ornament
            key={i}
            kind={kind}
            size={rect.w}
            tint={look.paint.title}
            testID="spine-ornament"
            style={[styles.abs, { left: rect.x, top: rect.y }]}
          />
        ))}
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, look.curve]} />
        {bare ? null : (
          <SpineTitle title={book.title} binding={binding} w={w} h={h} paint={look.paint} recolour={look.recolour} />
        )}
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
  abs: { position: 'absolute' },
  // .spine.done i / .spine.open i { position: absolute; left: 50% }
  bead: { position: 'absolute', left: '50%' },
});
