// Cobwebs: TypeScript ports of `cornerWeb()` and `drape()` in design/spooky.js (lines 17 to 54).
// Every random number is drawn in the Prototype's order, so the same `rng()` sequence gives the same web.
import type { Rng } from '../rng';
import { f, rad, type Point, type SvgCircle } from './num';

/** A corner web, as `cornerWeb()` draws it into `<svg class="web">`. */
export interface CornerWeb {
  /** `S`: width and height of the square web in pt. */
  size: number;
  /** Hung in the top left corner (`.web.l`); the paths are drawn for the top right and mirrored. */
  left: boolean;
  /** `0 0 S S`. */
  viewBox: string;
  /** The mirror of a left web, `translate(S 0) scale(-1 1)`, applied to every path and circle; none for a right web. */
  transform: string | undefined;
  /** `.w-spoke`: the spokes fanning out from the corner. */
  spokes: string;
  /** The sagging rings between the spokes. */
  rings: string;
  /** `.w-loose`: torn threads hanging from the spokes. */
  loose: string;
  /** `.w-dew` drops on the rings. */
  dew: SvgCircle[];
  /** `.w-clot` lumps at the ends of the torn threads. */
  clots: SvgCircle[];
  /** `--d`: the sway period in seconds. */
  swaySeconds: number;
  /** Where a sitter rests, in the unmirrored drawing (`hx`, `hy`), not rounded. */
  hx: number;
  hy: number;
  /** The middle spoke, which `at()` walks along. */
  hub: { angle: number; length: number };
}

/** A draped web along the top edge, as `drape()` draws it into `<svg class="drape">`. */
export interface Drape {
  width: number;
  height: number;
  /** `0 0 W 110`. */
  viewBox: string;
  /** The swags. */
  d: string;
  /** `.w-loose`: threads hanging from the swags. */
  loose: string;
  /** `--d`: the sway period in seconds. */
  swaySeconds: number;
}

const DRAPE_HEIGHT = 110;

/** `pt()` inside `cornerWeb()`: a point `r` out from the top right corner at angle `a` degrees. */
const cornerPoint = (S: number, a: number, r: number): Point => [S + Math.cos(rad(a)) * r, Math.sin(rad(a)) * r];

/**
 * `cornerWeb(R, S, left)`: spokes fan out from the top right corner, the rings sag toward the corner and a little
 * downward, outer threads are torn more often, and some carry dew.
 */
export function cornerWeb(R: Rng, S: number, left: boolean): CornerWeb {
  const n = 5 + Math.floor(R() * 4);
  const ang: number[] = [];
  const len: number[] = [];
  for (let i = 0; i < n; i++) {
    ang.push(92 + (86 * i) / (n - 1) + (i > 0 && i < n - 1 ? (R() - 0.5) * 9 : 0));
    len.push(S * (0.7 + R() * 0.28));
  }
  const pt = (a: number, r: number): Point => cornerPoint(S, a, r);
  let spokes = '';
  let rings = '';
  let loose = '';
  const dew: SvgCircle[] = [];
  const clots: SvgCircle[] = [];
  ang.forEach((a, i) => {
    const [x, y] = pt(a, len[i]);
    spokes += `M${S} 0L${f(x)} ${f(y)}`;
  });
  const k = 3 + Math.floor(R() * 4);
  for (let j = 1; j <= k; j++) {
    const t = Math.pow(j / (k + 0.5), 0.88);
    for (let i = 0; i < n - 1; i++) {
      if (R() < 0.08 + (j / k) * 0.22) continue;
      const r1 = len[i] * t * (1 + (R() - 0.5) * 0.08);
      const r2 = len[i + 1] * t * (1 + (R() - 0.5) * 0.08);
      const [x1, y1] = pt(ang[i], r1);
      const [x2, y2] = pt(ang[i + 1], r2);
      const c = pt((ang[i] + ang[i + 1]) / 2, ((r1 + r2) / 2) * (0.74 + R() * 0.12));
      const cx = c[0];
      const cy = c[1] + (1.5 + R() * 4.5);
      rings += `M${f(x1)} ${f(y1)}Q${f(cx)} ${f(cy)} ${f(x2)} ${f(y2)}`;
      if (R() < 0.07) {
        dew.push({
          cx: f(0.25 * x1 + 0.5 * cx + 0.25 * x2),
          cy: f(0.25 * y1 + 0.5 * cy + 0.25 * y2),
          r: f(0.4 + R() * 0.5),
        });
      }
    }
  }
  for (let q = 1 + Math.floor(R() * 3); q > 0; q--) {
    const i = 1 + Math.floor(R() * (n - 2));
    const [x, y] = pt(ang[i], len[i] * (0.35 + R() * 0.6));
    const L = 10 + R() * 34;
    const dx1 = f((R() - 0.5) * 9);
    const dx2 = f((R() - 0.5) * 7);
    loose += `M${f(x)} ${f(y)}q${dx1} ${f(L * 0.5)} ${dx2} ${f(L)}`;
    if (R() < 0.5) clots.push({ cx: f(x), cy: f(y + L), r: f(1.2 + R() * 1.6) });
  }
  const mid = Math.floor(n / 2);
  const [hx, hy] = pt(ang[mid], len[mid] * (0.4 + R() * 0.15));
  const swaySeconds = f(6 + R() * 6);
  return {
    size: S,
    left,
    viewBox: `0 0 ${S} ${S}`,
    transform: left ? `translate(${S} 0) scale(-1 1)` : undefined,
    spokes,
    rings,
    loose,
    dew,
    clots,
    swaySeconds,
    hx,
    hy,
    hub: { angle: ang[mid], length: len[mid] },
  };
}

/** `web.at(t)`: the point `t` of the way out along the web's middle spoke, in the unmirrored drawing. */
export const webPoint = (web: CornerWeb, t: number): Point =>
  cornerPoint(web.size, web.hub.angle, web.hub.length * t);

/** `drape(R, W)`: old cobweb hanging in swags from the top edge of a screen `W` pt wide. */
export function drape(R: Rng, W: number): Drape {
  let d = '';
  let loose = '';
  let x = 16 + R() * 70;
  for (let i = 2 + Math.floor(R() * 3); i > 0 && x < W - 70; i--) {
    const x2 = Math.min(W - 12, x + 46 + R() * 120);
    const sag = 12 + R() * 42;
    const mx = (x + x2) / 2 + (R() - 0.5) * 18;
    d += `M${f(x)} 0Q${f(mx)} ${f(sag * 2)} ${f(x2)} 0`;
    if (R() < 0.7) d += `M${f(x + (x2 - x) * 0.2)} 0Q${f(mx)} ${f(sag * 1.25)} ${f(x2 - (x2 - x) * 0.15)} 0`;
    if (R() < 0.65) {
      const dx1 = f((R() - 0.5) * 10);
      const dy1 = f(8 + R() * 16);
      const dx2 = f((R() - 0.5) * 8);
      const dy2 = f(16 + R() * 30);
      loose += `M${f(mx)} ${f(sag)}q${dx1} ${dy1} ${dx2} ${dy2}`;
    }
    x = x2 - 8 - R() * 34;
  }
  return {
    width: W,
    height: DRAPE_HEIGHT,
    viewBox: `0 0 ${W} ${DRAPE_HEIGHT}`,
    d,
    loose,
    swaySeconds: f(7 + R() * 6),
  };
}
