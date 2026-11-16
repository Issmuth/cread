/**
 * The pixels the Spine_Colourist reads (Requirement 15.1, 15.13).
 * The Skia adapter in `src/device/` implements `PixelSource`; Jest uses a pure-JS double.
 * Pure TypeScript: no React, React Native or DOM imports.
 */

/** Width and height of the sample `coverColours()` draws into (`W=64,H=96` in app.js). */
export const SAMPLE_WIDTH = 64;
export const SAMPLE_HEIGHT = 96;

/** Row-major RGBA, 4 bytes per pixel, rows read left to right from the top. */
export type RGBAImage = {
  readonly width: number;
  readonly height: number;
  readonly data: ArrayLike<number>;
};

/** A source rectangle in image pixels. */
export type SampleRect = { x: number; y: number; width: number; height: number };

/**
 * The part of a `width` × `height` image that is scaled to the 64 × 96 sample:
 * 4 %–96 % across and 3 %–97 % down, as `g.drawImage(img,w*.04,h*.03,w*.92,h*.94,0,0,W,H)`.
 */
export function sampleWindow(width: number, height: number): SampleRect {
  return { x: width * 0.04, y: height * 0.03, width: width * 0.92, height: height * 0.94 };
}

export interface PixelSource {
  /**
   * Decodes the uncropped image at `uri` (JPEG, PNG or HEIC, downscaled while decoding where possible)
   * and returns its 64 × 96 sample of `sampleWindow`. Resolves to `null` when the image cannot be decoded.
   */
  sample(uri: string): Promise<RGBAImage | null>;
}
