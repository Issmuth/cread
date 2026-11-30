/**
 * `SpineTitle`: the title printed on a Spine (14.1, 14.4, 14.5, 14.11).
 *
 * `.spine span { writing-mode: vertical-rl }`: one line reading top to bottom with its letters turned
 * 90° clockwise, drawn here as a horizontal run rotated by 90° inside the title's box. The run's length
 * is read from a hidden copy laid out at the start size (`onTextLayout`), and the size is chosen by
 * the engine's `fitTitleSize` (the stepping of `fitTitles()`) from that one length scaled by size. The
 * drawn run is never measured: its length does not scale exactly with its size, so measuring it picked
 * a new size on each layout and the title grew and shrank without end. A title still too long at
 * 7.5 pt starts at the box's top and is cut off at its lower end, without an ellipsis.
 *
 * The title is printed straight on the cloth, with no label under it: the ink is a shade thin, so the
 * cloth shows through it, and it is pressed into the cloth, a hair of shadow on the side away from
 * the light (a light title is stamped foil, a dark one ink). `Spine` lays the cloth's grain and its
 * roundness over it, so the print takes the same weave and shading as the cloth around it.
 *
 * Spine titles are set at their CSS size and do not follow the system text size: they have to fit
 * a book a fixed number of pt tall.
 */
import { memo, useCallback, useState } from 'react';
import { StyleSheet, View, type TextLayoutEvent, type TextStyle } from 'react-native';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { fitTitleSize, titleLabelMax, titleStartSize, type SpinePaint } from '@/engines/spineText';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { parseColour } from './cssLayers';
import { labelBox, SPINE_TITLE_STYLE } from './spineLook';

/** Width the run is laid out in, longer than any title, so the line never wraps or ellipsises. */
const RUN = 1000;
/** The ink lets this much of the cloth through. */
const INK_OPACITY = 0.9;
/** The press: a soft shadow this far and this soft, at this share of the engine's shadow strength. */
const PRESS_OFFSET = 0.5;
const PRESS_BLUR = 0.6;
const PRESS_STRENGTH = 0.6;

export interface SpineTitleProps {
  readonly title: string;
  readonly w: number;
  readonly h: number;
  readonly paint: SpinePaint;
  /**
   * A label under the title, in this colour, edged with a hairline of the title's ink: for a title
   * printed over a busy window of a cover (`CoverStrip.label`), as a binder pastes a label on a
   * patterned spine.
   */
  readonly plate?: string;
}

interface Fit {
  readonly key: string;
  readonly size: number;
  /** Run length per pt of font size. */
  readonly perPt: number;
}

export const SpineTitle = memo(function SpineTitle({ title, w, h, paint, plate }: SpineTitleProps) {
  const tokens = useTokens();
  const key = `${h}|${title}`;
  const [fit, setFit] = useState<Fit | null>(null);
  const current = fit?.key === key ? fit : null;
  const start = titleStartSize();
  const size = current?.size ?? start;
  const box = labelBox(tokens, w, h, current === null ? Infinity : current.perPt * size, size);

  // measured at the start size only, so the size drawn never feeds back into the measure
  const onTextLayout = useCallback(
    (e: TextLayoutEvent) => {
      const width = e.nativeEvent.lines[0]?.width;
      if (width === undefined || width <= 0) return;
      const perPt = width / start;
      const next = fitTitleSize((pt) => perPt * pt, titleLabelMax(h));
      setFit((prev) => (prev?.key === key && prev.size === next && prev.perPt === perPt ? prev : { key, size: next, perPt }));
    },
    [start, h, key],
  );

  const [r, g, b] = parseColour(paint.shadow.colour);
  const printed: TextStyle = {
    fontSize: size,
    lineHeight: box.thickness,
    color: paint.title,
    opacity: INK_OPACITY,
    textShadowColor: `rgba(${r},${g},${b},${paint.shadow.opacity * PRESS_STRENGTH})`,
    textShadowOffset: { width: 0, height: PRESS_OFFSET },
    textShadowRadius: PRESS_BLUR,
  };

  return (
    <>
      {plate !== undefined ? (
        <View
          testID="spine-plate"
          pointerEvents="none"
          style={[
            styles.plate,
            {
              left: box.left - PLATE_PAD,
              top: box.top - PLATE_PAD,
              width: box.thickness + 2 * PLATE_PAD,
              height: box.length + 2 * PLATE_PAD,
              backgroundColor: plate,
              borderColor: paint.title,
            },
          ]}
        />
      ) : null}
      <View
        {...HIDDEN_FROM_SCREEN_READERS}
        testID="spine-label"
        pointerEvents="none"
        style={[styles.box, { left: box.left, top: box.top, width: box.thickness, height: box.length }]}
      >
        <View
          style={[
            styles.rotor,
            { width: box.length, height: box.thickness, left: (box.thickness - box.length) / 2, top: (box.length - box.thickness) / 2 },
          ]}
        >
          <View testID="spine-title" style={[styles.run, { left: box.pad, height: box.thickness }]}>
            <ThemedText textStyle={SPINE_TITLE_STYLE} allowFontScaling={false} numberOfLines={1} style={[styles.text, printed]}>
              {title}
            </ThemedText>
          </View>
          <View testID="spine-title-measure" style={[styles.run, styles.measure, { height: box.thickness }]}>
            <ThemedText
              textStyle={SPINE_TITLE_STYLE}
              allowFontScaling={false}
              numberOfLines={1}
              onTextLayout={onTextLayout}
              style={[styles.text, { fontSize: start, lineHeight: box.thickness }]}
            >
              {title}
            </ThemedText>
          </View>
        </View>
      </View>
    </>
  );
});

/** How far a label reaches past the title's box on every side. */
const PLATE_PAD = 1.5;

const styles = StyleSheet.create({
  plate: { position: 'absolute', borderRadius: 1.5, borderWidth: StyleSheet.hairlineWidth * 2, opacity: 0.94 },
  box: { position: 'absolute', overflow: 'hidden' },
  rotor: { position: 'absolute', transform: [{ rotate: '90deg' }] },
  run: { position: 'absolute', top: 0, width: RUN },
  text: { includeFontPadding: false, textAlignVertical: 'center' },
  measure: { left: 0, opacity: 0 },
});
