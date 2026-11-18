/**
 * Finished_Screen (27, `#finished`, index.html:798-814, app.css:411-415, 965-969, app.js:584-585,
 * Requirements 45.6 to 45.10): "You finished it", the finished Library_Card stamped with the finish
 * date, the earned panel when the finish pressed a Wax_Seal, and the foot: "Share my card", "Pick
 * the next book" and "Leave a note on the last page".
 *
 * - Reaching the screen moves the book to the Finished shelf with today's date (45.9); the card is
 *   read once that is done.
 * - "Share my card" copies the card's line to the clipboard, a Done_Control with "Card copied to
 *   share" (45.8).
 * - Once the User has left a note on the last page the link reads "Your note is on the last page"
 *   (45.10).
 *
 *   .fin{margin-top:22px;padding-bottom:74px;transform:rotate(-1.2deg)}  .fin .stamp.big{position:absolute;right:16px;bottom:18px}
 *   .fin .cover{width:56px;height:86px}  .lc-row{display:flex;gap:14px;align-items:center}
 *   .earned{display:flex;gap:14px;align-items:center;margin-top:24px;font-size:13.5px;line-height:1.45;color:var(--ink-2)}
 *   .earned b{display:block;color:var(--ink);font-size:14.5px}
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { CardText, LibraryCard, RuledArea, RuledRow, Stamp, WaxSeal } from '@/components/cards';
import { Button, DoneButton, TextLink } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { QuerySection } from '@/components/QuerySection';
import { useCopy, type CopyKey } from '@/copy';
import { copyToClipboard } from '@/device/clipboard';
import type { BookId, CatalogueBook, FinishedSummary, SealId } from '@/domain';
import { ordinal, stampDate } from '@/engines/format';
import { isUser } from '@/engines/raceViews';
import { useOpen } from '@/navigation';
import { useBook, useFinishedSummary, useMarkFinishedMutation, useRaces, useTodaySummary } from '@/query';
import { resolveFont } from '@/theme/fonts';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource } from '../library/parts/covers';

/** `b { font-weight: bold }` in `.earned b`. */
const BOLD = 700;
/** `<h2 class="center" style="margin-top:14px">` (index.html:803). */
const TITLE_MARGIN_TOP = 14;

/** The names and next lines of the seals a finish can press (45.7), by seal id. */
const SEAL_COPY = {
  'books-5': { name: 'finished.seal.books5', next: 'finished.seal.books5Next' },
  'books-10': { name: 'finished.seal.books10', next: 'finished.seal.books10Next' },
  'books-25': { name: 'finished.seal.books25', next: 'finished.seal.books25Next' },
  'books-russian-novels-1': { name: 'finished.seal.russianNovels1', next: 'finished.seal.russianNovels1Next' },
} as const satisfies Readonly<Record<SealId, { readonly name: CopyKey; readonly next: CopyKey }>>;

type SealCopy = (typeof SEAL_COPY)[keyof typeof SEAL_COPY];

const sealCopyOf = (id: SealId): SealCopy | undefined =>
  Object.prototype.hasOwnProperty.call(SEAL_COPY, id) ? SEAL_COPY[id as keyof typeof SEAL_COPY] : undefined;

function FinishedCard({ book, summary }: { readonly book: CatalogueBook; readonly summary: FinishedSummary }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const races = useRaces().data ?? [];
  const race = races.find((r) => r.bookId === book.id && r.readers.some(isUser));
  const cover = coverSource(book.cover);
  return (
    <LibraryCard
      head={t('finished.head')}
      tilt="finished"
      style={{ marginTop: s.finMarginTop, paddingBottom: s.finPaddingBottom }}
      testID="finished-card"
    >
      <View style={[styles.row, { gap: s.lcRowGap }]}>
        {cover !== undefined ? (
          <Image
            accessible={false}
            source={cover}
            resizeMode="cover"
            style={{ width: s.finCoverWidth, height: s.finCoverHeight, borderRadius: s.coverBorderRadius, boxShadow: [...tokens.shadow.cover] }}
          />
        ) : null}
        <View style={styles.rowText}>
          <CardText textStyle="lcRowB">{book.title}</CardText>
          <CardText textStyle="lcRowDivSpan">{book.author}</CardText>
          <CardText textStyle="lcRowDivSpan">{t('finished.borrowed', { date: stampDate(summary.borrowedOn) })}</CardText>
        </View>
      </View>
      <RuledArea>
        <RuledRow>
          <CardText>
            {summary.days === 1 ? t('finished.pagesInOne', { P: summary.pages }) : t('finished.pagesIn', { P: summary.pages, d: summary.days })}
          </CardText>
        </RuledRow>
        <RuledRow>
          <CardText>{t('finished.checkpoints', { a: summary.checkpointsPassed, b: summary.checkpoints })}</CardText>
        </RuledRow>
        {summary.racePlace !== undefined && race !== undefined ? (
          <RuledRow>
            <CardText>{t('finished.racePlace', { place: ordinal(summary.racePlace), n: race.readers.length })}</CardText>
          </RuledRow>
        ) : null}
      </RuledArea>
      <Stamp
        text={t('finished.stamp', { date: stampDate(summary.finishedOn) })}
        big
        style={[styles.stamp, { right: s.finStampBigRight, bottom: s.finStampBigBottom }]}
        testID="finished-stamp"
      />
    </LibraryCard>
  );
}

