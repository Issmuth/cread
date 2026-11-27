/**
 * The Explore tab's featured shelf (UI review, screen 15): Cread's featured books face out in a Niche
 * that scrolls sideways, as the Reading shelf, over a Ledge whose plate "Featured · {n}" (spooky
 * "Unearthed · {n}") opens the whole shelf on the Shelf_Screen, as "Laid to rest" does. A cover opens
 * its Book_Screen. The books are the theme's Content_Variant, from the Repository_Layer; they are the
 * librarians' weekly picks, under the week's theme line.
 */
import { memo } from 'react';
import { View } from 'react-native';

import { QuerySection } from '@/components/QuerySection';
import { BrassPlate, Faceout, Ledge, Niche } from '@/components/shelf';
import { useCopy } from '@/copy';
import { useOpen } from '@/navigation';
import { useFeatured } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource, useContentVariant } from './parts/covers';

export const FeaturedBookcase = memo(function FeaturedBookcase() {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const featured = useFeatured(useContentVariant());
  return (
    <View style={{ marginBottom: s.bookcaseMarginBottom }} testID="library-featured">
      <QuerySection query={featured} placeholderHeight={s.nicheHeight + s.nicheNextLedgeHeight}>
        {({ theme, books }) => (
          <>
            {/* the week's theme, from the librarians (UI review) */}
            <ThemedText textStyle="lead2" colour="lead2Color" style={{ marginBottom: s.lead2MarginBottom }} testID="library-featured-theme">
              {theme}
            </ThemedText>
            <Niche testID="library-featured-niche">
              {books.flatMap((book) => {
                const source = coverSource(book.cover);
                if (source === undefined) return [];
                return [
                  <Faceout
                    key={book.id}
                    source={source}
                    onPress={() => open('book', { book: book.id })}
                    accessibilityLabel={t('shelf.coverLabel', { title: book.title, author: book.author })}
                    testID={`featured-${book.id}`}
                  />,
                ];
              })}
            </Niche>
            <Ledge>
              <BrassPlate
                label={t('library.featuredPlate', { n: books.length })}
                onPress={() => open('shelf', { shelf: 'featured' })}
                testID="plate-featured"
              />
            </Ledge>
          </>
        )}
      </QuerySection>
    </View>
  );
});
