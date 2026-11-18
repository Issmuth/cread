/**
 * The geometry of a bare Spine (Requirement 14): its corners and where its title is printed. Every
 * Spine is plain cloth now, as a front cover is a plain picture: no bands, hubs, rules, lattice or
 * labels, only the cloth, its grain, its roundness and the title printed in the title colour. Pure:
 * no React or React Native import.
 */
import { titleEndPadding, titleLabelMax } from '@/engines/spineText';
import type { SizeKey, TextStyleKey, Tokens } from '@/theme/tokens';

import type { Corners } from './Surface';

/** The title's type: `.spine.tinted span`. */
export const SPINE_TITLE_STYLE: TextStyleKey = 'spineTintedSpan';

/** Corner radii. CSS gives `5px 5px 1px 1px / 7px 7px 1px 1px`; React Native has round corners only, so the horizontal radii are used. */
export function spineCorners(size: Readonly<Record<SizeKey, number>>): Corners {
  return { tl: size.spineBorderTopLeftRadius, tr: size.spineBorderTopRightRadius, br: size.spineBorderBottomRightRadius, bl: size.spineBorderBottomLeftRadius };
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
