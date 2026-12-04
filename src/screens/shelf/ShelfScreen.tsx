/**
 * Shelf_Screen (16, `#shelf`, Requirement 32): the whole Finished, Up next or Featured shelf,
 * whichever plate was pressed (`?shelf=finished|upNext|featured`), wrapped onto planks. The Explore
 * tab's "All books" opens the whole catalogue (`?shelf=catalogue`, user 4 Dec) the same way, with a
 * search of titles and authors over the planks; its Newest order is the most recently published first. The heading
 * names the shelf, the add button opens the Short reads drawer, the tools switch Spines / Covers and
 * cycle the sort, and the live note reads "{n} books, {order}." (app.js:362-420). The Featured shelf
 * is Cread's, not the User's: it says who picked it, has no add button and opens on covers.
 */
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';

import { IconButton, SearchField } from '@/components/controls';
import { EmptyNote } from '@/components/states';
import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { useCopy } from '@/copy';
import type { BookId, CatalogueBook, Library } from '@/domain';
import { sortShelf, type ShelfSort, type ShelfView } from '@/engines/shelfLayout';
import { shelvedBooks } from '@/engines/shelfView';
import { useOpen } from '@/navigation';
import { useAllBooks, useBooks, useFeatured, useLibrary } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { useContentVariant } from '../library/parts/covers';
import { ADD_DRAWER } from '../library/parts/drawers';
import { Nav2 } from '../library/parts/Nav2';

import { ShelfPlanks } from './ShelfPlanks';
import { SORT_ORDER, ShelfTools } from './ShelfTools';

export type ShelfName = 'finished' | 'upNext' | 'featured' | 'catalogue';

/** The shelf a plate opened; the Finished shelf when none is named. */
export const shelfParam = (value: string | undefined): ShelfName =>
  value === 'upNext' || value === 'featured' || value === 'catalogue' ? value : 'finished';

const TITLE = {
  finished: 'shelf.title',
  upNext: 'shelf.upNextTitle',
  featured: 'shelf.featuredTitle',
  catalogue: 'shelf.catalogueTitle',
} as const;

/** Lower case without accents, so "bronte" finds Brontë. */
const fold = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();

/** The books whose title or author holds every word of `query`. */
export function matchBooks(books: readonly CatalogueBook[], query: string): readonly CatalogueBook[] {
  const words = fold(query).split(/\s+/).filter((w) => w !== '');
  if (words.length === 0) return books;
  return books.filter((b) => {
    const text = `${fold(b.title)} ${fold(b.author)}`;
    return words.every((w) => text.includes(w));
  });
}

export function ShelfScreen() {
  const t = useCopy();
  const open = useOpen();
  const s = useTokens().size;
  const shelf = shelfParam(useLocalSearchParams<{ shelf?: string }>().shelf);
  const variant = useContentVariant();
  const featured = shelf === 'featured';
  const catalogue = shelf === 'catalogue';
  const cread = featured || catalogue;
  const library = useLibrary(variant, { enabled: !cread });
  const picks = useFeatured(variant, { enabled: featured });
  const everything = useAllBooks({ enabled: catalogue });
  // Cread's shelves (Featured, which faces out on the Explore tab, and All books, user 4 Dec) open on
  // covers; the User's shelves on spines.
  const [view, setView] = useState<ShelfView>(cread ? 'covers' : 'spines');
  const [sort, setSort] = useState<ShelfSort>('newest');
  const [query, setQuery] = useState('');
  return (
    <CreadScreen refreshable testID="screen-shelf" layout="tabs" spooky="shelf" bar={<RouteTabBar current="library" />}>
      <Nav2
        screen="shelf"
        title={t(TITLE[shelf])}
        trailing={
          cread ? undefined : (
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
      ) : catalogue ? (
        <ThemedText textStyle="lead2" colour="lead2Color" style={{ marginBottom: s.lead2MarginBottom }} testID="shelf-lead">
          {t('shelf.catalogueLead')}
        </ThemedText>
      ) : null}
      {catalogue ? <CatalogueSearch value={query} onChange={setQuery} /> : null}
      <ShelfTools view={view} sort={sort} onView={setView} onSort={setSort} />
      {featured ? (
        <QuerySection query={picks} placeholderHeight={3 * (s.nicheHeight + s.nicheNextLedgeHeight)}>
          {(shelf) => <SortedShelf books={shelf.books} finishedOn={undefined} done={false} view={view} sort={sort} />}
        </QuerySection>
      ) : catalogue ? (
        <QuerySection query={everything} placeholderHeight={3 * (s.nicheHeight + s.nicheNextLedgeHeight)}>
          {(books) => <CatalogueShelf books={books} query={query} view={view} sort={sort} />}
        </QuerySection>
      ) : (
        <QuerySection query={library} placeholderHeight={3 * (s.nicheHeight + s.nicheNextLedgeHeight)}>
          {(lib) => <ShelfBooks library={lib} shelf={shelf as Exclude<ShelfName, 'featured' | 'catalogue'>} view={view} sort={sort} />}
        </QuerySection>
      )}
    </CreadScreen>
  );
}

/** The search over the whole catalogue: it narrows the planks as the reader types. */
function CatalogueSearch({ value, onChange }: { readonly value: string; readonly onChange: (q: string) => void }) {
  const t = useCopy();
  const s = useTokens().size;
  return (
    <SearchField
      value={value}
      onChangeText={onChange}
      placeholder={t('shelf.catalogueSearch')}
      accessibilityLabel={t('shelf.catalogueSearch')}
      autoCorrect={false}
      trailing={
        value !== '' ? (
          <IconButton icon="x" variant="search" accessibilityLabel={t('shelf.clearSearch')} onPress={() => onChange('')} testID="shelf-search-clear" />
        ) : undefined
      }
      style={{ marginBottom: s.searchMarginBottom }}
      testID="shelf-search"
    />
  );
}

interface CatalogueShelfProps {
  readonly books: readonly CatalogueBook[];
  readonly query: string;
  readonly view: ShelfView;
  readonly sort: ShelfSort;
}

function CatalogueShelf({ books, query, view, sort }: CatalogueShelfProps) {
  const t = useCopy();
  const found = useMemo(() => matchBooks(books, query), [books, query]);
  if (found.length === 0) {
    return <EmptyNote icon="books" text={t('shelf.catalogueNone', { q: query.trim() })} testID="shelf-none" />;
  }
  return <SortedShelf books={found} finishedOn={undefined} done={false} view={view} sort={sort} />;
}

interface ShelfBooksProps {
  readonly library: Library;
  readonly shelf: Exclude<ShelfName, 'featured' | 'catalogue'>;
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
