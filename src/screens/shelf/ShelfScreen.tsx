/**
 * Shelf_Screen (16, `#shelf`, Requirement 32): the whole Finished, Up next or Featured shelf,
 * whichever plate was pressed (`?shelf=finished|upNext|featured`), wrapped onto planks. The heading
 * names the shelf, the add button opens the Short reads drawer, the tools switch Spines / Covers and
 * cycle the sort, and the live note reads "{n} books, {order}." (app.js:362-420). The Featured shelf
 * is Cread's, not the User's: it says who picked it, has no add button and opens on covers.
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
import { useBooks, useFeatured, useLibrary } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { useContentVariant } from '../library/parts/covers';
import { ADD_DRAWER } from '../library/parts/drawers';
import { Nav2 } from '../library/parts/Nav2';

import { ShelfPlanks } from './ShelfPlanks';
import { SORT_ORDER, ShelfTools } from './ShelfTools';

export type ShelfName = 'finished' | 'upNext' | 'featured';

/** The shelf a plate opened; the Finished shelf when none is named. */
export const shelfParam = (value: string | undefined): ShelfName =>
  value === 'upNext' || value === 'featured' ? value : 'finished';

const TITLE = { finished: 'shelf.title', upNext: 'shelf.upNextTitle', featured: 'shelf.featuredTitle' } as const;

export function ShelfScreen() {
  const t = useCopy();
  const open = useOpen();
  const s = useTokens().size;
  const shelf = shelfParam(useLocalSearchParams<{ shelf?: string }>().shelf);
  const variant = useContentVariant();
  const featured = shelf === 'featured';
  const library = useLibrary(variant, { enabled: !featured });
  const picks = useFeatured(variant, { enabled: featured });
  // Featured faces out on the Explore tab, so its whole shelf opens on covers; the User's shelves on spines.
  const [view, setView] = useState<ShelfView>(featured ? 'covers' : 'spines');
  const [sort, setSort] = useState<ShelfSort>('newest');
  return (
    <CreadScreen refreshable testID="screen-shelf" layout="tabs" spooky="shelf" bar={<RouteTabBar current="library" />}>
      <Nav2
        screen="shelf"
        title={t(TITLE[shelf])}
        trailing={
          featured ? undefined : (
            <IconButton
              icon="plus"
              variant="pb"
              accessibilityLabel={t('library.addBook')}
              onPress={() => open('drawer', { drawer: ADD_DRAWER })}
              testID="shelf-add"
            />
          )
        }
      />
      {featured ? (
        <ThemedText textStyle="lead2" colour="lead2Color" style={{ marginBottom: s.lead2MarginBottom }} testID="shelf-lead">
          {picks.data !== undefined ? `${t('shelf.featuredLead')} ${picks.data.theme}.` : t('shelf.featuredLead')}
        </ThemedText>
      ) : null}
      <ShelfTools view={view} sort={sort} onView={setView} onSort={setSort} />
      {featured ? (
        <QuerySection query={picks} placeholderHeight={3 * (s.nicheHeight + s.nicheNextLedgeHeight)}>
          {(shelf) => <SortedShelf books={shelf.books} finishedOn={undefined} done={false} view={view} sort={sort} />}
        </QuerySection>
      ) : (
        <QuerySection query={library} placeholderHeight={3 * (s.nicheHeight + s.nicheNextLedgeHeight)}>
          {(lib) => <ShelfBooks library={lib} shelf={shelf} view={view} sort={sort} />}
        </QuerySection>
      )}
    </CreadScreen>
  );
}

interface ShelfBooksProps {
  readonly library: Library;
  readonly shelf: Exclude<ShelfName, 'featured'>;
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
        {sorted.length === 1 ? t('shelf.noteOne') : t('shelf.note', { n: sorted.length, order: t(SORT_ORDER[sort]) })}
      </ThemedText>
      <ShelfPlanks books={sorted} view={view} sort={sort} done={done} />
    </>
  );
}
