/**
 * Records a screen's cobwebs as Skia pictures once per screen visit (66.3, 66.10), from the path data
 * of `cornerWeb()` and `drape()` (src/engines/spookyArt) and the silk of design/spooky.css:
 *
 *   .web path,.drape path{fill:none;stroke:rgba(236,228,210,.24);stroke-width:.42;stroke-linecap:round}
 *   .web .w-spoke{stroke:rgba(236,228,210,.34);stroke-width:.5}
 *   .web .w-loose,.drape .w-loose{stroke:rgba(236,228,210,.18);stroke-width:.38}
 *   .w-dew circle{fill:#fff;opacity:.5}
 *   .w-clot{fill:rgba(214,205,190,.18);filter:blur(1px)}
 *
 * A corner web is three pictures in the SVG's drawing order: the silk with the steady dew, the
 * glinting dew (`.w-dew circle:nth-child(odd)`) as a layer of its own so its stepped opacity never
 * redraws the silk, and the clots. `.web { overflow: visible }`, so each picture covers the drawing's
 * whole extent, which may hang past the `S × S` box; `bounds` places it in box coordinates.
 */
import { BlurStyle, createPicture, PaintStyle, Skia, StrokeCap, type SkCanvas, type SkPaint, type SkPicture } from '@shopify/react-native-skia';

import type { CornerWeb, Drape, SvgCircle } from '@/engines/spookyArt';
import { DEW_OPACITY } from '@/engines/spookyMotion';
import type { Tokens } from '@/theme/tokens';

export interface ArtBounds {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface WebPictures {
  /** The drawing's extent in its box (`0 0 S S` for a web, `0 0 W 110` for a drape), whole points. */
  readonly bounds: ArtBounds;
  readonly silk: SkPicture;
  /** The glinting dew drops, or null when the web has none. */
  readonly glint: SkPicture | null;
  /** The clots, or null when the web has none. */
  readonly clots: SkPicture | null;
}

/** `filter: blur(1px)`: a Gaussian with a standard deviation of 1 pt. */
const CLOT_BLUR = 1;
/** Room around the drawing for the stroke caps and three standard deviations of the clot blur. */
const BLEED = 4;

type Box = { x1: number; y1: number; x2: number; y2: number };

const strokePaint = (colour: string, width: number): SkPaint => {
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setStyle(PaintStyle.Stroke);
  paint.setStrokeWidth(width);
  paint.setStrokeCap(StrokeCap.Round);
  paint.setColor(Skia.Color(colour));
  return paint;
};

const fillPaint = (colour: string, alpha?: number): SkPaint => {
  const paint = Skia.Paint();
  paint.setAntiAlias(true);
  paint.setColor(Skia.Color(colour));
  if (alpha !== undefined) paint.setAlphaf(alpha);
  return paint;
};

const path = (d: string) => (d === '' ? null : Skia.Path.MakeFromSVGString(d));

function grow(box: Box, x1: number, y1: number, x2: number, y2: number): void {
  box.x1 = Math.min(box.x1, x1);
  box.y1 = Math.min(box.y1, y1);
  box.x2 = Math.max(box.x2, x2);
  box.y2 = Math.max(box.y2, y2);
}

/** The whole-point extent of the paths and circles, at least the box `w × h`, mirrored for a left web. */
function extent(ds: readonly string[], circles: readonly SvgCircle[], w: number, h: number, mirror: boolean): ArtBounds {
  const box: Box = { x1: 0, y1: 0, x2: w, y2: h };
  for (const d of ds) {
    const p = path(d);
    if (p === null) continue;
    const r = p.computeTightBounds();
    const [x1, x2] = mirror ? [w - r.x - r.width, w - r.x] : [r.x, r.x + r.width];
    grow(box, x1, r.y, x2, r.y + r.height);
  }
  for (const c of circles) {
    const cx = mirror ? w - c.cx : c.cx;
    grow(box, cx - c.r, c.cy - c.r, cx + c.r, c.cy + c.r);
  }
  const x = Math.floor(box.x1 - BLEED);
  const y = Math.floor(box.y1 - BLEED);
  return { x, y, width: Math.ceil(box.x2 + BLEED) - x, height: Math.ceil(box.y2 + BLEED) - y };
}

/** A picture of `bounds` drawn in box coordinates, with `translate(S 0) scale(-1 1)` for a left web. */
function record(bounds: ArtBounds, mirrorWidth: number | null, draw: (canvas: SkCanvas) => void): SkPicture {
  return createPicture(
    (canvas) => {
      canvas.translate(-bounds.x, -bounds.y);
      if (mirrorWidth !== null) {
        canvas.translate(mirrorWidth, 0);
        canvas.scale(-1, 1);
      }
      draw(canvas);
    },
    { x: 0, y: 0, width: bounds.width, height: bounds.height },
  );
}

const strokeOn = (canvas: SkCanvas, d: string, paint: SkPaint): void => {
  const p = path(d);
  if (p !== null) canvas.drawPath(p, paint);
};

const dotsOn = (canvas: SkCanvas, circles: readonly SvgCircle[], paint: SkPaint): void => {
  for (const c of circles) canvas.drawCircle(c.cx, c.cy, c.r, paint);
};

/** `.w-dew circle:nth-child(odd)`: the 1st, 3rd, 5th ... drop glints; the others hold at 0.5. */
export const glintingDew = (dew: readonly SvgCircle[]): SvgCircle[] => dew.filter((_, i) => i % 2 === 0);
export const steadyDew = (dew: readonly SvgCircle[]): SvgCircle[] => dew.filter((_, i) => i % 2 === 1);

export function cornerWebPictures(web: CornerWeb, tokens: Tokens): WebPictures {
  const { colour, size } = tokens;
  const S = web.size;
  const mirror = web.left ? S : null;
  const bounds = extent([web.spokes, web.rings, web.loose], [...web.dew, ...web.clots], S, S, web.left);
  const glinting = glintingDew(web.dew);
  const steady = steadyDew(web.dew);
  const silk = record(bounds, mirror, (canvas) => {
    strokeOn(canvas, web.spokes, strokePaint(colour.webWSpokeStroke, size.webWSpokeStrokeWidth));
    strokeOn(canvas, web.rings, strokePaint(colour.webPathStroke, size.webPathStrokeWidth));
    strokeOn(canvas, web.loose, strokePaint(colour.webWLooseStroke, size.webWLooseStrokeWidth));
    dotsOn(canvas, steady, fillPaint(colour.wDewCircleFill, DEW_OPACITY));
  });
  const glint =
    glinting.length === 0 ? null : record(bounds, mirror, (canvas) => dotsOn(canvas, glinting, fillPaint(colour.wDewCircleFill)));
  const clots =
    web.clots.length === 0
      ? null
      : record(bounds, mirror, (canvas) => {
          const paint = fillPaint(colour.wClotFill);
          paint.setMaskFilter(Skia.MaskFilter.MakeBlur(BlurStyle.Normal, CLOT_BLUR, true));
          dotsOn(canvas, web.clots, paint);
        });
  return { bounds, silk, glint, clots };
}

export function drapePictures(swags: Drape, tokens: Tokens): WebPictures {
  const { colour, size } = tokens;
  const bounds = extent([swags.d, swags.loose], [], swags.width, swags.height, false);
  const silk = record(bounds, null, (canvas) => {
    strokeOn(canvas, swags.d, strokePaint(colour.drapePathStroke, size.drapePathStrokeWidth));
    strokeOn(canvas, swags.loose, strokePaint(colour.drapeWLooseStroke, size.drapeWLooseStrokeWidth));
  });
  return { bounds, silk, glint: null, clots: null };
}
