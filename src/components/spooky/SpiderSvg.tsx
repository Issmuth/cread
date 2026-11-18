/**
 * One spider (`.spdr`, `spider()` in design/spooky.js) drawn with react-native-svg (67.1): legs, the
 * abdomen and head in the body gradient, the kind's mark, the sheen, the fangs and the eyes.
 *
 *   .spdr svg{display:block;overflow:visible}
 *   .spdr path{fill:none;stroke-linecap:round;stroke-linejoin:round}
 *   .spdr .leg{transform-box:fill-box}   (each leg turns about its hip)
 *   .spooky .spdr.walk .leg.a{animation:leg var(--gait,.3s) ease-in-out infinite alternate}
 *   .spooky .spdr.walk .leg.b{animation:leg var(--gait,.3s) ease-in-out infinite alternate-reverse}
 *
 * Everything but the legs is static. Each leg's path is rebuilt on the UI thread from the gait
 * values (`useSpiderGait`), so a stepping spider causes no React render (67.15). The place's CSS
 * `drop-shadow()` is a `filter` on a view round the drawing, inside the spider's turn, so it turns
 * with it. It was an SVG filter, which react-native-svg works out in software on the main thread
 * each time a leg moves: about 0.2 s a step on a phone, the most of the main thread while a spider
 * walked. The view's filter is drawn on the GPU (Android 12 and later; earlier, no shadow).
 *
 * The hourglass is a `<path>` with a `fill` attribute, which `.spdr path { fill: none }` overrides in
 * the Prototype's page; it is drawn filled here, as Requirement 67.1 lists the marks.
 */
import { memo, useId, type ReactNode } from 'react';
import { StyleSheet, View, type DropShadowValue } from 'react-native';
import Animated, { useAnimatedProps, type DerivedValue, type SharedValue } from 'react-native-reanimated';
import Svg, { Circle, Defs, Ellipse, G, Path, RadialGradient, Stop } from 'react-native-svg';

import { legSwing, steppedLeg } from '@/engines/spiders';
import type { SpiderArt, SpiderLeg } from '@/engines/spookyArt';
import type { DropShadowFilter } from '@/theme/spookyFilters';

const AnimatedPath = Animated.createAnimatedComponent(Path);

export interface SpiderGaitValues {
  /** 1 while the legs step, 0 at rest. */
  readonly walk: SharedValue<number>;
  /** The eased gait progress, 0 to 1 and back. */
  readonly gait: DerivedValue<number>;
}

const LegPath = memo(function LegPath({ leg, walk, gait }: { leg: SpiderLeg } & SpiderGaitValues) {
  const { joints, gait: side } = leg;
  const stepped = useAnimatedProps(() => {
    const deg = legSwing(side, walk.value > 0, gait.value);
    return { d: deg === 0 ? leg.d : steppedLeg(joints, deg) };
  });
  const banded = useAnimatedProps(() => {
    const deg = legSwing(side, walk.value > 0, gait.value);
    return { d: deg === 0 ? leg.d : steppedLeg(joints, deg) };
  });
  return (
    <G transform={leg.mirrored ? 'scale(-1 1)' : undefined}>
      <AnimatedPath
        d={leg.d}
        animatedProps={stepped}
        fill="none"
        stroke={leg.stroke}
        strokeWidth={leg.strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {leg.band === undefined ? null : (
        <AnimatedPath
          d={leg.d}
          animatedProps={banded}
          fill="none"
          stroke={leg.band.stroke}
          strokeWidth={leg.band.strokeWidth}
          strokeDasharray={leg.band.dashArray}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </G>
  );
});

export interface SpiderSvgProps extends SpiderGaitValues {
  readonly art: SpiderArt;
  readonly shadow?: DropShadowFilter;
  readonly testID?: string;
}

/** Room round the drawing for the shadow, which a filtered view would clip: its offset and three deviations. */
const SHADOW_ROOM = 6;

/** The CSS `drop-shadow()` as a view filter, at the deviation the SVG filter drew it with. */
function dropShadow(shadow: DropShadowFilter): DropShadowValue {
  const rgb = shadow.colour.slice(shadow.colour.indexOf('(') + 1, shadow.colour.indexOf(')'));
  return { offsetX: shadow.dx, offsetY: shadow.dy, standardDeviation: shadow.blur / 2, color: `rgba(${rgb},${shadow.opacity})` };
}

function Shadowed({ shadow, children }: { shadow: DropShadowFilter | undefined; children: ReactNode }) {
  if (shadow === undefined) return children;
  return <View style={[styles.room, { filter: [{ dropShadow: dropShadow(shadow) }] }]}>{children}</View>;
}

export const SpiderSvg = memo(function SpiderSvg({ art, shadow, walk, gait, testID }: SpiderSvgProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, '');
  const fill = `sp${uid}`;
  const g = art.gradient;
  const mark = art.mark;
  return (
    <Shadowed shadow={shadow}>
      <Svg testID={testID} width={art.size} height={art.size} viewBox={art.viewBox} style={styles.visible}>
        <Defs>
          <RadialGradient id={fill} cx={g.cx} cy={g.cy} r={g.r}>
            {g.stops.map((s) => (
              <Stop key={s.offset} offset={s.offset} stopColor={s.color} />
            ))}
          </RadialGradient>
        </Defs>
        <G>
          {art.legs.map((leg, i) => (
            <LegPath key={i} leg={leg} walk={walk} gait={gait} />
          ))}
          <Ellipse {...art.abdomen} fill={`url(#${fill})`} />
          {mark?.kind === 'hourglass' ? <Path d={mark.d} fill={mark.fill} /> : null}
          {mark?.kind === 'cross' ? (
            <G fill={mark.fill} opacity={mark.opacity}>
              {mark.shapes.map((s, i) =>
                s.type === 'ellipse' ? <Ellipse key={i} cx={s.cx} cy={s.cy} rx={s.rx} ry={s.ry} /> : <Circle key={i} cx={s.cx} cy={s.cy} r={s.r} />,
              )}
            </G>
          ) : null}
          <Ellipse cx={art.sheen.cx} cy={art.sheen.cy} rx={art.sheen.rx} ry={art.sheen.ry} fill={art.sheen.fill} opacity={art.sheen.opacity} />
          <Circle {...art.head} fill={`url(#${fill})`} />
          <Path
            d={art.fangs.d}
            fill="none"
            stroke={art.fangs.stroke}
            strokeWidth={art.fangs.strokeWidth}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {art.eyes.map((e, i) => (
            <Circle key={i} cx={e.cx} cy={e.cy} r={e.r} fill={e.fill} />
          ))}
        </G>
      </Svg>
    </Shadowed>
  );
});

const styles = StyleSheet.create({
  visible: { overflow: 'visible' },
  // the room is taken back by the margin, so the spider keeps its place and size
  room: { margin: -SHADOW_ROOM, padding: SHADOW_ROOM },
});
