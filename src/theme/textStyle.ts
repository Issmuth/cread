/**
 * Text style token to React Native text style (6.3, 6.4, 6.7). Pure: no React Native import; the
 * result is structurally a React Native `TextStyle`.
 *
 * The weight and slant are in the registered face name (`Orbitron-700`), so no `fontWeight` or
 * `fontStyle` is set and nothing is synthesised. If the Font_Loader reports the face as failed, the
 * style drops `fontFamily` (the platform default font) and sets the face's own weight and style
 * instead (6.7). React Native draws one text shadow, so only a single-layer `text-shadow` is mapped
 * here; a component whose Prototype text has several layers (the wordmark, gilt spine titles) draws
 * the extra layers itself.
 */
import { resolveFace, type FontStyleName } from './fonts';
import type { TextStyleToken, TextTransform } from './types';

/** The CSS weights React Native accepts as `fontWeight` strings. */
export type FontWeightValue = '100' | '200' | '300' | '400' | '500' | '600' | '700' | '800' | '900';

export interface NativeTextStyle {
  /** Absent when the face failed to load: the platform default font draws the text. */
  fontFamily?: string;
  /** Set only on the fallback path, to the failed face's weight. */
  fontWeight?: FontWeightValue;
  /** Set only on the fallback path, to the failed face's style. */
  fontStyle?: FontStyleName;
  fontSize: number;
  lineHeight?: number;
  letterSpacing?: number;
  textTransform?: TextTransform;
  textShadowOffset?: { width: number; height: number };
  textShadowRadius?: number;
  textShadowColor?: string;
}

const NO_FAILED_FACES: ReadonlySet<string> = new Set();

/**
 * @param failedFaces registered names of faces the Font_Loader could not load (`fontRegistrySnapshot().failed`).
 */
export function nativeTextStyle(token: TextStyleToken, failedFaces: ReadonlySet<string> = NO_FAILED_FACES): NativeTextStyle {
  const style: NativeTextStyle = { fontSize: token.fontSize };
  if (failedFaces.has(token.fontFamily)) {
    const face = resolveFace(token.family, token.weight, token.style);
    style.fontWeight = String(face.weight) as FontWeightValue;
    style.fontStyle = face.style;
  } else {
    style.fontFamily = token.fontFamily;
  }
  if (token.lineHeight !== undefined) style.lineHeight = token.lineHeight;
  if (token.letterSpacing !== undefined) style.letterSpacing = token.letterSpacing;
  if (token.textTransform !== undefined) style.textTransform = token.textTransform;
  const shadow = token.textShadow;
  if (shadow !== undefined && shadow.length === 1) {
    const [layer] = shadow;
    style.textShadowOffset = { width: layer.offsetX, height: layer.offsetY };
    style.textShadowRadius = layer.blurRadius;
    style.textShadowColor = layer.color;
  }
  return style;
}
