/**
 * What each Binding draws on a Spine, from the "bindings" section of design/app.css (Requirement 14),
 * as data for `Spine` and `SpineTitle`. Pure: no React or React Native import.
 *
 * Every Spine is tinted (`bindSpine` calls `tint()` for every book with colours), so the cascade's
 * `--foil` is the title colour, `--lab` the derived label colour, `--sp-lat` drawn in the title colour
 * and `--lab2` the twin's darker label: `spineRecolour` swaps those into the generated tokens, which
 * hold the untinted defaults (`#d9b46a`, `#6b1712`, `rgba(217,180,106,.8)`, `#420e0b`).
 */
import type { SpineBinding, SpineOrnament } from '@/domain';
import { titleEndPadding, titleLabelMax, type SpinePaint } from '@/engines/spineText';
import type { GradientKey, ShadowKey, SizeKey, TextStyleKey, Tokens } from '@/theme/tokens';
import type { BoxShadowLayer, GradientToken } from '@/theme/types';

import type { Corners } from './Surface';

/** `--deco` of each Binding; the cloth with bands when none is given. */
const DECO: Readonly<Record<SpineBinding | 'cloth', GradientKey>> = {
  cloth: 'spineDeco',
  hubs: 'spineBHubsDeco',
  calf: 'spineBCalfDeco',
  gilt: 'spineBGiltDeco',
  pb: 'spineBPbDeco',
  lat: 'spineBLatDeco',
  twin: 'spineBTwinDeco',
};

export const decoKey = (binding?: SpineBinding): GradientKey => DECO[binding ?? 'cloth'];

/** `--curve`: `.spine.tinted`'s lighter shading, except the paperback's own. */
export const curveKey = (binding?: SpineBinding): GradientKey => (binding === 'pb' ? 'spineBPbCurve' : 'spineTintedCurve');

/** Corner radii. CSS gives `5px 5px 1px 1px / 7px 7px 1px 1px` (6/9 on hubs and calf); React Native has round corners only, so the horizontal radii are used. */
export function spineCorners(size: Readonly<Record<SizeKey, number>>, binding?: SpineBinding): Corners {
  const p = binding === 'hubs' ? 'spineBHubs' : binding === 'calf' ? 'spineBCalf' : binding === 'pb' ? 'spineBPb' : 'spine';
  const k = (corner: string): number => size[`${p}Border${corner}Radius` as SizeKey];
  return { tl: k('TopLeft'), tr: k('TopRight'), br: k('BottomRight'), bl: k('BottomLeft') };
}

export function spineRecolour(paint: SpinePaint): Readonly<Record<string, string>> {
  return {
    '#d9b46a': paint.title,
    'rgba(217,180,106,0.8)': paint.title,
    $acc: paint.title,
    '#6b1712': paint.label,
    '#420e0b': paint.secondLabel,
  };
}

/** The Ornament stamped by a Binding's `--deco` texture layers; `orn` absent is the star, `0` none. */
export function ornamentKind(orn?: SpineOrnament): 'a' | 'b' | 'c' | null {
  return orn === '0' ? null : (orn ?? 'a');
}

/** The texture layers (Ornaments) of a `--deco` token. */
export const ornamentLayers = (deco: GradientToken) => deco.filter((l) => l.kind === 'texture');

/** How a Binding sets its title label (`.spine span` and the Binding's `span` rule). */
export interface LabelLook {
  readonly text: TextStyleKey;
  /** Label filled with `--lab` (cloth, hubs, calf, lat, twin). */
  readonly filled: boolean;
  /** `--sp-leaf` over the label colour (hubs, calf, twin). */
  readonly leaf?: GradientKey;
  /** The label's box-shadow frame, recoloured; absent where `box-shadow: none`. */
  readonly frame?: ShadowKey;
  /** `justify-self: stretch`: the label spans the Spine and its line height is the Spine's width. */
  readonly stretch: boolean;
  readonly radius: number;
  readonly marginTop: number;
  readonly marginBottom: number;
  /** `align-self: start` (twin) instead of centred along the Spine. */
  readonly alignStart: boolean;
  /** The two-layer stamped shadow of `.spine.b-gilt span` instead of `--sp-tsh`. */
  readonly stamped: boolean;
}

export function labelLook(tokens: Tokens, binding?: SpineBinding): LabelLook {
  const s = tokens.size;
  const base = { filled: true, stretch: false, radius: s.spineSpanBorderRadius, marginTop: 0, marginBottom: 0, alignStart: false, stamped: false };
  switch (binding) {
    case 'hubs':
      return { ...base, text: 'spineBHubsSpan', leaf: 'spineBHubsSpan', frame: 'spineBHubsSpan', stretch: true, radius: s.spineBHubsSpanBorderRadius };
    case 'calf':
      return { ...base, text: 'spineBCalfSpan', leaf: 'spineBCalfSpan', frame: 'spineBCalfSpan', stretch: true, radius: s.spineBCalfSpanBorderRadius, marginBottom: s.spineBCalfSpanMarginBottom };
    case 'twin':
      return { ...base, text: 'spineBTwinSpan', leaf: 'spineBTwinSpan', frame: 'spineBTwinSpan', stretch: true, radius: s.spineBTwinSpanBorderRadius, marginTop: s.spineBTwinSpanMarginTop, alignStart: true };
    case 'gilt':
      return { ...base, text: 'spineBGiltSpan', filled: false, marginTop: s.spineBGiltSpanMarginTop, stamped: true };
    case 'pb':
      return { ...base, text: 'spineBPbSpan', filled: false, marginTop: s.spineBPbSpanMarginTop };
    case 'lat':
      return { ...base, text: 'spineTintedSpan', frame: 'spineBLatSpan', marginTop: s.spineBLatSpanMarginTop };
    default:
      return { ...base, text: 'spineTintedSpan', frame: 'spineTintedSpan' };
  }
}

export interface LabelBox {
  readonly left: number;
  readonly top: number;
  /** Across the Spine: the line height. */
  readonly thickness: number;
  /** Along the Spine: title plus end paddings, at most the label's maximum length. */
  readonly length: number;
  readonly pad: number;
}

/**
 * Where the label sits on a `w` × `h` Spine for a title run `run` pt long at `fontSize` (`display: grid;
 * place-items: center`, the Binding's margins and `max-height`). A label's thickness is its line
 * height: the Spine's width where it stretches, else the text style's line height scaled with the
 * fitted size (`line-height: 1.7` is relative to the font size).
 */
export function labelBox(look: LabelLook, tokens: Tokens, binding: SpineBinding | undefined, w: number, h: number, run: number, fontSize: number): LabelBox {
  const pad = titleEndPadding(binding);
  const length = Math.max(0, Math.min(run + 2 * pad, titleLabelMax(h, binding)));
  const text = tokens.text[look.text];
  const thickness = look.stretch ? w : ((text.lineHeight ?? text.fontSize) / text.fontSize) * fontSize;
  const top = look.alignStart
    ? look.marginTop
    : look.marginTop + (h - look.marginTop - look.marginBottom - length) / 2;
  return { left: (w - thickness) / 2, top, thickness, length, pad };
}

/** A shadow token with the tinted colours swapped in. */
export function recolourShadow(layers: readonly BoxShadowLayer[], recolour: Readonly<Record<string, string>>): BoxShadowLayer[] {
  return layers.map((l) => ({ ...l, color: recolour[l.color] ?? l.color }));
}
