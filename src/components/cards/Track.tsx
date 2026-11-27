/**
 * `Track`: a race's groove with the User's fill, Checkpoint markers and one pin per reader (27.11),
 * app.css:76-84, 224-225, spooky.css:104-113.
 *
 *   .track{position:relative;height:72px}            .stakes .track{height:64px}
 *   .groove{position:absolute;inset:auto 0 6px 0;height:14px;border-radius:9px;background:#292622;box-shadow:...}
 *   .well .groove / .stakes .groove{background:var(--coal-deep);box-shadow:...}
 *   .groove .fill{position:absolute;left:3px;top:3px;bottom:3px;border-radius:6px;background:linear-gradient(...)}
 *   .groove .cpm{top:50%;width:9px;height:9px;background:var(--gold);transform:translate(-50%,-50%) rotate(45deg)}
 *
 * The fill is a share of the groove's width and each pin is centred at its share of the Track's
 * width (the `style="width:…%"` and `left:…%` of index.html). The User's pin draws last, over the
 * others. Under the Spooky_Theme the groove is a tube filled with blood with its wet glint (68.7), a
 * Liquid_Element (`LiquidTube`) whose column runs in from empty when the screen first shows (68.8)
 * and stands at its length under the Motion_Policy (71.4). `role="img"`.
 */
import { memo, useCallback, useState, type ReactNode } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';

import { backgroundStyle } from '@/components/controls/background';
import { ShadowView } from '@/components/controls/InsetShadow';
import { useLiquidIndex } from '@/components/liquid/liquidIndex';
import { LiquidTube } from '@/components/liquid/LiquidTube';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTheme } from '@/theme/ThemeProvider';
import type { Tokens } from '@/theme/tokens';

import { TrackPin, type TrackPinSpec } from './TrackPin';

/** Where the Track sits: on paper, in a `.well`, or in the Checkpoint_Screen's `.stakes`. */
export type TrackSetting = 'paper' | 'well' | 'stakes';

export interface TrackProps {
  /** The User's fill as a share of the groove, 0 to 100. */
  readonly fillPct: number;
  readonly pins: readonly TrackPinSpec[];
  /** Checkpoint markers as shares of the groove, 0 to 100. */
  readonly checkpoints?: readonly number[];
  readonly setting?: TrackSetting;
  readonly accessibilityLabel: string;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

export function grooveLook({ colour, shadow }: Tokens, setting: TrackSetting): ViewStyle {
  if (setting === 'well') return { backgroundColor: colour.wellGrooveBackground, boxShadow: [...shadow.wellGroove] };
  if (setting === 'stakes') return { backgroundColor: colour.stakesGrooveBackground, boxShadow: [...shadow.stakesGroove] };
  return { backgroundColor: colour.grooveBackground, boxShadow: [...shadow.groove] };
}

/** The User's pin last, so it draws over the others (`.pin.me{z-index:2}`). */
export function pinOrder(pins: readonly TrackPinSpec[]): TrackPinSpec[] {
  return [...pins.filter((p) => p.me !== true), ...pins.filter((p) => p.me === true)];
}

/** The smallest a checkpoint diamond gets, and its share of the gap to its neighbour. */
const MIN_MARKER = 4;
const MARKER_SHARE = 0.55;

/** The diamond's side: the design's, or smaller so neighbours keep a gap on a `width` pt track. */
export function markerSide(checkpoints: readonly number[], width: number | null, design: number): number {
  if (width === null || checkpoints.length < 2) return design;
  const sorted = [...checkpoints].sort((a, b) => a - b);
  let gap = Infinity;
  for (let i = 1; i < sorted.length; i++) {
    const d = ((sorted.at(i) ?? 0) - (sorted.at(i - 1) ?? 0)) * (width / 100);
    if (d > 0) gap = Math.min(gap, d);
  }
  return gap === Infinity ? design : Math.max(MIN_MARKER, Math.min(design, gap * MARKER_SHARE));
}

export const Track = memo(function Track({
  fillPct,
  pins,
  checkpoints = [],
  setting = 'paper',
  accessibilityLabel,
  style,
  testID,
}: TrackProps) {
  const { name, tokens } = useTheme();
  const index = useLiquidIndex('groove');
  const { size, colour, shadow, gradient } = tokens;
  const fill = Math.min(100, Math.max(0, fillPct));
  const fillHeight = size.grooveHeight - size.grooveFillTop - size.grooveFillBottom;
  const groove: ViewStyle[] = [
    styles.abs,
    {
      left: size.grooveLeft,
      right: size.grooveRight,
      bottom: size.grooveBottom,
      height: size.grooveHeight,
      borderRadius: size.grooveBorderRadius,
    },
    grooveLook(tokens, setting),
  ];

  // Every checkpoint of a long book (22 in Crime and Punishment) crowds the groove at the design's
  // 9 pt: the diamonds shrink to the gap between neighbours so they never touch (UI review).
  const [width, setWidth] = useState<number | null>(null);
  const onLayout = useCallback((e: LayoutChangeEvent) => setWidth(e.nativeEvent.layout.width), []);
  const side = markerSide(checkpoints, width, size.grooveCpmWidth);
  // two checkpoints can fall on the same percentage of the track
  const markers: ReactNode = checkpoints.map((at, i) => (
    <View
      key={`${at}-${i}`}
      testID="track-checkpoint"
      style={[
        styles.abs,
        styles.marker,
        {
          left: `${at}%`,
          width: side,
          height: side,
          marginLeft: -side / 2,
          marginTop: -side / 2,
          backgroundColor: colour.grooveCpmBackground,
          boxShadow: [...shadow.grooveCpm],
          transform: [{ rotate: `${size.grooveCpmRotate}deg` }],
        },
      ]}
    />
  ));

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      onLayout={onLayout}
      style={[{ height: setting === 'stakes' ? size.stakesTrackHeight : size.trackHeight }, styles.track, style]}
    >
      <View {...HIDDEN_FROM_SCREEN_READERS} style={StyleSheet.absoluteFill} pointerEvents="none">
        {name === 'spooky' ? (
          <LiquidTube
            kind="groove"
            index={index}
            pct={fill}
            style={groove}
            column={{
              height: fillHeight,
              radius: size.grooveFillBorderRadius,
              fill: gradient.grooveFill,
              shadow: shadow.grooveFill,
              glint: { token: gradient.grooveFillAfter, right: size.grooveFillAfterRight, width: size.grooveFillAfterWidth },
              style: [styles.abs, { left: size.grooveFillLeft, top: size.grooveFillTop }],
            }}
          >
            {markers}
          </LiquidTube>
        ) : (
          <ShadowView style={groove}>
            <View
              testID="track-fill"
              style={[
                styles.abs,
                {
                  left: size.grooveFillLeft,
                  top: size.grooveFillTop,
                  bottom: size.grooveFillBottom,
                  width: `${fill}%`,
                  borderRadius: size.grooveFillBorderRadius,
                },
                backgroundStyle(gradient.grooveFill),
              ]}
            />
            {markers}
          </ShadowView>
        )}
      </View>
      {pinOrder(pins).map(({ key, ...pin }) => (
        <TrackPin key={key} {...pin} />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  track: { position: 'relative' },
  abs: { position: 'absolute' },
  marker: { top: '50%' },
});
