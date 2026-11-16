/**
 * Book_Screen (18, `#book`, Requirement 34): the book that was pressed (`?book=<id>`; Pride and
 * Prejudice, the Prototype's first `showBook('pride')`, when none is named), its main action, the ways
 * to read with others, who borrowed it before the User and one line about it.
 */
import { useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { View } from 'react-native';

import { BlockHead } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { useCopy } from '@/copy';
import type { BookDetail } from '@/domain';
import { bookPageView } from '@/engines/bookPage';
import { useBookDetail } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { Nav2 } from '../library/parts/Nav2';

import { BookActions } from './BookActions';
import { BOOK_COVER, BookTop } from './BookTop';
import { BorrowBlock } from './BorrowBlock';

/** `let bookNow = 'pride'` (app.js:691). */
export const FIRST_BOOK = 'pride';

export function BookScreen() {
  const t = useCopy();
  const id = useLocalSearchParams<{ book?: string }>().book ?? FIRST_BOOK;
  const detail = useBookDetail(id);
  return (
    <CreadScreen testID="screen-book" layout="tabs" spooky="book" bar={<RouteTabBar current="library" />}>
      <Nav2 screen="book" title={t('book.title')} />
      <QuerySection query={detail} placeholderHeight={BOOK_COVER.height}>
        {(d) => <BookPage key={d.book.id} detail={d} />}
      </QuerySection>
    </CreadScreen>
  );
}

function BookPage({ detail }: { readonly detail: BookDetail }) {
  const t = useCopy();
  const s = useTokens().size;
  const { book, state, borrowHistory } = detail;
  const view = useMemo(() => bookPageView(state, book.pages), [state, book.pages]);
  return (
    <>
      <BookTop detail={detail} view={view} />
      <BookActions book={book} page={state.kind === 'reading' ? state.page : null} view={view} />
      {borrowHistory.length > 0 ? <BorrowBlock history={borrowHistory} /> : null}
      <View style={{ marginTop: s.blockMarginTop }}>
        <BlockHead title={t('book.aboutTitle')} />
        <ThemedText textStyle="about" testID="book-about">
          {book.description}
        </ThemedText>
      </View>
    </>
  );
}
