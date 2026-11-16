/**
 * The Day_Theme and Spooky_Theme token sets (Requirements 3.1 to 3.5, 3.9, 3.10, 6.2, 6.4 to 6.6, 6.8).
 *
 * Every value comes from the Prototype's CSS through the tables in ./generated (written by
 * `npm run tokens`, see scripts/gen-tokens.ts). The Spooky_Theme set is the Day_Theme set with the
 * Prototype's spooky overrides spread over it, so a token the Prototype does not override holds its
 * Day_Theme value and both sets have the same keys (3.2).
 */
import { resolveFont, type FontFamilyName } from './fonts';
import { DAY_COLOURS, SPOOKY_COLOURS, type RuleColourKey } from './generated/colours';
import { DAY_GRADIENTS, SPOOKY_GRADIENTS, type GradientKey } from './generated/gradients';
import { DAY_PALETTE, SPOOKY_PALETTE, type PaletteKey } from './generated/palette';
import { DAY_SHADOWS, SPOOKY_SHADOWS, type ShadowKey } from './generated/shadows';
import { DAY_SIZES, SPOOKY_SIZES, type SizeKey } from './generated/sizes';
import { DAY_TEXT, SPOOKY_TEXT, type TextStyleKey } from './generated/text';
import type { BoxShadowLayer, GradientToken, TextStyleSpec, TextStyleToken, ThemeName } from './types';

export type { GradientKey, PaletteKey, RuleColourKey, ShadowKey, SizeKey, TextStyleKey };

/**
 * Colour tokens: the 17 palette colours and 4 RGB triplets of `:root` / `html.spooky` (3.1), then one
 * per colour a Prototype rule applies, named after its selector and property (3.9), for example
 * `libcardBackground`, `stampColor`, `questNextQuestBorderTopColor`.
 */
export type ColourKey = PaletteKey | RuleColourKey;

export type FontRole = 'display' | 'ui' | 'book' | 'typed';

/** The maximum interface text scale multiplier (3.10, 73.2). */
export const MAX_FONT_SCALE = 2.0;

export interface Tokens {
  readonly colour: Readonly<Record<ColourKey, string>>;
  /** The first family of each Prototype font stack; `typed` is Courier Prime (6.2). */
  readonly font: Readonly<Record<FontRole, FontFamilyName>>;
  readonly text: Readonly<Record<TextStyleKey, TextStyleToken>>;
  readonly shadow: Readonly<Record<ShadowKey, readonly BoxShadowLayer[]>>;
  readonly gradient: Readonly<Record<GradientKey, GradientToken>>;
  /** Sizes, spacings, border widths, radii and press offsets in pt, 1 CSS px = 1 pt (3.5). */
  readonly size: Readonly<Record<SizeKey, number>>;
  readonly maxFontScale: typeof MAX_FONT_SCALE;
}

/** Adds the registered face of each text style (6.3, 6.5, 6.9). */
function withFaces(specs: Readonly<Record<TextStyleKey, TextStyleSpec>>): Record<TextStyleKey, TextStyleToken> {
  const out = {} as Record<TextStyleKey, TextStyleToken>;
  for (const key of Object.keys(specs) as TextStyleKey[]) {
    const spec = specs[key];
    out[key] = { ...spec, fontFamily: resolveFont(spec.family, spec.weight, spec.style) };
  }
  return out;
}

const DAY_FONT: Readonly<Record<FontRole, FontFamilyName>> = {
  display: 'Orbitron',
  ui: 'Montserrat',
  book: 'Literata',
  typed: 'Courier Prime',
};

export const dayTokens: Tokens = {
  colour: { ...DAY_PALETTE, ...DAY_COLOURS },
  font: DAY_FONT,
  text: withFaces(DAY_TEXT),
  shadow: DAY_SHADOWS,
  gradient: DAY_GRADIENTS,
  size: DAY_SIZES,
  maxFontScale: MAX_FONT_SCALE,
};

export const spookyTokens: Tokens = {
  ...dayTokens,
  colour: { ...dayTokens.colour, ...SPOOKY_PALETTE, ...SPOOKY_COLOURS },
  // html.spooky: --display: Cinzel, ...
  font: { ...DAY_FONT, display: 'Cinzel' },
  text: withFaces({ ...DAY_TEXT, ...SPOOKY_TEXT }),
  shadow: { ...dayTokens.shadow, ...SPOOKY_SHADOWS },
  gradient: { ...dayTokens.gradient, ...SPOOKY_GRADIENTS },
  size: { ...dayTokens.size, ...SPOOKY_SIZES },
};

export const TOKENS: Readonly<Record<ThemeName, Tokens>> = { day: dayTokens, spooky: spookyTokens };
