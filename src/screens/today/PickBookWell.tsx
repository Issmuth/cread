/**
 * Today's main well while there is no current book (UI review): a new account that chose "Browse the
 * whole library", or a reader who has just finished a book. "Pick tonight's book" offers the reader's
 * own Up next books (up to three) and one featured book they have not read (user, 4 Dec); a finished
 * book is never offered. With nothing on Up next, the short reads that fit in a daily goal (the
 * First_Book_Screen's options) stand in for them. Pressing one puts it on the Reading shelf and opens it.
 */
import { memo, useMemo } from 'react';
import { Image, View } from 'react-native';

import { Eyebrow, ListRow } from '@/components/controls';
import { QuerySection } from '@/components/QuerySection';
import { useCopy } from '@/copy';
import type { BookId, CatalogueBook, Library } from '@/domain';
import { useOpen } from '@/navigation';
import { useAddToReadingMutation, useBooks, useFeatured, useFirstBookOptions, useLibrary } from '@/query';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource, useContentVariant } from '../library/parts/covers';
import { Well } from './parts/Well';

const COVER = { width: 36, height: 54 } as const;
/** Up next books offered at most. */
const UP_NEXT_PICKS = 3;
/** Short reads offered when Up next is empty. */
const SHORT_PICKS = 2;

type PickSource = 'upNext' | 'featured' | 'short';

interface Pick {
  readonly book: CatalogueBook;
  readonly source: PickSource;
}

function Option({ pick, divider }: { readonly pick: Pick; readonly divider: boolean }) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const add = useAddToReadingMutation();
  const { book, source } = pick;
  const cover = coverSource(book.cover);
  const detail =
    source === 'upNext'
      ? t('today.pickUpNext', { author: book.author })
      : source === 'featured'
        ? t('today.pickFeatured', { author: book.author })
        : t('today.pickDetail', { author: book.author, m: book.readMinutes });
  return (
    <ListRow
      leading={cover !== undefined ? <Image source={cover} resizeMode="cover" style={[COVER, { borderRadius: s.coverBorderRadius }]} /> : undefined}
      title={book.title}
      // the Well is a dark panel: the page's ink made the titles near invisible (device review)
      titleColour="wellColor"
      detail={detail}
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

/** Every book the reader has started, finished or queued: none of them is "a book not read yet". */
function touched(library: Library): Set<BookId> {
  return new Set<BookId>([...library.reading, ...library.upNext, ...library.finished.map((f) => f.bookId)]);
}

function Picks({ library }: { readonly library: Library }) {
  const s = useTokens().size;
  const variant = useContentVariant();
  const finished = useMemo(() => new Set(library.finished.map((f) => f.bookId)), [library]);
  const upNextIds = useMemo(
    () => library.upNext.filter((id) => !finished.has(id) && !library.reading.includes(id)).slice(0, UP_NEXT_PICKS),
    [library, finished],
  );
  const hasUpNext = upNextIds.length > 0;
  const upNext = useBooks(upNextIds, { enabled: hasUpNext });
  const featured = useFeatured(variant);
  const shorts = useFirstBookOptions(variant, { enabled: !hasUpNext });
  const seen = useMemo(() => touched(library), [library]);

  // the featured shelf's first book the reader has not touched, after the rest of the list; a featured
  // shelf that failed to load leaves it out
  const featuredData = featured.data;
  const featuredFailed = featured.isError;
  const picks = useMemo<Pick[] | undefined>(() => {
    const featuredBooks = featuredData?.books ?? (featuredFailed ? [] : undefined);
    const first: Pick[] | undefined = hasUpNext
      ? upNext.data?.map((book) => ({ book, source: 'upNext' }))
      : shorts.data
          ?.filter((book) => !seen.has(book.id))
          .slice(0, SHORT_PICKS)
          .map((book) => ({ book, source: 'short' }));
    if (first === undefined || featuredBooks === undefined) return undefined;
    const taken = new Set(first.map((p) => p.book.id));
    const pick = featuredBooks.find((book) => !seen.has(book.id) && !taken.has(book.id));
    return pick === undefined ? first : [...first, { book: pick, source: 'featured' }];
  }, [hasUpNext, upNext.data, shorts.data, featuredData, featuredFailed, seen]);

  return (
    <QuerySection<CatalogueBook[]> query={hasUpNext ? upNext : shorts} placeholderHeight={3 * s.rowMinHeight}>
      {() =>
        picks === undefined ? (
          <View style={{ minHeight: 3 * s.rowMinHeight }} />
        ) : (
          <View style={{ marginTop: s.heroTxtH2MarginTop }}>
            {picks.map((pick, i) => (
              <Option key={pick.book.id} pick={pick} divider={i > 0} />
            ))}
            {/* everything offered is read or started: the whole catalogue is one press away */}
            {picks.length === 0 ? <ExploreRow /> : null}
          </View>
        )
      }
    </QuerySection>
  );
}

function ExploreRow() {
  const t = useCopy();
  const open = useOpen();
  return (
    <ListRow
      title={t('empty.explore')}
      titleColour="wellColor"
      endIcon="caret-right"
      onPress={() => open('library', { tab: 'explore' })}
      testID="today-pick-explore"
    />
  );
}

export const PickBookWell = memo(function PickBookWell() {
  const t = useCopy();
  const s = useTokens().size;
  const library = useLibrary(useContentVariant());
  return (
    <Well testID="today-pick">
      <Eyebrow text={t('today.pickEyebrow')} />
      <QuerySection query={library} placeholderHeight={3 * s.rowMinHeight}>
        {(lib) => <Picks library={lib} />}
      </QuerySection>
    </Well>
  );
});
