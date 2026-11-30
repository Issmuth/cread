/**
 * Today's main well while there is no current book (UI review): a new account that chose "Browse the
 * whole library", or a reader who has finished everything. "Pick tonight's book" with three short
 * reads that fit in a daily goal (the First_Book_Screen's options in the theme's Content_Variant);
 * pressing one puts it on the Reading shelf and opens it.
 */
import { memo } from 'react';
import { Image, View } from 'react-native';

import { Eyebrow, ListRow } from '@/components/controls';
import { QuerySection } from '@/components/QuerySection';
import { useCopy } from '@/copy';
import type { CatalogueBook } from '@/domain';
import { useOpen } from '@/navigation';
import { useAddToReadingMutation, useFirstBookOptions } from '@/query';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource, useContentVariant } from '../library/parts/covers';
import { Well } from './parts/Well';

const COVER = { width: 36, height: 54 } as const;

function Option({ book, divider }: { readonly book: CatalogueBook; readonly divider: boolean }) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const add = useAddToReadingMutation();
  const source = coverSource(book.cover);
  return (
    <ListRow
      leading={source !== undefined ? <Image source={source} resizeMode="cover" style={[COVER, { borderRadius: s.coverBorderRadius }]} /> : undefined}
      title={book.title}
      // the Well is a dark panel: the page's ink made the titles near invisible (device review)
      titleColour="wellColor"
      detail={t('today.pickDetail', { author: book.author, m: book.readMinutes })}
      // and its detail line, dark grey on the dark panel (device review, 30 Nov)
      detailColour="wellColor"
      endIcon="caret-right"
      divider={divider}
      // the book opens even when it could not be added (offline): the reader says what it can show, and a
      // failed add is no longer an unhandled rejection with nothing on screen (device review, 30 Nov)
      onPress={() => {
        const read = () => open('reader', { book: book.id });
        void add.mutateAsync(book.id).then(read, read);
      }}
      testID={`today-pick-${book.id}`}
    />
  );
}

export const PickBookWell = memo(function PickBookWell() {
  const t = useCopy();
  const s = useTokens().size;
  const options = useFirstBookOptions(useContentVariant());
  return (
    <Well testID="today-pick">
      <Eyebrow text={t('today.pickEyebrow')} />
      <QuerySection query={options} placeholderHeight={3 * s.rowMinHeight}>
        {(books) => (
          <View style={{ marginTop: s.heroTxtH2MarginTop }}>
            {books.map((book, i) => (
              <Option key={book.id} book={book} divider={i > 0} />
            ))}
          </View>
        )}
      </QuerySection>
    </Well>
  );
});
