/**
 * Bundled font faces and CSS font matching (Requirements 6.1, 6.2, 6.3, 6.9).
 *
 * Pure module: no React Native import, so it can be unit and property tested.
 *
 * The 18 faces are the Google Fonts link in design/index.html, plus Literata 400 Italic for
 * `.scrap` (6.1). The Prototype's `--typed` font is Courier New, which Android lacks, so the
 * typed role uses Courier Prime: a monospaced slab-serif typewriter face with 400 and 700 (6.2).
 * Every face is registered under its own family name (6.3) so no weight or slant is synthesised.
 */

export type FontFamilyName =
  | 'Orbitron'
  | 'Montserrat'
  | 'Literata'
  | 'Lexend'
  | 'Atkinson Hyperlegible'
  | 'Cinzel'
  | 'Cinzel Decorative'
  | 'Courier Prime';

export type FontStyleName = 'normal' | 'italic';

export interface BundledFace {
  readonly family: FontFamilyName;
  readonly weight: number;
  readonly style: FontStyleName;
  /** The family name the Font_Loader registers this one file under. */
  readonly name: string;
}

/** Registered name of one face, e.g. `Orbitron-700`, `Literata-400Italic`. */
export function faceName(family: FontFamilyName, weight: number, style: FontStyleName): string {
  return `${family.replace(/\s+/g, '')}-${weight}${style === 'italic' ? 'Italic' : ''}`;
}

const face = (family: FontFamilyName, weight: number, style: FontStyleName = 'normal'): BundledFace => ({
  family,
  weight,
  style,
  name: faceName(family, weight, style),
});

export const BUNDLED_FACES: readonly BundledFace[] = [
  face('Orbitron', 500),
  face('Orbitron', 700),
  face('Orbitron', 800),
  face('Montserrat', 500),
  face('Montserrat', 600),
  face('Montserrat', 700),
  face('Literata', 400),
  face('Literata', 600),
  face('Literata', 400, 'italic'),
  face('Lexend', 400),
  face('Lexend', 600),
  face('Atkinson Hyperlegible', 400),
  face('Atkinson Hyperlegible', 700),
  face('Cinzel', 600),
  face('Cinzel', 700),
  face('Cinzel', 800),
  face('Cinzel', 900),
  face('Cinzel Decorative', 700),
  face('Cinzel Decorative', 900),
  face('Courier Prime', 400),
  face('Courier Prime', 700),
];

/**
 * CSS font-weight matching (CSS Fonts 4, 6.9) over a non-empty set of available weights.
 * - requested weight available: itself
 * - 400 to 500: nearest heavier up to 500, else nearest lighter, else nearest heavier
 * - above 500: nearest heavier, else nearest lighter
 * - below 400: nearest lighter, else nearest heavier
 */
export function matchWeight(requested: number, available: readonly number[]): number {
  if (available.length === 0) throw new Error('matchWeight: no weights available');
  if (available.includes(requested)) return requested;
  const heavier = available.filter((w) => w > requested).sort((a, b) => a - b);
  const lighter = available.filter((w) => w < requested).sort((a, b) => b - a);
  if (requested >= 400 && requested <= 500) {
    const upTo500 = heavier.filter((w) => w <= 500);
    if (upTo500.length > 0) return upTo500[0];
    if (lighter.length > 0) return lighter[0];
    return heavier[0];
  }
  if (requested > 500) return heavier.length > 0 ? heavier[0] : lighter[0];
  return lighter.length > 0 ? lighter[0] : heavier[0];
}

/** The bundled face CSS font matching picks for a family, weight and style. */
export function resolveFace(family: FontFamilyName, weight: number, style: FontStyleName = 'normal'): BundledFace {
  const ofFamily = BUNDLED_FACES.filter((f) => f.family === family);
  // Style is matched before weight. An italic request with no italic face uses the upright faces (no synthesis).
  const sameStyle = ofFamily.filter((f) => f.style === style);
  const pool = sameStyle.length > 0 ? sameStyle : ofFamily;
  const w = matchWeight(
    weight,
    pool.map((f) => f.weight),
  );
  const hit = pool.find((f) => f.weight === w);
  if (!hit) throw new Error(`resolveFace: no face for ${family} ${weight} ${style}`);
  return hit;
}

/** Registered font name for a family, weight and style (6.3, 6.9). */
export function resolveFont(family: FontFamilyName, weight: number, style: FontStyleName = 'normal'): string {
  return resolveFace(family, weight, style).name;
}
