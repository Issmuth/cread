/**
 * The Book_Search_Screen (`#booksearch`, screen 21; 39.4 to 39.8): "Search in {title}", and for a
 * query the lead "{n} places up to page {p}." with every occurrence up to the Furthest_Page, and the
 * locked panel counting the rest without showing them. A result opens the Reader_Screen at its
 * occurrence. The search runs on the deferred query, so typing stays responsive.
 *
 * Opened for the weekly hunt (`hunt`, from the hunt bar or the Quests_Screen; user review, 30 Nov) it
 * is "Search for the line" with the clue over the field, and a result opens the Reader_Screen in
 * Hunt_Mode at the occurrence, so the reader who remembers the words can go to them and tap the line.
 */
import { useLocalSearchParams } from 'expo-router';
import { useDeferredValue, useMemo, useState } from 'react';

import { SearchField } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { useCopy } from '@/copy';
import { search } from '@/engines/bookSearch';
import { nextHuntLine } from '@/engines/hunt';
import { bodyHeadings } from '@/engines/readerLayout';
import { readerParams, useBack, useOpen } from '@/navigation';
import { useQuestBoard } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { Nav2 } from '../reading/Nav2';
import { LockedPanel, Press } from '../reading/Press';
import { useReaderBook } from '../reading/useReaderBook';
import { useBookParam, useReadingBook } from '../reading/useReadingBook';
import { SearchHitRow } from './SearchHitRow';

/** `<div class="press locked" style="margin-top:14px">` (index.html:636). */
const INLINE_GAP = 14;

export function BookSearchScreen() {
  const t = useCopy();
  const { size } = useTokens();
  const open = useOpen();
  const back = useBack('booksearch');
  const bookId = useBookParam();
  const hunting = useLocalSearchParams<{ hunt?: string }>().hunt !== undefined;
  const board = useQuestBoard({ enabled: hunting });
  const huntLine = nextHuntLine(board.data?.hunt) ?? undefined;
  const clue = hunting && huntLine !== undefined && huntLine.bookId === bookId ? huntLine.clue : null;
  const book = useReaderBook(bookId);
  const { book: catalogue, state } = useReadingBook(bookId);
  const [query, setQuery] = useState('');
  const deferred = useDeferredValue(query);
  const furthest = state.data?.furthestPage ?? 0;

  const headings = useMemo(() => (book === null ? [] : bodyHeadings(book.headings)), [book]);
  const result = useMemo(
    () =>
      book === null
        ? null
        : search({ text: book.text, canonicalOffsets: book.canonicalOffsets, headings }, deferred, furthest),
    [book, headings, deferred, furthest],
  );
  const asked = result !== null && result.query !== '';

  return (
    <CreadScreen spooky="booksearch" testID="screen-booksearch" scrollProps={{ keyboardShouldPersistTaps: 'handled' }}>
      <Nav2 title={hunting ? t('bookSearch.huntTitle') : t('bookSearch.title')} onBack={back} />
      {clue !== null ? (
        <ThemedText textStyle="lead2" colour="lead2Color" style={{ marginBottom: size.lead2MarginBottom }} testID="booksearch-clue">
          {t('bookSearch.huntLead', { clue })}
        </ThemedText>
      ) : null}
      <SearchField
        accessibilityLabel={t('bookSearch.field', { title: catalogue.data?.title ?? '' })}
        value={query}
        onChangeText={setQuery}
        autoCorrect={false}
        autoCapitalize="none"
      />
      {asked ? (
        <>
          <ThemedText textStyle="lead2" colour="lead2Color" accessibilityLiveRegion="polite" style={{ marginBottom: size.lead2MarginBottom }}>
            {t('bookSearch.lead', { n: result.hits.length, p: furthest })}
          </ThemedText>
          {result.hits.length > 0 ? (
            <Press>
              {result.hits.map((hit, i) => (
                <SearchHitRow
                  key={hit.offset}
                  hit={hit}
                  divider={i > 0}
                  onPress={() => {
                    if (bookId !== null) open('reader', readerParams({ book: bookId, at: hit.offset, hunt: hunting }));
                  }}
                />
              ))}
            </Press>
          ) : null}
          {result.lockedCount > 0 ? (
            <LockedPanel
              title={t('bookSearch.lockedTitle', { m: result.lockedCount })}
              line={t('bookSearch.lockedLine')}
              style={{ marginTop: INLINE_GAP }}
            />
          ) : null}
        </>
      ) : null}
    </CreadScreen>
  );
}
