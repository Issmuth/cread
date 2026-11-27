/**
 * The geometry of a Spine (Requirement 14): the shape of its head and where its title is printed.
 * Pure: no React or React Native import.
 */
import { domeRise } from '@/engines/bookArt';
import { titleEndPadding, titleLabelMax } from '@/engines/spineText';
import type { TextStyleKey, Tokens } from '@/theme/tokens';

/** The title's type: `.spine.tinted span`. */
export const SPINE_TITLE_STYLE: TextStyleKey = 'spineTintedSpan';

/**
 * The head of a Spine (UI review, 27 Nov 2026, after the user's reference shelf): square corners and
 * a shallow dome across the top, rising `domeRise(w)` in the middle, more on a thicker book. React
 * Native rounds corners on circles only, so the Spine is clipped by a view `2 × radius` wide whose top
 * corners are rounded by `radius`, centred on the Spine: across the Spine's own width that circle's
 * arc falls by the rise at the edges. `left` places the Spine inside that view. The radius stays
 * within the Spine's height, which a rounded corner cannot exceed.
 */
export function spineDome(w: number, h: number): { readonly radius: number; readonly left: number } {
  const rise = Math.max(0.5, domeRise(w));
  const radius = Math.min(h, (w * w) / (8 * rise) + rise / 2);
  return { radius, left: radius - w / 2 };
}

export interface LabelBox {
  readonly left: number;
  readonly top: number;
  /** Across the Spine: the line height. */
  readonly thickness: number;
  /** Along the Spine: title plus end paddings, at most the title's maximum length. */
  readonly length: number;
  readonly pad: number;
}

/**
 * Where the title is printed on a `w` × `h` Spine for a run `run` pt long at `fontSize`: centred
 * along and across the Spine (`display: grid; place-items: center`) and at most `max-height` long.
 * Its thickness is the text style's line height scaled with the fitted size (`line-height: 1.7` is
 * relative to the font size).
 */
export function labelBox(tokens: Tokens, w: number, h: number, run: number, fontSize: number): LabelBox {
  const pad = titleEndPadding();
  const length = Math.max(0, Math.min(run + 2 * pad, titleLabelMax(h)));
  const text = tokens.text[SPINE_TITLE_STYLE];
  const thickness = ((text.lineHeight ?? text.fontSize) / text.fontSize) * fontSize;
  return { left: (w - thickness) / 2, top: (h - length) / 2, thickness, length, pad };
}
