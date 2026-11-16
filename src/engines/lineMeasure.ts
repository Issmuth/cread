/**
 * The Reader_Screen's `TextMeasurer` (design "Pagination (36)"): a line's width is the sum of its
 * words' advance widths plus one space and the word spacing (`--rw`) per gap, plus the letter
 * spacing (`--rk`) after every character, as CSS lays out `.page` text. Word widths come from an
 * injected source (Skia font advances on a device, a fixed-width fake in tests) and are cached, so
 * the greedy line breaker can measure growing lines cheaply.
 *
 * Pure TypeScript: no React, React Native or DOM imports.
 */
import { isSpaceCode, type TextMeasurer } from './pagination';

export interface LineSpacing {
  /** Extra space after every character, in pt (`letter-spacing`). */
  readonly letterSpacing: number;
  /** Extra space added to every gap between words, in pt (`word-spacing`). */
  readonly wordSpacing: number;
}

export interface LineMeasurer extends TextMeasurer {
  /** The drawn width of one gap between words: a space plus the word spacing. */
  readonly gapWidth: number;
}

export function createLineMeasurer(
  widthOf: (word: string) => number,
  spaceWidth: number,
  spacing: LineSpacing,
): LineMeasurer {
  const cache = new Map<string, number>();
  const word = (w: string): number => {
    let width = cache.get(w);
    if (width === undefined) {
      width = widthOf(w);
      cache.set(w, width);
    }
    return width;
  };
  const gapWidth = spaceWidth + spacing.wordSpacing;
  return {
    gapWidth,
    measureLine(text: string): number {
      let width = 0;
      let o = 0;
      const len = text.length;
      let words = 0;
      while (o < len) {
        while (o < len && isSpaceCode(text.charCodeAt(o))) o++;
        if (o >= len) break;
        const s = o;
        while (o < len && !isSpaceCode(text.charCodeAt(o))) o++;
        width += word(text.slice(s, o));
        words++;
      }
      return width + Math.max(0, words - 1) * gapWidth + len * spacing.letterSpacing;
    },
  };
}
