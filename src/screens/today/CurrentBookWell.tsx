/**
 * The current book well (index.html:249-266, app.css:105-115, Requirements 27.2 to 27.5, 27.10): the
 * cover, "Your current book" (spooky "Tonight's reading"), title, author, progress bar and page line
 * with the minutes to the next Checkpoint; the Goal_Ring with today's pages; and the button that opens
 * the Reader_Screen at the saved position. While Daily parts are on for the book, the eyebrow reads
 * "Today's part", the page line names the part's pages and the button reads "Read today's part" until
 * the part is read (UI review).
 *
 *   .hero-row{display:flex;gap:14px}  .hero-txt{min-width:0;flex:1;display:flex;flex-direction:column}
 *   .hero-txt .bar{margin-top:auto}   .goal{display:flex;align-items:center;gap:12px;margin:14px 0}
 *   .goal p b{display:block}
 */
import { memo } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { GoalRing } from '@/components/cards';
import { Button, Eyebrow, ProgressBar } from '@/components/controls';
import { useCopy } from '@/copy';
import type { BookCheckpoint, BookId, CatalogueBook, DailyPart } from '@/domain';
import { goalView, minutesToCheckpoint, percentRead } from '@/engines/progressViews';
import { useOpen } from '@/navigation';
import { useBook, useBookCheckpoints, useDailyPart, useReadingState, useStreak } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource } from '../library/parts/covers';
import { Well } from './parts/Well';

/** `<img class="cover" width="92" height="143">` (index.html:251). */
const HERO_COVER = { width: 92, height: 143 } as const;

export interface CurrentBookWellProps {
  readonly bookId: BookId;
  /** Today's pages across all books ("read" of 27.3). */
  readonly pagesRead: number;
  readonly goal: number;
  /** Reading_Pace in minutes per page. */
  readonly pace: number;
}

interface HeroProps {
  readonly book: CatalogueBook;
  readonly page: number;
  readonly checkpoints: readonly BookCheckpoint[];
  readonly pace: number;
  readonly part: DailyPart | null;
}

function Hero({ book, page, checkpoints, pace, part }: HeroProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const source = coverSource(book.cover);
  const pct = percentRead(page, book.pages);
  const unpassed = checkpoints.filter((c) => !c.passed).map((c) => c.checkpoint.page);
  const m = minutesToCheckpoint(page, unpassed, pace);
  return (
    <View style={[styles.hero, { gap: s.heroRowGap }]}>
      {source !== undefined ? (
        <Image
          source={source}
          accessibilityRole="image"
          accessibilityLabel={t('today.coverLabel', { title: book.title })}
          resizeMode="cover"
          style={[HERO_COVER, { borderRadius: s.coverBorderRadius, boxShadow: [...tokens.shadow.cover] }]}
          testID="today-cover"
        />
      ) : null}
      <View style={[styles.text, { minWidth: s.heroTxtMinWidth }]}>
        <Eyebrow text={part !== null ? t('today.partEyebrow') : t('today.currentBookEyebrow')} />
        <ThemedText textStyle="heroTxtH2" colour="wellColor" accessibilityRole="header" style={{ marginTop: s.heroTxtH2MarginTop }}>
          {book.title}
        </ThemedText>
        <ThemedText textStyle="heroTxtBy" colour="heroTxtByColor" style={{ marginTop: s.heroTxtByMarginTop }}>
          {book.author}
        </ThemedText>
        <ProgressBar pct={pct} accessibilityLabel={t('today.percentRead', { pct })} style={styles.bar} testID="today-bar" />
        <ThemedText textStyle="heroTxtMeta" colour="heroTxtMetaColor" style={{ marginTop: s.heroTxtMetaMarginTop }} testID="today-meta">
          {part !== null
            ? t('today.partPages', { a: part.from, b: part.to })
            : m === null
              ? t('today.pageOf', { p: page, total: book.pages })
              : t('today.pageOfCheckpoint', { p: page, total: book.pages, m })}
        </ThemedText>
      </View>
    </View>
  );
}

export const CurrentBookWell = memo(function CurrentBookWell({ bookId, pagesRead, goal, pace }: CurrentBookWellProps) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const book = useBook(bookId).data;
  const state = useReadingState(bookId).data;
  const checkpoints = useBookCheckpoints(bookId).data ?? [];
  const streakInfo = useStreak().data;
  const streak = streakInfo?.current ?? 0;
  const part = useDailyPart(bookId).data ?? null;
  const view = goalView(pagesRead, goal);
  const k = view.left;

  let bold: string;
  let line: string;
  let action: string;
  if (view.met) {
    bold = t('today.goalMet');
    line = t('today.streakLit', { s: streak });
    action = t('today.keepReading');
  } else {
    bold = k === 1 ? t('today.pageLeft') : t('today.pagesLeft', { k });
    // a stored Freeze covered yesterday by itself (UI review): say so once, on the day after
    line =
      streakInfo?.frozenAutomatically === true
        ? t('today.freezeKept', { s: streak })
        : streak > 0
          ? t('today.keepStreak', { s: streak })
          : t('today.newCandle');
    action = k === 1 ? t('today.readNextOne') : t('today.readNext', { k });
  }
  if (part !== null) action = part.done ? t('today.keepReading') : t('today.readPart');

  return (
    <Well testID="today-well">
      {book !== undefined ? <Hero book={book} page={state?.furthestPage ?? 0} checkpoints={checkpoints} pace={pace} part={part} /> : null}
      <View style={[styles.goal, { gap: s.goalGap, marginVertical: s.goalMarginVertical }]}>
        <GoalRing
          pct={view.pct}
          label={t('today.ringValue', { read: pagesRead, goal })}
          accessibilityLabel={t('today.ringLabel', { read: pagesRead, goal })}
          testID="today-ring"
        />
        <View style={styles.goalText}>
          <ThemedText textStyle="goalPB" colour="goalPBColor" testID="today-left">
            {bold}
          </ThemedText>
          <ThemedText textStyle="goalP" colour="goalPColor">
            {line}
          </ThemedText>
        </View>
      </View>
      <Button variant="cream" icon="book-open" label={action} onPress={() => open('reader', { book: bookId })} testID="today-read" />
    </Well>
  );
});

const styles = StyleSheet.create({
  hero: { flexDirection: 'row' },
  text: { flex: 1, flexDirection: 'column' },
  bar: { marginTop: 'auto' },
  goal: { flexDirection: 'row', alignItems: 'center' },
  goalText: { flex: 1, minWidth: 0 },
});
