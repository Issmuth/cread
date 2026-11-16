/**
 * Shelf_Screen (16, `#shelf`, Requirement 32): the whole Finished or Up next shelf, whichever plate
 * was pressed (`?shelf=finished|upNext`), wrapped onto planks. The heading names the shelf, the add
 * button opens the Short reads drawer, the tools switch Spines / Covers and cycle the sort, and the
 * live note reads "{n} books, {order}." (app.js:362-420).
 */
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';

import { IconButton } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { useCopy } from '@/copy';
import type { BookId, Library } from '@/domain';
import { sortShelf, type ShelfSort, type ShelfView } from '@/engines/shelfLayout';
import { shelvedBooks } from '@/engines/shelfView';
import { useOpen } from '@/navigation';
import { useBooks, useLibrary } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { useContentVariant } from '../library/parts/covers';
import { ADD_DRAWER } from '../library/parts/drawers';
import { Nav2 } from '../library/parts/Nav2';

import { ShelfPlanks } from './ShelfPlanks';
import { SORT_ORDER, ShelfTools } from './ShelfTools';

export type ShelfName = 'finished' | 'upNext';

/** The shelf a plate opened; the Finished shelf when none is named. */
export const shelfParam = (value: string | undefined): ShelfName => (value === 'upNext' ? 'upNext' : 'finished');

export function ShelfScreen() {
  const t = useCopy();
  const open = useOpen();
  const s = useTokens().size;
  const shelf = shelfParam(useLocalSearchParams<{ shelf?: string }>().shelf);
  const library = useLibrary(useContentVariant());
  const [view, setView] = useState<ShelfView>('spines');
  const [sort, setSort] = useState<ShelfSort>('newest');
  return (
    <CreadScreen testID="screen-shelf" layout="tabs" spooky="shelf" bar={<RouteTabBar current="library" />}>
      <Nav2
        screen="shelf"
        title={t(shelf === 'finished' ? 'shelf.title' : 'shelf.upNextTitle')}
        trailing={
          <IconButton
            icon="plus"
            variant="pb"
            accessibilityLabel={t('library.addBook')}
            onPress={() => open('drawer', { drawer: ADD_DRAWER })}
            testID="shelf-add"
          />
        }
      />
      <ShelfTools view={view} sort={sort} onView={setView} onSort={setSort} />
      <QuerySection query={library} placeholderHeight={3 * (s.nicheHeight + s.nicheNextLedgeHeight)}>
        {(lib) => <ShelfBooks library={lib} shelf={shelf} view={view} sort={sort} />}
      </QuerySection>
    </CreadScreen>
  );
}

interface ShelfBooksProps {
  readonly library: Library;
  readonly shelf: ShelfName;
  readonly view: ShelfView;
  readonly sort: ShelfSort;
}

function ShelfBooks({ library, shelf, view, sort }: ShelfBooksProps) {
  const s = useTokens().size;
  const ids: BookId[] = useMemo(
    () => (shelf === 'finished' ? library.finished.map((f) => f.bookId) : library.upNext),
    [library, shelf],
  );
  const books = useBooks(ids);
  return (
    <QuerySection query={books} placeholderHeight={3 * (s.nicheHeight + s.nicheNextLedgeHeight)}>
      {(list) => (
        <SortedShelf
          books={list}
          finishedOn={shelf === 'finished' ? library.finished.map((f) => f.finishedOn) : undefined}
          done={shelf === 'finished'}
          view={view}
          sort={sort}
        />
      )}
    </QuerySection>
  );
}

interface SortedShelfProps {
  readonly books: Parameters<typeof shelvedBooks>[0];
  readonly finishedOn: readonly string[] | undefined;
  readonly done: boolean;
  readonly view: ShelfView;
  readonly sort: ShelfSort;
}

function SortedShelf({ books, finishedOn, done, view, sort }: SortedShelfProps) {
  const t = useCopy();
  const s = useTokens().size;
  const sorted = useMemo(() => sortShelf(shelvedBooks(books, finishedOn), sort), [books, finishedOn, sort]);
  return (
    <>
      <ThemedText
        textStyle="lead2"
        colour="lead2Color"
        accessibilityLiveRegion="polite"
        style={{ marginBottom: s.lead2MarginBottom }}
        testID="shelf-note"
      >
        {t('shelf.note', { n: sorted.length, order: t(SORT_ORDER[sort]) })}
      </ThemedText>
      <ShelfPlanks books={sorted} view={view} sort={sort} done={done} />
    </>
  );
}
