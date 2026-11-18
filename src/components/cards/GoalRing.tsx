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
 * background goes, the blood moon of spooky.js takes its place (`MoonFace`, 68.1) and the label
 * becomes a small tag at its lower right. `role="img"` with the label of index.html:261.
 */
import { memo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { ShadowView } from '@/components/controls/InsetShadow';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { ThemedText } from '@/theme/ThemedText';
import { useTheme } from '@/theme/ThemeProvider';
import type { ColourKey } from '@/theme/tokens';
import type { GradientToken } from '@/theme/types';

import { conicSectorPath } from './cssShapes';
import { MoonFace } from './MoonFace';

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
  const { size, colour, shadow, gradient } = tokens;
  const side = size.ringWidth;
  const r = side / 2;
  const spooky = name === 'spooky';
  const colours = ringColours(gradient.ring);
  const sector = conicSectorPath(r, r, r, pct);

  // spooky: a tag grown from its height up and leftward with the text size, anchored at the moon's lower right
  const span: ViewStyle = spooky
    ? {
        minHeight: size.ringSpanHeight,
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
      {spooky && <MoonFace pct={pct} size={side} />}
      {shadow.ring.length > 0 && (
        <ShadowView pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: r, boxShadow: [...shadow.ring] }]} />
      )}
      {spooky ? (
        <View pointerEvents="none" style={[styles.tagRoom, { right: size.ringSpanRight, bottom: size.ringSpanBottom }]} testID="ring-tag">
          <RingLabel label={label} colour={labelColour} span={span} spooky />
        </View>
      ) : (
        <RingLabel label={label} colour={labelColour} span={span} spooky={false} />
      )}
    </View>
  );
});

function RingLabel({
  label,
  colour,
  span,
  spooky,
}: {
  readonly label: string;
  readonly colour: ColourKey;
  readonly span: ViewStyle;
  readonly spooky: boolean;
}) {
  return (
    <View style={[styles.centre, span]} testID="ring-label">
      <ThemedText
        textStyle="ringSpan"
        colour={colour}
        numberOfLines={1}
        // by day the figure stays inside the disc, past the goal too ("49/20"), set smaller to fit
        adjustsFontSizeToFit={!spooky}
        minimumFontScale={spooky ? undefined : MIN_DISC_SCALE}
        style={spooky ? undefined : [styles.disc, { width: span.width }]}
        {...HIDDEN_FROM_SCREEN_READERS}
      >
        {label}
      </ThemedText>
    </View>
  );
}

/** The spooky tag's room: as wide as "20/20" at twice the text size. */
const LABEL_ROOM = 80;
/** The smallest the day figure is set to stay inside its disc. */
const MIN_DISC_SCALE = 0.6;

const styles = StyleSheet.create({
  disc: { textAlign: 'center' },
  // the spooky tag's room: as wide as the day label's, so "20/20" at twice the text size fits on one line
  tagRoom: { position: 'absolute', width: LABEL_ROOM, alignItems: 'flex-end' },
  // .ring { flex: none; display: grid; place-items: center }
  ring: { flexGrow: 0, flexShrink: 0, alignItems: 'center', justifyContent: 'center' },
  centre: { alignItems: 'center', justifyContent: 'center' },
});
