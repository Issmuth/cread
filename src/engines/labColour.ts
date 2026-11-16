/**
 * sRGB <-> CIE Lab, Lab_Distance, relative luminance and Contrast_Ratio.
 * Exact port of `lin`, `luma`, `contrast`, `hex`, `rgbOf`, `toLab` and `fromLab` in design/app.js.
 * Pure TypeScript: no React, React Native or DOM imports.
 */

/** Red, green and blue on a 0–255 scale (not necessarily whole numbers). */
export type RGB = readonly [number, number, number];

/** CIE Lab: lightness L (0–100), a, b. */
export type Lab = [number, number, number];

/** sRGB channel (0–255) to linear light (`lin` in app.js). */
export function linearise(v: number): number {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

/** WCAG relative luminance (`luma` in app.js). */
export function relativeLuminance([r, g, b]: RGB): number {
  return 0.2126 * linearise(r) + 0.7152 * linearise(g) + 0.0722 * linearise(b);
}

/** WCAG Contrast_Ratio of two colours (`contrast` in app.js). */
export function contrast(p: RGB, q: RGB): number {
  const x = relativeLuminance(p);
  const y = relativeLuminance(q);
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

/** `#rrggbb`, lower case, each channel clamped to 0–255 and rounded (`hex` in app.js). */
export function toHex(c: RGB): string {
  return (
    '#' +
    c
      .map((v) =>
        Math.round(Math.max(0, Math.min(255, v)))
          .toString(16)
          .padStart(2, '0'),
      )
      .join('')
  );
}

/** `#rrggbb` to its channels (`rgbOf` in app.js). */
export function parseHex(h: string): RGB {
  return [
    parseInt(h.slice(1, 3), 16),
    parseInt(h.slice(3, 5), 16),
    parseInt(h.slice(5, 7), 16),
  ];
}

/** sRGB (0–255) to Lab, D65 white (`toLab` in app.js). */
export function toLab(c: RGB): Lab {
  const r = linearise(c[0]);
  const g = linearise(c[1]);
  const b = linearise(c[2]);
  const f = (t: number): number => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const X = f((r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.95047);
  const Y = f(r * 0.2126 + g * 0.7152 + b * 0.0722);
  const Z = f((r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.08883);
  return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)];
}

/** Lab to sRGB with each channel clamped to 0–255, not rounded (`fromLab` in app.js). */
export function fromLab([L, a, b]: Lab): RGB {
  const fy = (L + 16) / 116;
  const g = (t: number): number => (t > 0.206893 ? t * t * t : (t - 16 / 116) / 7.787);
  const X = g(fy + a / 500) * 0.95047;
  const Y = g(fy);
  const Z = g(fy - b / 200) * 1.08883;
  const s = (v: number): number =>
    255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(Math.max(v, 0), 1 / 2.4) - 0.055);
  const clamp = (v: number): number => Math.max(0, Math.min(255, s(v)));
  return [
    clamp(3.2406 * X - 1.5372 * Y - 0.4986 * Z),
    clamp(-0.9689 * X + 1.8758 * Y + 0.0415 * Z),
    clamp(0.0557 * X - 0.204 * Y + 1.057 * Z),
  ];
}

/** Lab_Distance: Euclidean distance in Lab (CIE76), as `Math.hypot` in `coverColours`. */
export function labDistance(p: Lab, q: Lab): number {
  return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
}

/** Chroma √(a² + b²) of a Lab colour. */
export function chroma(lab: Lab): number {
  return Math.hypot(lab[1], lab[2]);
}
