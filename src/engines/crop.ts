/** A source rectangle in image pixels, measured from the image's top-left corner. */
export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Output sizes and JPEG quality of the two crops in `app.js`. */
export const FACE_PHOTO_SIZE = 192;
export const COVER_PHOTO_SIZE = { width: 240, height: 360 } as const;
export const PHOTO_JPEG_QUALITY = 0.86;

/**
 * The face photo crop (22.7), as `app.js` line 289: a square of side min(w, h), centred across, with
 * its top 0.3 × (h − s) down for a tall photo (to keep the head) and 0.5 × (h − s) otherwise.
 */
export function squareCropRect(w: number, h: number): CropRect {
  const s = Math.min(w, h);
  return { x: (w - s) / 2, y: (h - s) * (h > w ? 0.3 : 0.5), width: s, height: s };
}

/**
 * The cover crop (57.8), as `app.js` line 484: the largest 2 : 3 rectangle centred on the image.
 * The height is capped at h so float rounding can never reach past the image's edge.
 */
export function coverCropRect(w: number, h: number): CropRect {
  const cw = Math.min(w, (h * 2) / 3);
  const ch = Math.min(h, cw * 1.5);
  return { x: (w - cw) / 2, y: (h - ch) / 2, width: cw, height: ch };
}