function Earned({ summary }: { readonly summary: FinishedSummary }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const seal = summary.seal;
  const copy = seal === undefined ? undefined : sealCopyOf(seal.id);
  if (seal === undefined || copy === undefined) return null;
  const b = tokens.text.earnedB;
  return (
    <View style={[styles.earned, { gap: s.earnedGap, marginTop: s.earnedMarginTop }]} testID="finished-earned">
      <WaxSeal emblem={seal.emblem} tone={seal.tone} pressed />
      <View style={styles.rowText}>
        <ThemedText textStyle="earnedB" colour="earnedBColor" style={{ fontFamily: resolveFont(b.family, BOLD, b.style) }}>
          {t('finished.sealEarned', { name: t(copy.name) })}
        </ThemedText>
        <ThemedText textStyle="earned" colour="earnedColor">
          {t(copy.next)}
        </ThemedText>
      </View>
    </View>
  );
}

function FinishedBody({ book, summary }: { readonly book: CatalogueBook; readonly summary: FinishedSummary }) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const shareText = t('finished.shareText', { title: book.title, author: book.author, P: summary.pages, d: summary.days });
  return (
    <>
      <FinishedCard book={book} summary={summary} />
      <Earned summary={summary} />
      <View style={[styles.foot, { paddingTop: s.footPaddingTop, gap: s.footGap }]}>
        <DoneButton
          variant="coal"
          icon="share-network"
          label={t('finished.share')}
          doneLabel={t('finished.shareDone')}
          run={async () => {
            const copied = await copyToClipboard(shareText);
            if (copied.kind !== 'ok') throw new Error('The card was not copied.');
          }}
          testID="finished-share"
        />
        <Button variant="ghost" label={t('finished.nextBook')} onPress={() => open('library')} testID="finished-next" />
        {summary.lastPageNoteLeft ? (
          <TextLink label={t('finished.noteLeft')} disabled testID="finished-note" />
        ) : (
          <TextLink
            label={t('finished.leaveNote')}
            accessibilityRole="link"
            onPress={() => open('note', { book: book.id, page: String(summary.pages), lastPage: '1' })}
            testID="finished-note"
          />
        )}
      </View>
    </>
  );
}

function Finished({ bookId }: { readonly bookId: BookId }) {
  const s = useTokens().size;
  const book = useBook(bookId);
  const mark = useMarkFinishedMutation();
  const { mutate, isSuccess } = mark;
  // 45.9: reaching the screen puts the book on the Finished shelf, then its card is read
  useEffect(() => {
    mutate(bookId);
  }, [mutate, bookId]);
  const summary = useFinishedSummary(bookId, { enabled: isSuccess });
  return (
    <QuerySection query={summary} placeholderHeight={s.finCoverHeight + s.finPaddingBottom}>
      {(sum) => (book.data === undefined ? null : <FinishedBody book={book.data} summary={sum} />)}
    </QuerySection>
  );
}

export function FinishedScreen() {
  const t = useCopy();
  const params = useLocalSearchParams<{ book?: string }>();
  const today = useTodaySummary({ enabled: params.book === undefined });
  const bookId = params.book ?? today.data?.currentBookId ?? null;
  return (
    <CreadScreen testID="screen-finished" layout="onboarding" spooky="finished">
      <ThemedText textStyle="obH2" accessibilityRole="header" style={[styles.center, { marginTop: TITLE_MARGIN_TOP }]}>
        {t('finished.title')}
      </ThemedText>
      {bookId !== null ? <Finished bookId={bookId} /> : null}
    </CreadScreen>
  );
}

const styles = StyleSheet.create({
  center: { textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  rowText: { flex: 1, minWidth: 0 },
  stamp: { position: 'absolute' },
  earned: { flexDirection: 'row', alignItems: 'center' },
  foot: { marginTop: 'auto' },
});
