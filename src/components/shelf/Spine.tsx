/**
 * `Spine`: a book seen from the side (`.spine`, `.spine.tinted`; `tint()` in design/app.js)
 * (Requirement 14), shaped after the user's reference shelf (UI review, 27 Nov 2026): square corners
 * and a shallow dome across the head (`spineDome`), as wide as the book is thick. `makeSpine`
 * (engines/bookArt) decides what it shows from what the book comes with.
 *
 * Its face is the book's own spine image where it has one (`art.kind === 'spine'`), stretched to the
 * Spine; otherwise a window of its cover drawn as it is, the plainest one at an edge
 * (`art.strip`, `coverWindow`), with the title printed over it in the strip's ink (`'cover'`); a book
 * with neither is plain cloth with its printed title. A `bare` Spine is a Room_Screen arch picture:
 * the cloth alone (14.7).
 *
 * Painting order, bottom first: the cloth (`--sp-bg`), the picture, the printed title (`SpineTitle`),
 * the cloth's grain (`--grain-soft`, on cloth alone), the spine's roundness (`.spine.tinted`'s
 * `--curve`) and its darker head and tail; then the finished bead (`.spine.done i`) or open-to-swap
 * dot (`.spine.open i`).
 *
 * A leaning Spine turns 8° counter-clockwise about its bottom-right corner and takes 16 pt on its
 * left, except in a Niche ended by the Spooky_Theme bookend (14.6). A Spine with `onPress` is a link
 * that lifts 5 pt while pressed (`a.spine:active`).
 */
import { memo, useMemo, type ComponentRef } from 'react';
import { Image, Pressable, StyleSheet, View, type AccessibilityRole, type AccessibilityState, type BoxShadowValue, type FilterFunction, type ImageSourcePropType } from 'react-native';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';

import { backgroundStyle } from '@/components/controls/background';
import { useHitSlop } from '@/components/controls/useHitSlop';
import { useSpookyTouch } from '@/components/spooky/spookyEffects';
import { coverImage, spineImage } from '@/data/assets/bookImages';
import type { SpineArt, SpineSpec } from '@/domain';
import { coverWindow } from '@/engines/bookArt';
import { deriveSpinePaint } from '@/engines/spineText';
import { useTokens } from '@/theme/ThemeProvider';

import { useNiche, useNicheItem } from './nicheContext';
import { spineDome } from './spineLook';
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

  const look = useMemo(
    () => ({
      paint: deriveSpinePaint(book.cloth, book.titleColour),
      curve: backgroundStyle(tokens.gradient[lying ? 'laySpineCurve' : 'spineTintedCurve']),
      shadow: dropShadows(tokens.shadow[lying ? 'laySpine' : 'spine']),
      pulledShadow: dropShadows(tokens.shadow.buttonSpinePressed),
      done: { ...backgroundStyle(tokens.gradient.spineDoneI), boxShadow: [...tokens.shadow.spineDoneI] },
      open: { ...backgroundStyle(tokens.gradient.spineOpenI), boxShadow: [...tokens.shadow.spineOpenI] },
    }),
    [book.cloth, book.titleColour, lying, tokens]
  );
  const dome = spineDome(w, h);
  const art = bare ? undefined : artSource(book.art);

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
        { width: w, height: h },
        lean ? styles.lean : null,
        lean && onPress === undefined ? { marginLeft: s.spineLeanMarginLeft } : null,
        motion,
      ]}
    >
      {/*
        The shadow follows the drawn shape, dome and all, as a drop-shadow filter: a box shadow is
        painted under the whole box and showed as a dark square in the corners beside the dome. A
        filtered view clips its own shadow, so it has SHADOW_ROOM on every side.
      */}
      <View style={[styles.room, { filter: pulled ? look.pulledShadow : look.shadow }]}>
        {/* the dome: a wide view with round top corners, cut to the Spine's width by the view around it */}
        <View style={[styles.clip, { left: SHADOW_ROOM, top: SHADOW_ROOM, width: w, height: h }]}>
          <View
            style={[
              styles.dome,
              { left: -dome.left, width: 2 * dome.radius, height: h, borderTopLeftRadius: dome.radius, borderTopRightRadius: dome.radius },
            ]}
          >
            <View style={[styles.face, { left: dome.left, width: w, height: h, backgroundColor: book.cloth }]}>
              {art !== undefined ? (
                <Image
                  source={art.source}
                  // a spine image fills the Spine; a cover keeps its proportions, cropped a hair if they differ from the strip's
                  resizeMode={art.kind === 'spine' ? 'stretch' : 'cover'}
                  style={[styles.picture, art.kind === 'spine' ? { left: 0, top: 0, width: w, height: h } : coverWindow(art.strip, w, h)]}
                />
              ) : null}
              {bare || art?.kind === 'spine' ? null : (
                <SpineTitle title={book.title} w={w} h={h} paint={look.paint} plate={art?.kind === 'cover' && art.strip?.label === true ? book.cloth : undefined} />
              )}
              {art === undefined ? <TextureFill name="grainSoft" /> : null}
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
          </View>
        </View>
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

