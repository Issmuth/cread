/**
 * A First_Book_Screen option's cover, `<img class="cover" width="46">` (index.html:218-225, app.css
 * `.cover`): 46 pt wide at the image's own aspect ratio, with the `.cover` corners and shadow, and
 * under the Spooky_Theme `.spooky .cover{filter:brightness(.9) contrast(1.05)}` (app.css:1083).
 * Hidden from screen readers; the row names the book (25.1).
 */
import { memo, useMemo } from 'react';
import { Image, type FilterFunction, type ImageSourcePropType } from 'react-native';

import { bundledImageSize } from '@/components/shelf/bundledImageSize';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import type { CoverRef } from '@/domain';
import { useTheme } from '@/theme/ThemeProvider';

import { coverSource } from '../library/parts/covers';

/** index.html:218-225 `width="46"`. */
export const FIRST_BOOK_COVER_WIDTH = 46;

/** `.spooky .cover{filter:brightness(.9) contrast(1.05)}`. */
const SPOOKY_COVER_FILTER: readonly FilterFunction[] = [{ brightness: 0.9 }, { contrast: 1.05 }];

/** Height over width of a bundled image, or `undefined` while it is not known. */
export function coverAspect(source: ImageSourcePropType): number | undefined {
  const px = bundledImageSize(source);
  return px === undefined ? undefined : px.height / px.width;
}

export const FirstBookCover = memo(function FirstBookCover({ cover }: { readonly cover: CoverRef }) {
  const { name, tokens } = useTheme();
  const source = coverSource(cover);
  const aspect = useMemo(() => (source === undefined ? undefined : coverAspect(source)), [source]);
  if (source === undefined || aspect === undefined) return null;
  return (
    <Image
      {...HIDDEN_FROM_SCREEN_READERS}
      testID="firstbook-cover"
      source={source}
      resizeMode="cover"
      style={{
        width: FIRST_BOOK_COVER_WIDTH,
        height: FIRST_BOOK_COVER_WIDTH * aspect,
        borderRadius: tokens.size.coverBorderRadius,
        boxShadow: [...tokens.shadow.cover],
        filter: name === 'spooky' ? [...SPOOKY_COVER_FILTER] : undefined,
      }}
    />
  );
});
