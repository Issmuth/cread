/**
 * The Reader_Screen's text area and reading aids as a `PageFit` (36.3, 36.5, 37.1, 42.3): `.page`
 * padding 64 / 34 / 90 (206 at the top in Hunt_Mode, `.hunting .page`), `--rs`, `--rl`, `--rk`,
 * `--rw`, `--rp`, `--ri`, and a measurer for the chosen typeface.
 *
 * Lines are measured with the bundled face's own advance widths through Skia. Where Skia has no font
 * (the web build, or before the face has loaded) a conservative per-character width stands in, and
 * the layout key changes when the real measurer arrives, so the page is laid out again at the same
 * first character (36.6).
 */
import { Skia } from '@shopify/react-native-skia';
import { useMemo } from 'react';
import { useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { createLineMeasurer, type LineMeasurer } from '@/engines/lineMeasure';
import type { PageFit } from '@/engines/pagination';
import type { AidsState } from '@/state/aids';
import { readingFace, SPACING } from '@/theme/readingPaper';
import { useTokens } from '@/theme/ThemeProvider';

import { preloadReadingFaces, useReadingFace } from './readingFaces';

// the faces load once for the app, from the first time the reader's code loads
preloadReadingFaces();

/** Stand-in advance widths, in em, wide enough that no stand-in line overflows the real face. */
const STAND_IN_CHAR = 0.62;
const STAND_IN_SPACE = 0.3;

export interface ReaderFit extends PageFit {
  readonly measurer: LineMeasurer;
  /** Changes whenever the layout of Screen_Pages may change (cache key, 36.6). */
  readonly layoutKey: string;
  readonly fontFamily: string;
  readonly fontSize: number;
  readonly letterSpacing: number;
  readonly wordSpacing: number;
  /** Top of the text area. */
  readonly top: number;
  readonly left: number;
  /** False while the face is still loading: a page laid out now would be set with stand-in widths. */
  readonly ready: boolean;
}

export interface FitOptions {
  /** Space above the text (`.page` 64, `.hunting .page` 206). */
  readonly top: number;
  /** Space below the text (`.page` 90, `.aids-wrap .page` 20). */
  readonly bottom: number;
  /** The area's full width and height; the window when omitted. */
  readonly area?: { readonly width: number; readonly height: number };
}

export function usePageFit(aids: Pick<AidsState, 'typeface' | 'size' | 'spacing'>, options: FitOptions): ReaderFit {
  const tokens = useTokens();
  const window = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const size = aids.size;
  const face = useReadingFace(aids.typeface);
  const typeface = face.typeface;
  const font = useMemo(() => (typeface === null ? null : Skia.Font(typeface, size)), [typeface, size]);
  const area = options.area ?? window;
  const bottomInset = options.area === undefined ? insets.bottom : 0;
  const { top, bottom } = options;

  return useMemo(() => {
    const preset = SPACING[aids.spacing];
    const letterSpacing = preset.letterSpacing * size;
    const wordSpacing = preset.wordSpacing * size;
    const spacing = { letterSpacing, wordSpacing };
    const measurer =
      font !== null
        ? createLineMeasurer((w) => font.getTextWidth(w), font.getTextWidth(' '), spacing)
        : createLineMeasurer((w) => w.length * STAND_IN_CHAR * size, STAND_IN_SPACE * size, spacing);
    const side = tokens.size.pagePaddingHorizontal;
    const width = Math.max(1, area.width - 2 * side);
    const height = Math.max(1, area.height - top - bottom - bottomInset);
    const lineHeight = preset.lineHeight * size;
    return {
      width,
      height,
      lineHeight,
      paragraphGap: preset.paragraphGap * size,
      indent: preset.indent * size,
      measurer,
      fontFamily: readingFace(aids.typeface),
      fontSize: size,
      letterSpacing,
      wordSpacing,
      top,
      left: side,
      ready: face.ready,
      layoutKey: [aids.typeface, size, aids.spacing, width, height, font !== null ? 'face' : 'stand-in'].join('|'),
    };
  }, [aids.spacing, aids.typeface, size, font, tokens, area.width, area.height, top, bottom, bottomInset, face.ready]);
}