/** Room around a Spine for its drop shadow, which its filtered view would clip: the largest offset and three deviations. */
const SHADOW_ROOM = 8;

/**
 * A box shadow as drop-shadow filters on the drawn shape: a blur radius is twice the deviation, and a
 * spread (the hard outline round a Spine) becomes a deviation as wide; a negative spread only tucks
 * the shadow in, which a drop shadow does not need.
 */
function dropShadows(shadows: readonly BoxShadowValue[]): FilterFunction[] {
  return shadows.map((b) => ({
    dropShadow: {
      offsetX: Number(b.offsetX),
      offsetY: Number(b.offsetY),
      standardDeviation: Math.max(Number(b.blurRadius ?? 0) / 2, Math.max(0, Number(b.spreadDistance ?? 0))),
      color: String(b.color ?? 'black'),
    },
  }));
}

/** The picture of a Spine's art and how it is drawn, or undefined when it has none to show. */
function artSource(
  art: SpineArt | undefined
): { kind: 'spine'; source: ImageSourcePropType } | { kind: 'cover'; source: ImageSourcePropType; strip: Extract<SpineArt, { kind: 'cover' }>['strip'] } | undefined {
  if (art === undefined) return undefined;
  if (art.kind === 'spine') {
    const source = spineImage(art.image);
    return source === undefined ? undefined : { kind: 'spine', source };
  }
  const source = coverImage(art.cover);
  return source === undefined ? undefined : { kind: 'cover', source, strip: art.strip };
}

const styles = StyleSheet.create({
  // .spine { flex: none; position: relative }
  spine: { flexGrow: 0, flexShrink: 0 },
  press: { flexGrow: 0, flexShrink: 0 },
  // .spine.lean { transform-origin: 100% 100% }
  lean: { transformOrigin: 'right bottom' },
  clip: { position: 'absolute', overflow: 'hidden' },
  room: { position: 'absolute', left: -SHADOW_ROOM, top: -SHADOW_ROOM, right: -SHADOW_ROOM, bottom: -SHADOW_ROOM },
  dome: { position: 'absolute', top: 0, overflow: 'hidden' },
  face: { position: 'absolute', top: 0 },
  picture: { position: 'absolute' },
  // the head and tail of the spine, a little darker where the cloth turns over the boards
  ends: { backgroundImage: 'linear-gradient(180deg, rgba(0,0,0,0.28) 0%, rgba(0,0,0,0) 4%, rgba(0,0,0,0) 96%, rgba(0,0,0,0.32) 100%)' },
  // .spine.done i / .spine.open i { position: absolute; left: 50% }
  bead: { position: 'absolute', left: '50%' },
});
