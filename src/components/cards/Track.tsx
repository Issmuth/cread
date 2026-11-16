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
 * others. Under the Spooky_Theme the fill takes the blood tokens; a `GrooveFill` skin from
 * `CardSkinsProvider` (the Liquid_Renderer, task 8.2) replaces its background. `role="img"`.
 */
import { memo, useState } from 'react';
import { StyleSheet, View, type LayoutChangeEvent, type StyleProp, type ViewStyle } from 'react-native';

import { backgroundStyle } from '@/components/controls/background';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTheme } from '@/theme/ThemeProvider';
import type { Tokens } from '@/theme/tokens';

import { useCardSkins } from './CardSkins';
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
  const { GrooveFill } = useCardSkins();
  const { size, colour, shadow, gradient } = tokens;
  const spooky = name === 'spooky';
  const [grooveWidth, setGrooveWidth] = useState(0);
  const onLayout = (e: LayoutChangeEvent) => setGrooveWidth(e.nativeEvent.layout.width);
  const fill = Math.min(100, Math.max(0, fillPct));
  const fillHeight = size.grooveHeight - size.grooveFillTop - size.grooveFillBottom;
  const useSkin = spooky && GrooveFill !== undefined;

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      style={[{ height: setting === 'stakes' ? size.stakesTrackHeight : size.trackHeight }, styles.track, style]}
    >
      <View
        {...HIDDEN_FROM_SCREEN_READERS}
        onLayout={onLayout}
        style={[
          styles.abs,
          {
            left: size.grooveLeft,
            right: size.grooveRight,
            bottom: size.grooveBottom,
            height: size.grooveHeight,
            borderRadius: size.grooveBorderRadius,
          },
          grooveLook(tokens, setting),
        ]}
      >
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
              overflow: 'hidden',
            },
            !useSkin && backgroundStyle(gradient.grooveFill),
            spooky && !useSkin && { boxShadow: [...shadow.grooveFill] },
          ]}
        >
          {useSkin && (
            <GrooveFill
              width={(grooveWidth * fill) / 100}
              height={fillHeight}
              borderRadius={size.grooveFillBorderRadius}
            />
          )}
          {spooky && !useSkin && fill > 0 && (
            <View
              style={[
                styles.abs,
                styles.glint,
                { right: size.grooveFillAfterRight, width: size.grooveFillAfterWidth },
                backgroundStyle(gradient.grooveFillAfter),
              ]}
            />
          )}
        </View>
        {checkpoints.map((at) => (
          <View
            key={at}
            testID="track-checkpoint"
            style={[
              styles.abs,
              styles.marker,
              {
                left: `${at}%`,
                width: size.grooveCpmWidth,
                height: size.grooveCpmHeight,
                marginLeft: -size.grooveCpmWidth / 2,
                marginTop: -size.grooveCpmHeight / 2,
                backgroundColor: colour.grooveCpmBackground,
                boxShadow: [...shadow.grooveCpm],
                transform: [{ rotate: `${size.grooveCpmRotate}deg` }],
              },
            ]}
          />
        ))}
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
  // .spooky .groove .fill::after{top:16%;height:42%;border-radius:50%}
  glint: { top: '16%', height: '42%', borderRadius: 999 },
});
