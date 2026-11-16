/**
 * The bundled font files, keyed by the name the Font_Loader registers each one under (6.1, 6.2, 6.3).
 *
 * Every key is `faceName(family, weight, style)` of one entry in `BUNDLED_FACES` (fonts.ts), and every
 * file in `assets/fonts/` is named after its key. The files are the static TTFs that the Google Fonts
 * CSS API serves for the Prototype's font link in `design/index.html`, plus Literata 400 Italic and
 * Courier Prime 400 and 700; their OFL licences are in `assets/fonts/licenses/`.
 */

const files = {
  'Orbitron-500': require('../../assets/fonts/Orbitron-500.ttf'),
  'Orbitron-700': require('../../assets/fonts/Orbitron-700.ttf'),
  'Orbitron-800': require('../../assets/fonts/Orbitron-800.ttf'),
  'Montserrat-500': require('../../assets/fonts/Montserrat-500.ttf'),
  'Montserrat-600': require('../../assets/fonts/Montserrat-600.ttf'),
  'Montserrat-700': require('../../assets/fonts/Montserrat-700.ttf'),
  'Literata-400': require('../../assets/fonts/Literata-400.ttf'),
  'Literata-600': require('../../assets/fonts/Literata-600.ttf'),
  'Literata-400Italic': require('../../assets/fonts/Literata-400Italic.ttf'),
  'Lexend-400': require('../../assets/fonts/Lexend-400.ttf'),
  'Lexend-600': require('../../assets/fonts/Lexend-600.ttf'),
  'AtkinsonHyperlegible-400': require('../../assets/fonts/AtkinsonHyperlegible-400.ttf'),
  'AtkinsonHyperlegible-700': require('../../assets/fonts/AtkinsonHyperlegible-700.ttf'),
  'Cinzel-600': require('../../assets/fonts/Cinzel-600.ttf'),
  'Cinzel-700': require('../../assets/fonts/Cinzel-700.ttf'),
  'Cinzel-800': require('../../assets/fonts/Cinzel-800.ttf'),
  'Cinzel-900': require('../../assets/fonts/Cinzel-900.ttf'),
  'CinzelDecorative-700': require('../../assets/fonts/CinzelDecorative-700.ttf'),
  'CinzelDecorative-900': require('../../assets/fonts/CinzelDecorative-900.ttf'),
  'CourierPrime-400': require('../../assets/fonts/CourierPrime-400.ttf'),
  'CourierPrime-700': require('../../assets/fonts/CourierPrime-700.ttf'),
};

/** Registered name of a bundled Font_Face, e.g. `Orbitron-700` or `Literata-400Italic`. */
export type BundledFontName = keyof typeof files;

/** Metro asset id of each bundled font file, the map the Font_Loader passes to `expo-font`. */
export const FONT_ASSETS: Readonly<Record<BundledFontName, number>> = files;
