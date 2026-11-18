/**
 * `SpineTitle`: the title label of a Spine (14.1, 14.4, 14.5, 14.11).
 *
 * `.spine span { writing-mode: vertical-rl }`: one line reading top to bottom with its letters turned
 * 90° clockwise, drawn here as a horizontal run rotated by 90° inside the label box. The run's length is
 * read from a hidden copy laid out at the binding's start size (`onTextLayout`), and the size is chosen
 * by the engine's `fitTitleSize` (the stepping of `fitTitles()`) from that one length scaled by size.
 * The drawn run is never measured: its length does not scale exactly with its size, so measuring it
 * picked a new size on each layout and the title grew and shrank without end. Laying out again after
 * a font loads or the title changes measures again. A title still too long at 7.5 pt starts at the label's top
 * and is cut off at its lower end, without an ellipsis.
 *
 * Spine titles are set at their CSS size and do not follow the system text size: they have to fit
 * the label of a book a fixed number of pt tall.
 */
import { memo, useCallback, useMemo, useState } from 'react';
import { StyleSheet, View, type TextLayoutEvent, type TextStyle } from 'react-native';

import { backgroundStyle } from '@/components/controls/background';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import type { SpineBinding } from '@/domain';
import { fitTitleSize, titleLabelMax, titleStartSize, type SpinePaint } from '@/engines/spineText';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';
import type { TextShadowLayer } from '@/theme/types';

import { parseColour } from './cssLayers';
import { labelBox, labelLook, recolourShadow } from './spineLook';

/** Width the run is laid out in, longer than any title, so the line never wraps or ellipsises. */
const RUN = 1000;

export interface SpineTitleProps {
  readonly title: string;
  readonly binding?: SpineBinding;
  readonly w: number;
  readonly h: number;
  readonly paint: SpinePaint;
  readonly recolour: Readonly<Record<string, string>>;
}

interface Fit {
  readonly key: string;
  readonly size: number;
  /** Run length per pt of font size. */
  readonly perPt: number;
}

const shadowStyle = (s: TextShadowLayer): TextStyle => ({
  textShadowColor: s.color,
  textShadowOffset: { width: s.offsetX, height: s.offsetY },
  textShadowRadius: s.blurRadius,
});

export const SpineTitle = memo(function SpineTitle({ title, binding, w, h, paint, recolour }: SpineTitleProps) {
  const tokens = useTokens();
  const look = useMemo(() => labelLook(tokens, binding), [tokens, binding]);
  const key = `${binding ?? ''}|${h}|${title}`;
  const [fit, setFit] = useState<Fit | null>(null);
  const current = fit?.key === key ? fit : null;
  const start = titleStartSize(binding);
  const size = current?.size ?? start;
  const box = labelBox(look, tokens, binding, w, h, current === null ? Infinity : current.perPt * size, size);

  // measured at the start size only, so the size drawn never feeds back into the measure
  const onTextLayout = useCallback(
    (e: TextLayoutEvent) => {
      const width = e.nativeEvent.lines[0]?.width;
      if (width === undefined || width <= 0) return;
      const perPt = width / start;
      const next = fitTitleSize((pt) => perPt * pt, titleLabelMax(h, binding), binding);
      setFit((prev) => (prev?.key === key && prev.size === next && prev.perPt === perPt ? prev : { key, size: next, perPt }));
    },
    [start, h, binding, key],
  );

  const frame = useMemo(() => {
    const [r, g, b] = parseColour(paint.shadow.colour);
    const tsh: TextShadowLayer = { offsetX: 0, offsetY: paint.shadow.offsetY, blurRadius: 0, color: `rgba(${r},${g},${b},${paint.shadow.opacity})` };
    const stamped = tokens.text.spineBGiltSpan.textShadow ?? [];
    return {
      label: {
        borderRadius: look.radius,
        backgroundColor: look.filled ? paint.label : undefined,
        backgroundImage: look.leaf === undefined ? undefined : backgroundStyle(tokens.gradient[look.leaf]).backgroundImage,
        boxShadow: look.frame === undefined ? undefined : recolourShadow(tokens.shadow[look.frame], recolour),
      },
      front: look.stamped ? (stamped[0] === undefined ? {} : shadowStyle(stamped[0])) : shadowStyle(tsh),
      back: look.stamped && stamped[1] !== undefined ? shadowStyle(stamped[1]) : null,
    };
  }, [look, paint, recolour, tokens]);

  const text: TextStyle = { fontSize: size, lineHeight: box.thickness, color: paint.title };
  const run = (extra: TextStyle) => (
    <ThemedText textStyle={look.text} allowFontScaling={false} numberOfLines={1} style={[styles.text, text, extra]}>
      {title}
    </ThemedText>
  );

  return (
    <View
      {...HIDDEN_FROM_SCREEN_READERS}
      testID="spine-label"
      pointerEvents="none"
      style={[styles.label, frame.label, { left: box.left, top: box.top, width: box.thickness, height: box.length }]}
    >
      <View style={[StyleSheet.absoluteFill, styles.clip, { borderRadius: look.radius }]}>
        <View
          style={[
            styles.rotor,
            { width: box.length, height: box.thickness, left: (box.thickness - box.length) / 2, top: (box.length - box.thickness) / 2 },
          ]}
        >
          {frame.back === null ? null : (
            <View style={[styles.run, { left: box.pad, height: box.thickness }]}>{run(frame.back)}</View>
          )}
          <View testID="spine-title" style={[styles.run, { left: box.pad, height: box.thickness }]}>
            {run(frame.front)}
          </View>
          <View testID="spine-title-measure" style={[styles.run, styles.measure, { height: box.thickness }]}>
            <ThemedText
              textStyle={look.text}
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
    </View>
  );
});

const styles = StyleSheet.create({
  label: { position: 'absolute' },
  clip: { overflow: 'hidden' },
  rotor: { position: 'absolute', transform: [{ rotate: '90deg' }] },
  run: { position: 'absolute', top: 0, width: RUN },
  text: { includeFontPadding: false, textAlignVertical: 'center' },
  measure: { left: 0, opacity: 0 },
});
