/**
 * `.bk-top` (index.html:526-529, app.css:913-916, Requirement 34.1, 34.2): the 112 × 175 pt cover beside
 * the full title, "{author} · {year}", "{P} pages · about {h} hour(s)" over the checkpoint line, the
 * progress bar (hidden while the book is not being read or finished) and the state line.
 */
import { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { ProgressBar } from '@/components/controls';
import { useCopy } from '@/copy';
import type { BookDetail } from '@/domain';
import { singleCheckpointLine, type BookPageView } from '@/engines/bookPage';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource } from '../library/parts/covers';

/** `<img class="cover" id="bkCover" width="112" height="175">` (index.html:527). */
export const BOOK_COVER = { width: 112, height: 175 } as const;

export interface BookTopProps {
  readonly detail: BookDetail;
  readonly view: BookPageView;
}

export const BookTop = memo(function BookTop({ detail, view }: BookTopProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const { book, state } = detail;
  const source = coverSource(book.cover);
  const size = t(view.hours === 1 ? 'book.sizeOne' : 'book.sizeMany', { pages: book.pages, h: view.hours });
  const checkpoints = singleCheckpointLine(book.pages)
    ? t('book.checkpointOne', { c: view.checkpoints })
    : t('book.checkpointMany', { c: view.checkpoints });
  let stateLine: string;
  if (state.kind === 'reading') stateLine = t('book.statePage', { page: state.page, pages: book.pages });
  else if (state.kind === 'finished') stateLine = t('book.stateFinished');
  else if (state.kind === 'upNext') stateLine = t('book.stateUpNext');
  else stateLine = t('book.stateCatalogue');
  const p = { marginTop: s.bkTopPMarginTop };

  return (
    <View style={[styles.top, { gap: s.bkTopGap, marginBottom: s.bkTopMarginBottom }]}>
      {source !== undefined ? (
        <Image
          source={source}
          accessibilityRole="image"
          accessibilityLabel={t('book.coverLabel', { title: book.title })}
          resizeMode="cover"
          style={[BOOK_COVER, { borderRadius: s.coverBorderRadius, boxShadow: [...tokens.shadow.cover] }]}
          testID="book-cover"
        />
      ) : null}
      <View style={styles.text}>
        <ThemedText textStyle="bkTopH2" accessibilityRole="header" testID="book-name">
          {book.title}
        </ThemedText>
        <ThemedText textStyle="bkTopP" colour="bkTopPColor" style={p}>
          {t('book.by', { author: book.author, year: book.year })}
        </ThemedText>
        <ThemedText textStyle="bkTopP" colour="bkTopPColor" style={p} testID="book-size">
          {size}
          {'\n'}
          {checkpoints}
        </ThemedText>
        {view.pct !== null ? (
          <ProgressBar
            pct={view.pct}
            accessibilityLabel={t('book.barLabel', { pct: view.pct })}
            style={{ marginTop: s.bkTopBarMarginTop }}
            testID="book-bar"
          />
        ) : null}
        <ThemedText textStyle="bkState" colour="bkStateColor" style={{ marginTop: s.bkStateMarginTop }} testID="book-state">
          {stateLine}
        </ThemedText>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  // .bk-top { display: flex }
  top: { flexDirection: 'row' },
  text: { flex: 1, minWidth: 0 },
});
