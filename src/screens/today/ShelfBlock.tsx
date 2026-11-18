/**
 * "Your shelf" (index.html:311-318, Requirements 27.2, 27.6, 27.8 to 27.10, 13.5, 13.6): a `.home`
 * Niche with one Faceout per book on the Reading shelf, most recently read first, then the add slot,
 * over a Ledge whose Brass_Plate reads "{o} open · {f} finished" (spooky "laid to rest") and is not
 * a link. The current book opens the Reader_Screen at its saved position, the others their
 * Book_Screen; the add slot and "Open the library" open the Library_Screen.
 */
import { memo } from 'react';
import { View } from 'react-native';

import { QuerySection } from '@/components/QuerySection';
import { BlockHead } from '@/components/controls';
import { AddSlot, bookmarkPercent, BrassPlate, Faceout, Ledge, Niche } from '@/components/shelf';
import { useCopy } from '@/copy';
import type { BookId, CatalogueBook, Library } from '@/domain';
import { useOpen } from '@/navigation';
import { useBooks, useLibrary, useReadingStates } from '@/query';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource, useContentVariant } from '../library/parts/covers';

interface ShelfProps {
  readonly library: Library;
  readonly currentBookId: BookId | null;
}

function Shelf({ library, currentBookId }: ShelfProps) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const books = useBooks(library.reading);
  const states = useReadingStates().data;
  const pageOf = (id: BookId): number | undefined => states?.find((r) => r.bookId === id)?.furthestPage;
  const faceout = (book: CatalogueBook) => {
    const source = coverSource(book.cover);
    if (source === undefined) return null;
    const page = pageOf(book.id);
    return (
      <Faceout
        key={book.id}
        source={source}
        progress={page === undefined ? undefined : { page, pages: book.pages }}
        onPress={() => (book.id === currentBookId ? open('reader', { book: book.id }) : open('book', { book: book.id }))}
        accessibilityLabel={t('today.faceoutLabel', { title: book.title, pct: bookmarkPercent(page ?? 0, book.pages) })}
        testID={`today-faceout-${book.id}`}
      />
    );
  };
  return (
    <>
      <QuerySection query={books} placeholderHeight={s.nicheHomeHeight}>
        {(list) => (
          <Niche variant="home" testID="today-niche">
            {list.map(faceout)}
            <AddSlot accessibilityLabel={t('today.addBook')} onPress={() => open('library')} testID="today-add" />
          </Niche>
        )}
      </QuerySection>
      <Ledge>
        <BrassPlate
          label={t('today.shelfPlate', { o: library.reading.length, f: library.finished.length })}
          testID="today-plate"
        />
      </Ledge>
    </>
  );
}

export const ShelfBlock = memo(function ShelfBlock({ currentBookId }: { readonly currentBookId: BookId | null }) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const library = useLibrary(useContentVariant());
  return (
    <View style={{ marginTop: s.blockMarginTop }} testID="today-shelf">
      <BlockHead title={t('today.shelfTitle')} action={{ label: t('today.openLibrary'), onPress: () => open('library') }} />
      <QuerySection query={library} placeholderHeight={s.nicheHomeHeight}>
        {(lib) => <Shelf library={lib} currentBookId={currentBookId} />}
      </QuerySection>
    </View>
  );
});
