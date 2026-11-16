/** A seeded source of numbers in [0, 1), as returned by `rng(seed)`. */
export type Rng = () => number;

/**
 * The `rng()` of `spooky.js` (line 11) and `liquid.js` (line 25), ported unchanged:
 * a mulberry32 generator, so a seed gives the same sequence as in the Prototype.
 */
export const rng = (seed: number): Rng => () => {
  seed |= 0;
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
