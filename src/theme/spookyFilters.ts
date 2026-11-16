/**
 * The CSS `filter` values of design/spooky.css that the spiders and dust puffs are drawn through.
 * The token generator reads `box-shadow`, not `filter`, so these are written out here, beside the
 * generated tokens, with the rule each one comes from.
 */

/** A CSS `drop-shadow(dx dy blur colour)`, with the colour split into its RGB and its alpha. */
export interface DropShadowFilter {
  readonly dx: number;
  readonly dy: number;
  /** The CSS blur radius; the Gaussian's standard deviation is half of it. */
  readonly blur: number;
  readonly colour: string;
  readonly opacity: number;
}

export const SPIDER_SHADOWS = {
  /** `.dangle .spdr{filter:drop-shadow(0 0 1.2px rgba(236,228,210,.5))}`: silk-pale glow. */
  dangle: { dx: 0, dy: 0, blur: 1.2, colour: 'rgb(236,228,210)', opacity: 0.5 },
  /** `.crawl{filter:drop-shadow(1.5px 2.5px 1.5px rgba(0,0,0,.6))}`. */
  crawl: { dx: 1.5, dy: 2.5, blur: 1.5, colour: 'rgb(0,0,0)', opacity: 0.6 },
  /** `.sit{filter:drop-shadow(1px 2px 1.5px rgba(0,0,0,.6))}`. */
  sit: { dx: 1, dy: 2, blur: 1.5, colour: 'rgb(0,0,0)', opacity: 0.6 },
} as const satisfies Record<string, DropShadowFilter>;

/** `.puff{filter:blur(2px)}`: a Gaussian with a standard deviation of 2 pt. */
export const PUFF_BLUR = 2;
