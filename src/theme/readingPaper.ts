/**
 * The reading aids' paper and type (Requirements 37.1, 42.1, 42.3, 42.5), from app.css:
 *
 *   .page{--rf:var(--book);--rs:19px;--rl:1.62;--rk:0;--rw:0;--rp:0;--ri:1.5em}
 *   SPACE={tight:['1.45','0','0','0','1.5em'],normal:['1.62','0','0','0','1.5em'],
 *          wide:['1.95','.035em','.14em','.7em','0']}                                   (app.js:186)
 *   .aids-wrap[data-paper=night]{background:#262420} .aids-wrap[data-paper=night] .page{color:#e4d8c3}
 *   .aids-wrap[data-paper=contrast]{background:#fbf6ec} ... .page{color:#0f0e0d}
 *   .spooky .aids-wrap[data-paper=parchment]{background:#d8c8b2 var(--tex)} ... .page{color:#2b2824}
 *   .focus{--veil:rgba(216,200,178,.84)}  [data-paper=night] .focus{--veil:rgba(38,36,32,.86)}
 *   [data-paper=contrast] .focus{--veil:rgba(251,246,236,.86)}
 * Each veil is its paper's colour at that alpha, so the veils are derived from the paper tokens.
 *
 * The Reader_Screen's Aged paper is the theme's own page (`--paper` under `--tex`, `--ink` text), as
 * `#reader .page` has no `data-paper`; its line-focus veil is that paper at the parchment veil's 0.84.
 *
 * Pure: no React Native import.
 */
import type { AidPaper, AidSpacing, AidTypeface } from '@/state/aids';

import { resolveFont, type FontFamilyName } from './fonts';
import type { Tokens } from './tokens';

/** `--rf`: the family of each Typeface choice (index.html:704-706). */
export const AID_FAMILY: Readonly<Record<AidTypeface, FontFamilyName>> = {
  literata: 'Literata',
  atkinson: 'Atkinson Hyperlegible',
  lexend: 'Lexend',
};

/** `.page { font-weight }` is the body weight 400 of every reading face. */
export const READING_WEIGHT = 400;

export function readingFace(typeface: AidTypeface): string {
  return resolveFont(AID_FAMILY[typeface], READING_WEIGHT);
}

export interface SpacingPreset {
  /** `--rl`, line height as a multiple of the size. */
  readonly lineHeight: number;
  /** `--rk`, letter spacing in em. */
  readonly letterSpacing: number;
  /** `--rw`, word spacing in em. */
  readonly wordSpacing: number;
  /** `--rp`, space above a following paragraph in em. */
  readonly paragraphGap: number;
  /** `--ri`, first-line indent of a following paragraph in em. */
  readonly indent: number;
}

/** app.js:186 `SPACE` (42.3). */
export const SPACING: Readonly<Record<AidSpacing, SpacingPreset>> = {
  tight: { lineHeight: 1.45, letterSpacing: 0, wordSpacing: 0, paragraphGap: 0, indent: 1.5 },
  normal: { lineHeight: 1.62, letterSpacing: 0, wordSpacing: 0, paragraphGap: 0, indent: 1.5 },
  wide: { lineHeight: 1.95, letterSpacing: 0.035, wordSpacing: 0.14, paragraphGap: 0.7, indent: 0 },
};

/** `.focus { --h: calc(var(--rs) * var(--rl) * 3) }`: the band is three lines tall. */
export const FOCUS_LINES = 3;

/** The paper swatches of the Paper choice (`.sw --c`, index.html:713): each paper's own colour. */
export function paperSwatch(tokens: Tokens, paper: AidPaper): string {
  const c = tokens.colour;
  if (paper === 'night') return c.aidsWrapPaperNightBackground;
  if (paper === 'contrast') return c.aidsWrapPaperContrastBackground;
  return c.aidsWrapPaperParchmentBackground;
}

/** `--veil` alpha over Aged paper, and over Night and Sharp paper (the veil is the paper colour). */
const PARCHMENT_VEIL_ALPHA = 0.84;
const DARK_VEIL_ALPHA = 0.86;

export interface PaperLook {
  readonly background: string;
  readonly texture: boolean;
  readonly ink: string;
  readonly veil: string;
}

function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.replace(/(.)/g, '$1$1') : h.slice(0, 6);
  const n = parseInt(full, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}

/** The Aids_Screen preview's paper (`.aids-wrap[data-paper]`), the same in both themes. */
export function previewPaper(tokens: Tokens, paper: AidPaper): PaperLook {
  const c = tokens.colour;
  if (paper === 'night') {
    const background = c.aidsWrapPaperNightBackground;
    return { background, texture: false, ink: c.aidsWrapPaperNightPageColor, veil: hexToRgba(background, DARK_VEIL_ALPHA) };
  }
  if (paper === 'contrast') {
    const background = c.aidsWrapPaperContrastBackground;
    return { background, texture: false, ink: c.aidsWrapPaperContrastPageColor, veil: hexToRgba(background, DARK_VEIL_ALPHA) };
  }
  return {
    background: c.aidsWrapPaperParchmentBackground,
    texture: true,
    ink: c.aidsWrapPaperParchmentPageColor,
    veil: hexToRgba(c.aidsWrapPaperParchmentBackground, PARCHMENT_VEIL_ALPHA),
  };
}

/** The Reader_Screen's paper: Night and Sharp as the preview, Aged the theme's own page. */
export function readerPaper(tokens: Tokens, paper: AidPaper): PaperLook {
  if (paper !== 'parchment') return previewPaper(tokens, paper);
  const c = tokens.colour;
  return { background: c.paper, texture: true, ink: c.pageColor, veil: hexToRgba(c.paper, PARCHMENT_VEIL_ALPHA) };
}

/** The fade under the footer (`.read-foot { background: linear-gradient(transparent, var(--paper) 45%) }`). */
export function footFade(paperColour: string): string {
  return `linear-gradient(180deg, ${hexToRgba(paperColour, 0)} 0%, ${paperColour} 45%)`;
}
