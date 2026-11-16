/**
 * Spine_Colourist (Requirement 15): the cloth and title colours of a Spine, taken from a cover.
 * Exact port of `coverColours()` in design/app.js, starting from its 64 × 96 sample.
 * Pure TypeScript: no React, React Native or DOM imports.
 */
import {
  chroma,
  contrast,
  fromLab,
  labDistance,
  relativeLuminance,
  toHex,
  toLab,
  type Lab,
  type RGB,
} from './labColour';
import type { PixelSource, RGBAImage } from './pixelSource';

export type SpineColours = { kind: 'found'; cloth: string; title: string };
export type NoColours = { kind: 'none' };
export type ColouristResult = SpineColours | NoColours;

/** Fallback title colours (15.4). */
export const CREAM: RGB = [239, 230, 210];
export const INK: RGB = [28, 22, 17];

/** Lab_Distance below which a bin joins a Colour_Group (15.1). */
const GROUP_DISTANCE = 16;
/** Title colour requirements (15.3) and the readable contrast target (15.5). */
const MIN_TITLE_SHARE = 0.004;
const MIN_TITLE_CONTRAST = 1.5;
const MAX_SCORED_CONTRAST = 2.5;
const TARGET_CONTRAST = 3.4;
const LIGHTNESS_STEP = 2;
const MAX_STEPS = 50;

type Bin = { sum: [number, number, number, number]; first: number };
type Group = { firstLab: Lab; sum: [number, number, number, number]; order: number };
type ScoredGroup = { rgb: RGB; lab: Lab; share: number; order: number };

/** Bins every pixel with alpha ≥ 128 by the top 5 bits of each channel, in first-appearance order. */
function binPixels(px: ArrayLike<number>): { bins: Bin[]; all: number } {
  const byKey = new Map<number, Bin>();
  let all = 0;
  for (let i = 0; i + 3 < px.length; i += 4) {
    if (px[i + 3] < 128) continue;
    all++;
    const k = ((px[i] >> 3) << 10) | ((px[i + 1] >> 3) << 5) | (px[i + 2] >> 3);
    const b = byKey.get(k);
    if (b) {
      b.sum[0] += px[i];
      b.sum[1] += px[i + 1];
      b.sum[2] += px[i + 2];
      b.sum[3]++;
    } else {
      byKey.set(k, { sum: [px[i], px[i + 1], px[i + 2], 1], first: byKey.size });
    }
  }
  return { bins: [...byKey.values()], all };
}

/** Merges bins, most pixels first, into Colour_Groups at Lab_Distance < 16 from each group's first bin. */
function formGroups(bins: Bin[], all: number): ScoredGroup[] {
  const sorted = bins.slice().sort((p, q) => q.sum[3] - p.sum[3] || p.first - q.first);
  const groups: Group[] = [];
  for (const b of sorted) {
    const n = b.sum[3];
    const lab = toLab([b.sum[0] / n, b.sum[1] / n, b.sum[2] / n]);
    const near = groups.find((g) => labDistance(g.firstLab, lab) < GROUP_DISTANCE);
    if (near) {
      for (let k = 0; k < 4; k++) near.sum[k] += b.sum[k];
    } else {
      groups.push({ firstLab: lab, sum: [b.sum[0], b.sum[1], b.sum[2], n], order: groups.length });
    }
  }
  return groups
    .map((g) => {
      const rgb: RGB = [g.sum[0] / g.sum[3], g.sum[1] / g.sum[3], g.sum[2] / g.sum[3]];
      return { rgb, lab: toLab(rgb), share: g.sum[3] / all, order: g.order };
    })
    .sort((p, q) => q.share - p.share || p.order - q.order);
}

/** The best-scoring title group (15.3), or the cream/ink fallback (15.4). */
function chooseTitle(groups: ScoredGroup[], cloth: RGB): RGB {
  let title: RGB | null = null;
  let best = 0;
  for (const g of groups.slice(1)) {
    const k = contrast(g.rgb, cloth);
    if (g.share < MIN_TITLE_SHARE || k < MIN_TITLE_CONTRAST) continue;
    const s = Math.sqrt(g.share) * (0.25 + chroma(g.lab) / 30) * Math.min(k, MAX_SCORED_CONTRAST);
    if (s > best) {
      best = s;
      title = g.rgb;
    }
  }
  if (title) return title;
  return contrast(CREAM, cloth) > contrast(INK, cloth) ? CREAM : INK;
}

/**
 * Moves the title's Lab lightness by 2 per step, away from the cloth, keeping a and b,
 * until its Contrast_Ratio with the cloth is at least 3.4 or the lightness reaches 0 or 100 (15.5).
 */
export function adjustTitle(title: RGB, cloth: RGB): RGB {
  let acc = title;
  const L = toLab(acc);
  const step = relativeLuminance(acc) > relativeLuminance(cloth) ? LIGHTNESS_STEP : -LIGHTNESS_STEP;
  for (let i = 0; i < MAX_STEPS && contrast(acc, cloth) < TARGET_CONTRAST; i++) {
    L[0] = Math.max(0, Math.min(100, L[0] + step));
    acc = fromLab(L);
    if (L[0] === 0 || L[0] === 100) break;
  }
  return acc;
}

/** Cloth and title colours of a 64 × 96 cover sample, or "no colours" when no pixel has alpha ≥ 128 (15.11). */
export function colourise(image: RGBAImage): ColouristResult {
  const { bins, all } = binPixels(image.data);
  if (all === 0) return { kind: 'none' };
  const groups = formGroups(bins, all);
  const cloth = groups[0].rgb;
  const title = adjustTitle(chooseTitle(groups, cloth), cloth);
  return { kind: 'found', cloth: toHex(cloth), title: toHex(title) };
}

/** Samples the uncropped image at `uri` and colours it; an undecodable image gives "no colours" (15.11). */
export async function colouriseUri(source: PixelSource, uri: string): Promise<ColouristResult> {
  let image: RGBAImage | null;
  try {
    image = await source.sample(uri);
  } catch {
    return { kind: 'none' };
  }
  return image ? colourise(image) : { kind: 'none' };
}
