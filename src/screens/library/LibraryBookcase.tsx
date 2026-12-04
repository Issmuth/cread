/**
 * The Library_Screen's first bookcase (index.html:440-456, Requirement 31.1): the Reading Niche of
 * Faceouts with bookmark tabs, the short Finished Niche of finished Spines and the short Up next
 * Niche behind the add slot, each over its Ledge. The Up next books are the theme's Content_Variant
 * (5.6, 5.7). The last finished Spine leans (`.spine.done.lean`, index.html:448) until the Spooky_Theme
 * ends the Niche with the bookend and the skull (68.5).
 */
import { memo, useMemo } from 'react';
import { View } from 'react-native';

import { Button } from '@/components/controls';
import { QuerySection } from '@/components/QuerySection';
import { EmptyNote } from '@/components/states';
import { AddSlot, bookmarkPercent, BrassPlate, Faceout, Ledge, Niche, Spine } from '@/components/shelf';
import { useCopy } from '@/copy';
import { GuideTarget } from '@/guide/GuideTarget';
import type { CatalogueBook, Library } from '@/domain';
import { useOpen } from '@/navigation';
import { useBooks, useLibrary, useReadingStates } from '@/query';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource, useContentVariant } from './parts/covers';
import { ADD_DRAWER } from './parts/drawers';

export const LibraryBookcase = memo(function LibraryBookcase({ onExplore }: { readonly onExplore: () => void }) {
  const library = useLibrary(useContentVariant());
  const s = useTokens().size;
  const height = s.nicheHeight + 2 * s.nicheShortHeight + 3 * s.nicheNextLedgeHeight;
  return (
    <QuerySection query={library} placeholderHeight={height} testID="library-shelves">
      {(lib) => <Shelves library={lib} placeholderHeight={height} onExplore={onExplore} />}
    </QuerySection>
  );
});

function Shelves({
  library,
  placeholderHeight,
  onExplore,
}: {
  readonly library: Library;
  readonly placeholderHeight: number;
  readonly onExplore: () => void;
}) {
  const ids = useMemo(
    () => [...library.reading, ...library.finished.map((f) => f.bookId), ...library.upNext],
    [library],
  );
  const books = useBooks(ids);
  return (
    <QuerySection query={books} placeholderHeight={placeholderHeight}>
      {(list) => (
        <>
          {/* a reader with no books yet is told where they come from, over the empty bookcase (UI review) */}
          {ids.length === 0 ? <EmptyShelf onExplore={onExplore} /> : null}
          <Bookcase library={library} books={list} />
        </>
      )}
    </QuerySection>
  );
}

function EmptyShelf({ onExplore }: { readonly onExplore: () => void }) {
  const t = useCopy();
  const s = useTokens().size;
  return (
    <View style={{ marginBottom: s.blockMarginTop / 2 }}>
      <EmptyNote icon="books" title={t('empty.shelfTitle')} text={t('empty.shelf')} testID="library-empty">
        <Button variant="coal" icon="magnifying-glass" label={t('empty.explore')} onPress={onExplore} testID="library-empty-explore" />
      </EmptyNote>
    </View>
  );
}

interface BookcaseProps {
  readonly library: Library;
  /** Reading, then Finished, then Up next, as `Shelves` asked for them. */
  readonly books: readonly CatalogueBook[];
}

const Bookcase = memo(function Bookcase({ library, books }: BookcaseProps) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const states = useReadingStates();
  const nReading = library.reading.length;
  const nFinished = library.finished.length;
  const reading = books.slice(0, nReading);
  const finished = books.slice(nReading, nReading + nFinished);
  const upNext = books.slice(nReading + nFinished);
  const pageOf = (id: string): number | undefined => states.data?.find((r) => r.bookId === id)?.furthestPage;
  const openBook = (book: CatalogueBook) => () => open('book', { book: book.id });

  return (
    <View style={{ marginBottom: s.bookcaseMarginBottom }} testID="library-bookcase">
      <Niche testID="library-reading">
        {reading.flatMap((book, i) => {
          const source = coverSource(book.cover);
          if (source === undefined) return [];
          const page = pageOf(book.id);
          const pct = bookmarkPercent(page ?? 0, book.pages);
          return [
            <Faceout
              key={book.id}
              source={source}
              progress={page === undefined ? undefined : { page, pages: book.pages }}
              // The current book opens the Reader_Screen (31.4), the others their Book_Screen (31.5).
              onPress={i === 0 ? () => open('reader', { book: book.id }) : openBook(book)}
              accessibilityLabel={t('library.faceoutLabel', { title: book.title, pct })}
              testID={`faceout-${book.id}`}
            />,
          ];
        })}
      </Niche>
      <Ledge last={false}>
        <BrassPlate label={t('library.readingPlate', { n: nReading })} />
      </Ledge>
      {/* spooky.js: a short Niche holding a finished Spine is ended (68.5) */}
      <Niche variant="short" joined ended={finished.length > 0} testID="library-finished">
        {finished.map((book, i) => (
          <Spine
            key={book.id}
            book={i === finished.length - 1 ? { ...book.spine, lean: true } : book.spine}
            done
            onPress={openBook(book)}
            testID={`spine-${book.id}`}
          />
        ))}
      </Niche>
      <Ledge last={false}>
        <BrassPlate
          label={t('library.finishedPlate', { n: nFinished })}
          onPress={() => open('shelf', { shelf: 'finished' })}
          testID="plate-finished"
        />
      </Ledge>
      <GuideTarget id="upnext">
        <Niche variant="short" joined testID="library-upnext">
          <AddSlot accessibilityLabel={t('library.addBook')} onPress={() => open('drawer', { drawer: ADD_DRAWER })} />
          {upNext.map((book) => (
            <Spine key={book.id} book={book.spine} onPress={openBook(book)} testID={`spine-${book.id}`} />
          ))}
        </Niche>
        <Ledge>
          <BrassPlate
            label={t('library.upNextPlate', { n: upNext.length })}
            onPress={() => open('shelf', { shelf: 'upNext' })}
            testID="plate-upnext"
          />
        </Ledge>
      </GuideTarget>
    </View>
  );
});
