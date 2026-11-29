/**
 * The Book_Screen's buttons (index.html:530-531, `showBook()` in app.js:699-704, Requirement 34.3 to
 * 34.9): the one main action, then "Start a race" beside the second button, a Done_Control whose words
 * follow where the book stands. The second button keeps the state it opened with, so pressing it
 * changes the button's words and not the button (app.js:700, "a fresh button" per book). While the book
 * is being read the second button opens its Contents.
 *
 * Below them, for a book being read or on Up next, the Daily parts switch (UI review): saved per book,
 * a part the size of the daily goal each morning at the time chosen in the reading aids.
 */
import { memo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, DoneButton, FieldHint, ToggleRow } from '@/components/controls';
import type { IconName } from '@/components/vector';
import { useCopy } from '@/copy';
import type { CatalogueBook } from '@/domain';
import type { BookPageView, BookSideAction } from '@/engines/bookPage';
import { copyToClipboard } from '@/device';
import { useOpen } from '@/navigation';
import { useAddToReadingMutation, useAddToUpNextMutation, useReadingState, useRemoveFromUpNextMutation, useSetDailyPartsMutation } from '@/query';
import { useDailyPartsStore } from '@/state/dailyParts';
import { useOnboardingStore } from '@/state/onboarding';
import { useTokens } from '@/theme/ThemeProvider';

/** `label` in `showBook()`: the icon, the words and the confirmation of each second button. */
const SIDE = {
  offUpNext: { icon: 'minus', label: 'book.offUpNext', done: 'book.offUpNextDone' },
  shareCard: { icon: 'share-network', label: 'book.shareCard', done: 'book.shareCardDone' },
  addUpNext: { icon: 'plus', label: 'book.addUpNext', done: 'book.addUpNextDone' },
} as const satisfies Readonly<Record<Exclude<BookSideAction, 'contents'>, { icon: IconName; label: string; done: string }>>;

export interface BookActionsProps {
  readonly book: CatalogueBook;
  readonly page: number | null;
  readonly view: BookPageView;
}

export const BookActions = memo(function BookActions({ book, page, view }: BookActionsProps) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const addUpNext = useAddToUpNextMutation();
  const addToReading = useAddToReadingMutation();
  const offUpNext = useRemoveFromUpNextMutation();
  const [notBundled, setNotBundled] = useState(false);
  const [side] = useState<BookSideAction>(view.side);
  const reading = useReadingState(book.id).data;
  const setParts = useSetDailyPartsMutation();
  const goal = useOnboardingStore((s) => s.dailyGoal);
  const morning = useDailyPartsStore((s) => s.morning);
  const partsOffered = view.main === 'continue' || side === 'offUpNext';

  let main: string;
  if (view.main === 'continue') main = t('book.continueAt', { page: page ?? 0 });
  else if (view.main === 'again') main = t('book.readAgain');
  else main = t('book.startReading');

  // A Bundled_Book opens the Reader_Screen at the User's place (34.7); another stays here (34.8).
  // Starting one puts it on the Reading shelf first, so Today shows it as the current book (found on a
  // device: a book started from its page stayed off every shelf); the reader opens either way.
  const go = () => {
    if (!book.bundled) return setNotBundled(true);
    const read = () => open('reader', { book: book.id });
    if (view.main === 'continue' || view.main === 'again') return read();
    void addToReading.mutateAsync(book.id).then(read, read);
  };
  const run = () => {
    if (side === 'addUpNext') return addUpNext.mutateAsync(book.id).then(() => undefined);
    if (side === 'offUpNext') return offUpNext.mutateAsync(book.id).then(() => undefined);
    if (side === 'shareCard') {
      // "Card copied to share" means it is on the clipboard, as on the Finished_Screen (45.8).
      return copyToClipboard(t('book.shareText', { title: book.title, author: book.author })).then((copied) => {
        if (copied.kind !== 'ok') throw new Error('The card was not copied.');
      });
    }
    return undefined;
  };

  return (
    <>
      <Button variant="coal" icon="book-open" label={main} onPress={go} testID="book-go" />
      {notBundled ? <FieldHint text={t('book.notBundled')} live testID="book-not-bundled" /> : null}
      <View style={[styles.twin, { gap: s.twin2Gap, marginTop: s.twin2MarginTop }]}>
        <View style={styles.cell}>
          <Button
            variant="ghost"
            twin
            icon="sword"
            label={t('book.startRace')}
            onPress={() => open('newrace', { book: book.id })}
            testID="book-race"
          />
        </View>
        {side === 'contents' ? (
          <View style={styles.cell}>
            <Button
              variant="ghost"
              twin
              icon="circles-four"
              label={t('book.contents')}
              onPress={() => open('contents', { book: book.id })}
              testID="book-side"
            />
          </View>
        ) : (
          <DoneButton
            variant="ghost"
            twin
            icon={SIDE[side].icon}
            label={t(SIDE[side].label)}
            doneLabel={t(SIDE[side].done)}
            run={run}
            style={styles.cell}
            testID="book-side"
          />
        )}
      </View>
      {partsOffered ? (
        <ToggleRow
          label={t('book.dailyParts')}
          detail={t('book.dailyPartsDetail', { n: goal, time: morning })}
          value={reading?.dailyParts === true}
          onChange={(on) => setParts.mutate({ bookId: book.id, on })}
          style={{ marginTop: s.twin2MarginTop, paddingHorizontal: 0 }}
          testID="book-daily-parts"
        />
      ) : null}
    </>
  );
});

const styles = StyleSheet.create({
  // .twin2 { display: grid; grid-template-columns: 1fr 1fr }
  twin: { flexDirection: 'row', alignItems: 'stretch' },
  cell: { flex: 1, flexBasis: 0 },
});
