/**
 * `GoalRing`: today's pages against the daily goal (`.ring`), app.css:112-113, spooky.css:130-131.
 *
 *   .ring{width:52px;height:52px;border-radius:50%;background:conic-gradient(var(--ember) calc(var(--p)*1%),
 *         var(--coal-deep) 0);box-shadow:inset 0 2px 4px rgba(0,0,0,.6)}
 *   .ring span{width:38px;height:38px;border-radius:50%;background:var(--well);font:700 13px var(--display)}
 *   .spooky .ring{background:none;box-shadow:none}
 *   .spooky .ring span{position:absolute;right:-12px;bottom:-7px;width:auto;height:19px;padding:0 6px;
 *                      border-radius:10px;background:var(--well);box-shadow:0 0 0 1px #5a1711}
 *
 * The conic face is drawn as an SVG sector from 12 o'clock. Under the Spooky_Theme the ring's own
 * background goes and the label becomes a small tag at its lower right; the blood moon of spooky.js
 * comes from `CardSkinsProvider` (`MoonFace`, task 8.5). `role="img"` with the label of index.html:261.
 */
import { memo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useTheme } from '@/theme/ThemeProvider';
import { ThemedText } from '@/theme/ThemedText';
import type { ColourKey } from '@/theme/tokens';
import type { GradientToken } from '@/theme/types';

import { useCardSkins } from './CardSkins';
import { conicSectorPath } from './cssShapes';

export interface GoalRingProps {
  /** `--p`: share of the goal read, 0 to 100. */
  readonly pct: number;
  /** The figure inside the ring ("8/20"). */
  readonly label: string;
  readonly accessibilityLabel: string;
  /** The ring takes its container's text colour; `.well` is `cream`. */
  readonly labelColour?: ColourKey;
  readonly style?: StyleProp<ViewStyle>;
  readonly testID?: string;
}

/** The two colours of the ring's conic gradient, or `null` where the theme sets none. */
export function ringColours(token: GradientToken): { lit: string; rest: string } | null {
  const layer = token.find((l) => l.kind === 'conic');
  if (layer === undefined || layer.stops.length < 2) return null;
  return { lit: layer.stops[0].colour, rest: layer.stops[1].colour };
}

export const GoalRing = memo(function GoalRing({
  pct,
  label,
  accessibilityLabel,
  labelColour = 'cream',
  style,
  testID,
}: GoalRingProps) {
  const { name, tokens } = useTheme();
  const { MoonFace } = useCardSkins();
  const { size, colour, shadow, gradient } = tokens;
  const side = size.ringWidth;
  const r = side / 2;
  const spooky = name === 'spooky';
  const colours = ringColours(gradient.ring);
  const sector = conicSectorPath(r, r, r, pct);

  const span: ViewStyle = spooky
    ? {
        position: 'absolute',
        right: size.ringSpanRight,
        bottom: size.ringSpanBottom,
        height: size.ringSpanHeight,
        paddingLeft: size.ringSpanPaddingLeft,
        paddingRight: size.ringSpanPaddingRight,
        borderRadius: size.ringSpanBorderTopLeftRadius,
        backgroundColor: colour.ringSpanBackground,
        boxShadow: [...shadow.ringSpan],
      }
    : {
        width: size.ringSpanWidth,
        height: size.ringSpanHeight,
        borderRadius: size.ringSpanWidth / 2,
        backgroundColor: colour.ringSpanBackground,
      };

  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      testID={testID}
      style={[styles.ring, { width: side, height: side, borderRadius: r }, style]}
    >
      {colours !== null && (
        <Svg {...HIDDEN_FROM_SCREEN_READERS} width={side} height={side} style={StyleSheet.absoluteFill} pointerEvents="none">
          <Circle cx={r} cy={r} r={r} fill={colours.rest} />
          {sector !== null && <Path d={sector} fill={colours.lit} testID="ring-sector" />}
        </Svg>
      )}
      {spooky && MoonFace !== undefined && <MoonFace pct={pct} size={side} />}
      {shadow.ring.length > 0 && (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: r, boxShadow: [...shadow.ring] }]} />
      )}
      <View style={[styles.centre, span]} testID="ring-label">
        <ThemedText textStyle="ringSpan" colour={labelColour} {...HIDDEN_FROM_SCREEN_READERS}>
          {label}
        </ThemedText>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  // .ring { flex: none; display: grid; place-items: center }
  ring: { flexGrow: 0, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  centre: { alignItems: 'center', justifyContent: 'center' },
});
