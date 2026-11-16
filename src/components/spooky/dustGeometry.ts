/**
 * Geometry of the `.dust` layer (design/spooky.css) for the Skia dust beam. Pure: no React or React
 * Native import.
 *
 *   .dust{position:absolute;inset:0;opacity:.6;
 *     background-image:linear-gradient(118deg,transparent 18%,rgba(255,214,150,.045) 34%,rgba(255,214,150,.07) 46%,transparent 62%),
 *       radial-gradient(circle,rgba(255,232,186,.75) 0 .7px,transparent 1.5px), ... (4 mote layers);
 *     background-size:100% 100%,173px 211px,127px 157px,233px 291px,97px 131px;
 *     background-position:0 0,20px 30px,80px 120px,140px 60px,50px 90px;
 *     mask-image:linear-gradient(118deg,transparent 14%,#000 32%,#000 50%,transparent 68%)}
 *
 * Each mote layer is a tile repeated in both directions with one mote at the tile's centre. The drift
 * moves every layer by exactly one tile per 80 s cycle, so a field of motes one tile wider than the
 * screen on every side, shifted by the drift, covers the screen at every step.
 */
import { gradientLine, placeLayer, resolveStops } from '@/components/shelf/cssLayers';
import { DUST_TO } from '@/engines/spookyMotion';
import type { GradientToken, LinearLayer, RadialLayer } from '@/theme/types';

export interface GradientPaint {
  readonly colours: readonly string[];
  /** 0 to 1 along the gradient. */
  readonly positions: readonly number[];
}

export interface LinearPaint extends GradientPaint {
  readonly start: { readonly x: number; readonly y: number };
  readonly end: { readonly x: number; readonly y: number };
}

export interface MoteLayer extends GradientPaint {
  /** The radius where the mote's gradient ends (its last stop). */
  readonly radius: number;
  /** Mote centres, before the drift. */
  readonly centres: readonly (readonly [number, number])[];
  /** Where the layer has moved after one whole cycle (`to - from`). */
  readonly drift: readonly [number, number];
}

export interface DustPlan {
  /** The light beam (the top `linear-gradient` layer), which does not move. */
  readonly beams: readonly LinearPaint[];
  readonly motes: readonly MoteLayer[];
}

/** A CSS linear gradient layer over `w × h` as Skia gradient points and stops. */
export function linearPaint(layer: LinearLayer, w: number, h: number): LinearPaint {
  const line = gradientLine(layer.angle, w, h);
  const stops = resolveStops(layer.stops, line.length);
  return {
    start: { x: line.x1, y: line.y1 },
    end: { x: line.x2, y: line.y2 },
    colours: stops.map((s) => s.colour),
    positions: stops.map((s) => (line.length === 0 ? 0 : s.at / line.length)),
  };
}

/** One radial mote layer over a `w × h` screen, drifting to `to`. */
function moteLayer(layer: RadialLayer, w: number, h: number, to: readonly [number, number]): MoteLayer {
  const tile = placeLayer(layer, w, h);
  const stops = resolveStops(layer.stops, Math.hypot(tile.w / 2, tile.h / 2));
  const radius = stops[stops.length - 1].at;
  const ox = tile.x + tile.w / 2;
  const oy = tile.y + tile.h / 2;
  const centres: [number, number][] = [];
  const fromX = Math.floor((-tile.w - radius - ox) / tile.w);
  const toX = Math.ceil((w + tile.w + radius - ox) / tile.w);
  const fromY = Math.floor((-tile.h - radius - oy) / tile.h);
  const toY = Math.ceil((h + tile.h + radius - oy) / tile.h);
  for (let j = fromY; j <= toY; j++) {
    for (let i = fromX; i <= toX; i++) centres.push([ox + i * tile.w, oy + j * tile.h]);
  }
  return {
    radius,
    centres,
    colours: stops.map((s) => s.colour),
    positions: stops.map((s) => (radius === 0 ? 0 : s.at / radius)),
    drift: [to[0] - tile.x, to[1] - tile.y],
  };
}

/** The beam and the mote layers of the `.dust` gradient token over a `w × h` screen. */
export function dustPlan(dust: GradientToken, w: number, h: number): DustPlan {
  const beams: LinearPaint[] = [];
  const motes: MoteLayer[] = [];
  dust.forEach((layer, i) => {
    if (layer.kind === 'linear') beams.push(linearPaint(layer, w, h));
    if (layer.kind === 'radial') motes.push(moteLayer(layer, w, h, DUST_TO[i] ?? [0, 0]));
  });
  return { beams, motes };
}
