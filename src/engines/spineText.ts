/**
 * Spine paint and title fitting (Requirement 14.4, 14.5, 14.11).
 * `deriveSpinePaint` ports `tint()` in design/app.js; `fitTitleSize` ports `fitTitles()` with the
 * label sizes of the "bindings" section of design/app.css.
 * Pure TypeScript: no React, React Native or DOM imports.
 */
import type { SpineBinding } from '../domain/books';
import { parseHex, relativeLuminance, toHex } from './labColour';

/** `b` in `BOOKS`; `undefined` is the default cloth with bands. */
export type { SpineBinding };

/** An unblurred title shadow offset straight down. */
export type TitleShadow = { colour: string; opacity: number; offsetY: number };

export type SpinePaint = {
  cloth: string;
  title: string;
  /** `--sp-lab`: the cloth a shade further from the title. */
  label: string;
  /** `--lab2` of `b-twin`: `color-mix(in srgb, var(--lab) 62%, #000)`. */
  secondLabel: string;
  /** `--sp-tsh`; not used by `gilt`, which keeps its stamped two-shadow style. */
  shadow: TitleShadow;
};

/** `tint(el, [bg, acc])`: label colour and title shadow from the cloth and title colours. */
export function deriveSpinePaint(cloth: string, title: string): SpinePaint {
  const B = parseHex(cloth);
  const light = relativeLuminance(parseHex(title)) > relativeLuminance(B);
  const shade = (v: number): number => (light ? v * 0.72 : v + (255 - v) * 0.22);
  const label = toHex([shade(B[0]), shade(B[1]), shade(B[2])]);
  const lab = parseHex(label);
  return {
    cloth,
    title,
    label,
    secondLabel: toHex([lab[0] * 0.62, lab[1] * 0.62, lab[2] * 0.62]),
    shadow: light
      ? { colour: '#000000', opacity: 0.55, offsetY: 1 }
      : { colour: '#ffffff', opacity: 0.3, offsetY: 0.7 },
  };
}

/** Smallest title size, and the step `fitTitles()` shrinks by. */
export const MIN_TITLE_SIZE = 7.5;
const TITLE_STEP = 0.5;

/** Starting title size: `font: 700 8.5px` on `b-pb`, 9.5px on every other binding. */
export function titleStartSize(binding?: SpineBinding): number {
  return binding === 'pb' ? 8.5 : 9.5;
}

/** Padding at each end of the label: 6px on `hubs` and `twin`, 5px on the others. */
export function titleEndPadding(binding?: SpineBinding): number {
  return binding === 'hubs' || binding === 'twin' ? 6 : 5;
}

/** Height taken off the Spine for the label's `max-height: calc(100% - Npx)`. */
const LABEL_INSET: Record<SpineBinding | 'cloth', number> = {
  cloth: 40,
  hubs: 76,
  calf: 50,
  gilt: 44,
  pb: 30,
  lat: 62,
  twin: 62,
};

/** The label's maximum length on a Spine `spineHeight` pt tall. */
export function titleLabelMax(spineHeight: number, binding?: SpineBinding): number {
  return spineHeight - LABEL_INSET[binding ?? 'cloth'];
}

/** Length in pt of the title's run of text when set at `sizePt`. */
export type TitleMeasurer = (sizePt: number) => number;

/**
 * `fitTitles()`: from the binding's start size, step down by 0.5 pt while the title plus both end paddings
 * is more than 1 pt longer than `labelMax`, stopping at 7.5 pt (where an overlong title is cut off, 14.11).
 */
export function fitTitleSize(measure: TitleMeasurer, labelMax: number, binding?: SpineBinding): number {
  const pad = 2 * titleEndPadding(binding);
  let size = titleStartSize(binding);
  while (measure(size) + pad > labelMax + 1 && size > MIN_TITLE_SIZE) size -= TITLE_STEP;
  return size;
}
