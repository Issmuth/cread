/**
 * The Book_Screen's buttons (index.html:530-531, `showBook()` in app.js:699-704, Requirement 34.3 to
 * 34.9): the one main action, then "Start a race" beside the second button, a Done_Control whose words
 * follow where the book stands. The second button keeps the state it opened with, so pressing it
 * changes the button's words and not the button (app.js:700, "a fresh button" per book).
 */
import { memo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, DoneButton, FieldHint } from '@/components/controls';
import type { IconName } from '@/components/vector';
import { useCopy } from '@/copy';
import type { CatalogueBook } from '@/domain';
import type { BookPageView, BookSideAction } from '@/engines/bookPage';
import { useOpen } from '@/navigation';
import { useAddToUpNextMutation, useRemoveFromUpNextMutation } from '@/query';
import { useTokens } from '@/theme/ThemeProvider';

/** `label` in `showBook()`: the icon, the words and the confirmation of each second button. */
const SIDE = {
  dailyParts: { icon: 'calendar-blank', label: 'book.dailyParts', done: 'book.dailyPartsDone' },
  offUpNext: { icon: 'minus', label: 'book.offUpNext', done: 'book.offUpNextDone' },
  shareCard: { icon: 'share-network', label: 'book.shareCard', done: 'book.shareCardDone' },
  addUpNext: { icon: 'plus', label: 'book.addUpNext', done: 'book.addUpNextDone' },
} as const satisfies Readonly<Record<BookSideAction, { icon: IconName; label: string; done: string }>>;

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
  const offUpNext = useRemoveFromUpNextMutation();
  const [notBundled, setNotBundled] = useState(false);
  const [side] = useState<BookSideAction>(view.side);
  const look = SIDE[side];

  let main: string;
  if (view.main === 'continue') main = t('book.continueAt', { page: page ?? 0 });
  else if (view.main === 'again') main = t('book.readAgain');
  else main = t('book.startReading');

  // A Bundled_Book opens the Reader_Screen at the User's place (34.7); another stays here (34.8).
  const go = () => (book.bundled ? open('reader', { book: book.id }) : setNotBundled(true));
  const run = () => {
    if (side === 'addUpNext') return addUpNext.mutateAsync(book.id).then(() => undefined);
    if (side === 'offUpNext') return offUpNext.mutateAsync(book.id).then(() => undefined);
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
        <DoneButton
          variant="ghost"
          twin
          icon={look.icon}
          label={t(look.label)}
          doneLabel={t(look.done)}
          run={run}
          style={styles.cell}
          testID="book-side"
        />
      </View>
    </>
  );
});

const styles = StyleSheet.create({
  // .twin2 { display: grid; grid-template-columns: 1fr 1fr }
  twin: { flexDirection: 'row', alignItems: 'stretch' },
  cell: { flex: 1, flexBasis: 0 },
});
