/**
 * Value types of the Theme_System tokens. No React Native import: the shapes are structurally
 * compatible with React Native's `BoxShadowValue` and text style props.
 */
import type { FontFamilyName, FontStyleName } from './fonts';

export type ThemeName = 'day' | 'spooky';

/** One `box-shadow` layer in React Native `boxShadow` form, 1 CSS px = 1 pt (3.3). */
export interface BoxShadowLayer {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly blurRadius: number;
  readonly spreadDistance: number;
  readonly color: string;
  readonly inset: boolean;
}

/** One `text-shadow` layer. */
export interface TextShadowLayer {
  readonly offsetX: number;
  readonly offsetY: number;
  readonly blurRadius: number;
  readonly color: string;
}

/**
 * A colour stop. `positions` are the CSS lengths as written (`'55%'`, `'8px'`, `'calc(100% - 14px)'`),
 * zero, one or two of them. A `$name` in a colour or length is a per-element value the drawing
 * component supplies, as the Prototype's script does through inline custom properties (e.g. `$acc`,
 * `$sp-lab`, `calc($p*1%)`).
 */
export interface GradientStop {
  readonly colour: string;
  readonly positions: readonly string[];
}

/** Placement of a background layer, as written in CSS (`position / size`, repeat keyword). */
interface LayerPlacement {
  readonly position?: string;
  readonly size?: string;
  readonly repeat?: string;
}

export interface LinearLayer extends LayerPlacement {
  readonly kind: 'linear';
  readonly repeating: boolean;
  /** CSS angle in degrees: 180 is top to bottom (the default), 90 is left to right. */
  readonly angle: number;
  readonly stops: readonly GradientStop[];
}

export interface RadialLayer extends LayerPlacement {
  readonly kind: 'radial';
  readonly repeating: boolean;
  readonly shape: 'circle' | 'ellipse';
  /** Size keyword or lengths, e.g. `'closest-side'`, `'130% 100%'`; absent means farthest-corner. */
  readonly extent?: string;
  /** Centre, e.g. `'35% 30%'`. */
  readonly at: string;
  readonly stops: readonly GradientStop[];
}

export interface ConicLayer extends LayerPlacement {
  readonly kind: 'conic';
  readonly stops: readonly GradientStop[];
}

/** A baked texture tile (`--tex`, `--wood`, `--grain`, ...) or Ornament image (Requirement 8). */
export interface TextureLayer extends LayerPlacement {
  readonly kind: 'texture';
  readonly name: string;
}

/** An image the element supplies at run time, e.g. a cover (`--cover`) or the reader's photo (`--me`). */
export interface RuntimeLayer extends LayerPlacement {
  readonly kind: 'runtime';
  readonly name: string;
}

/** The background colour under the image layers. */
export interface ColourLayer {
  readonly kind: 'colour';
  readonly colour: string;
}

export type BackgroundLayer = LinearLayer | RadialLayer | ConicLayer | TextureLayer | RuntimeLayer | ColourLayer;

/** A gradient token: every background layer of the Prototype declaration, top layer first (3.4). */
export type GradientToken = readonly BackgroundLayer[];

export type TextRole = 'display' | 'ui' | 'book' | 'typed' | 'wordmark';

export type TextTransform = 'none' | 'uppercase' | 'lowercase' | 'capitalize';

/** A text style as the CSS cascade computes it, 1 CSS px = 1 pt (6.4). */
export interface TextStyleSpec {
  readonly role: TextRole;
  readonly family: FontFamilyName;
  /** The CSS weight asked for; the face drawn is `resolveFont(family, weight, style)` (6.9). */
  readonly weight: number;
  readonly style: FontStyleName;
  readonly fontSize: number;
  /** Absent where the CSS sets no line height. */
  readonly lineHeight?: number;
  /** In pt (CSS em times the font size). */
  readonly letterSpacing?: number;
  readonly textTransform?: TextTransform;
  readonly textShadow?: readonly TextShadowLayer[];
}

export interface TextStyleToken extends TextStyleSpec {
  /** The registered font family name of the bundled face (6.3). */
  readonly fontFamily: string;
}
