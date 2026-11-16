// The goal moon: a TypeScript port of `moon()` in design/spooky.js (lines 160 to 166).
// The lit part is the share of the daily goal that is read, in the colour of blood. The colours are the
// Prototype's own art (Vector_Art, Requirement 7.6).
import { f, type RadialGradientArt, type SvgCircle } from './num';

type Paint = { fill: string; opacity: number };

export interface MoonCrater {
  /** The dark pit. */
  pit: SvgCircle & Paint;
  /** The light catching its upper left rim. */
  rim: SvgCircle & Paint;
}

/** The moon in the order `moon()` draws it: a clipped disc with craters and the shadow, then the rim stroke. */
export interface MoonArt {
  viewBox: string;
  /** Radius of the disc, of its clip circle and of the rim stroke. */
  radius: number;
  gradient: RadialGradientArt;
  /** Id of the `<clipPath>` holding the disc. */
  clipId: string;
  craters: MoonCrater[];
  /** The unlit part: the whole disc minus the lit shape, filled even-odd. */
  shadow: { d: string; fillRule: 'evenodd'; fill: string; opacity: number };
  rim: { stroke: string; strokeOpacity: number; strokeWidth: number };
}

const R = 25;
const VIEW_BOX = '-28 -28 56 56';
/** `[x, y, r]` of each crater. */
const CRATERS: readonly (readonly [number, number, number])[] = [
  [-9, -8, 5], [7, -12, 3.4], [10, 4, 6], [-4, 9, 4], [-13, 4, 2.6], [3, -2, 2.2], [14, -4, 2], [-2, -16, 2.4], [5, 15, 3],
];
const PIT: Paint = { fill: '#6e2416', opacity: 0.3 };
const RIM_LIGHT: Paint = { fill: '#f4c9a2', opacity: 0.14 };
const SHADOW: Paint = { fill: '#0b0605', opacity: 0.9 };

/**
 * `moon(p)` for the share `p` (0 to 1) of the goal that is read. The Prototype's ids are `mg` and `mc`; pass
 * another `idPrefix` to get `${idPrefix}g` and `${idPrefix}c` where several moons share a document.
 */
export function moon(p: number, idPrefix = 'm'): MoonArt {
  const rx = f(R * Math.abs(1 - 2 * p));
  const lit = `M0 ${-R}A${R} ${R} 0 0 1 0 ${R}A${rx} ${R} 0 0 ${p < 0.5 ? 0 : 1} 0 ${-R}Z`;
  return {
    viewBox: VIEW_BOX,
    radius: R,
    gradient: {
      id: `${idPrefix}g`,
      cx: '62%',
      cy: '36%',
      r: '75%',
      stops: [
        { offset: 0, color: '#ffd9b0' },
        { offset: 0.5, color: '#e2733f' },
        { offset: 1, color: '#8c2414' },
      ],
    },
    clipId: `${idPrefix}c`,
    craters: CRATERS.map(([x, y, r]) => ({
      pit: { cx: x, cy: y, r, ...PIT },
      rim: { cx: x - r * 0.18, cy: y - r * 0.18, r: f(r * 0.72), ...RIM_LIGHT },
    })),
    shadow: { d: `M0 ${-R}A${R} ${R} 0 1 1 0 ${R}A${R} ${R} 0 1 1 0 ${-R}Z${lit}`, fillRule: 'evenodd', ...SHADOW },
    rim: { stroke: '#ffb48a', strokeOpacity: 0.25, strokeWidth: 0.7 },
  };
}
