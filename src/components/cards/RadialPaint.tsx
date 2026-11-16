/**
 * `RadialPaint`: a shape filled with the radial layers of a gradient token, as CSS paints them
 * (top layer first in the token, so drawn last). Used where the shape has elliptical corners React
 * Native views cannot draw: the candle flame and the spooky candle's molten pool.
 */
import { memo, useId } from 'react';
import { StyleSheet } from 'react-native';
import Svg, { Defs, Path, RadialGradient, Stop } from 'react-native-svg';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import type { GradientToken, RadialLayer } from '@/theme/types';

import { radialGeometry } from './cssShapes';

export interface RadialPaintProps {
  readonly width: number;
  readonly height: number;
  /** The shape's SVG path in a `width × height` box. */
  readonly d: string;
  readonly layers: GradientToken;
  readonly testID?: string;
}

export const RadialPaint = memo(function RadialPaint({ width, height, d, layers, testID }: RadialPaintProps) {
  const id = `rp${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const radial = layers.filter((l): l is RadialLayer => l.kind === 'radial').reverse();
  return (
    <Svg
      {...HIDDEN_FROM_SCREEN_READERS}
      width={width}
      height={height}
      pointerEvents="none"
      style={styles.svg}
      testID={testID}
    >
      <Defs>
        {radial.map((layer, i) => {
          const g = radialGeometry(layer, width, height);
          return (
            <RadialGradient
              key={i}
              id={`${id}-${i}`}
              gradientUnits="userSpaceOnUse"
              cx={g.cx}
              cy={g.cy}
              fx={g.cx}
              fy={g.cy}
              rx={g.rx}
              ry={g.ry}
            >
              {g.stops.map((s, j) => (
                <Stop key={j} offset={s.offset} stopColor={s.colour} stopOpacity={s.opacity} />
              ))}
            </RadialGradient>
          );
        })}
      </Defs>
      {radial.map((_, i) => (
        <Path key={i} d={d} fill={`url(#${id}-${i})`} />
      ))}
    </Svg>
  );
});

const styles = StyleSheet.create({
  svg: { position: 'absolute', left: 0, top: 0 },
});
