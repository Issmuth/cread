/**
 * The First_Book_Screen (screen 09, `#firstbook`, design/index.html lines 209-230) (Requirement 25).
 *
 * The three short books of the shown Content_Variant (`.only-day` / `.only-night`), the first one
 * selected when the screen opens and again when the theme changes. "Start reading" puts the selected
 * book on the Reading shelf, and only then saves it as the first book, marks onboarding finished and
 * opens the Reader_Screen at its first page with the Navigation_History cleared (25.3, 25.7, 16.12).
 * "Browse the whole library" marks onboarding finished with no first book and opens the Library_Screen.
 */
import { useMemo, useState } from 'react';

import { QuerySection } from '@/components/QuerySection';
import { Button, FieldHint, Options, TextLink, type OptionItem } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { useCopy } from '@/copy';
import type { BookId, CatalogueBook, ContentVariant } from '@/domain';
import { useOpenWithClearedHistory } from '@/navigation';
import { useAddToReadingMutation, useFinishOnboardingMutation, useFirstBookOptions } from '@/query';
import { useStepSubmit } from '@/screens/setup/useStepSubmit';
import { Foot } from '@/screens/start/Foot';
import { ObHead } from '@/screens/start/ObHead';
import { useOnboardingStore } from '@/state/onboarding';
import { useSessionStore } from '@/state/session';
import { useTokens } from '@/theme/ThemeProvider';

import { useContentVariant } from '../library/parts/covers';
import { FirstBookCover } from './FirstBookCover';

type FirstBookControl = 'start' | 'browse';

/** The Canonical_Page the Reader_Screen opens on: page 1, at the book's first character (25.3). */
const FIRST_PAGE = '1';

/** The option a press chose, kept for the Content_Variant it was chosen in (25.2, 25.6). */
interface FirstBookChoice {
  readonly variant: ContentVariant;
  readonly book: BookId;
}

export function FirstBookScreen() {
  const t = useCopy();
  const s = useTokens().size;
  const openCleared = useOpenWithClearedHistory();
  const variant = useContentVariant();
  const books = useFirstBookOptions(variant);
  const addToReading = useAddToReadingMutation();
  const finish = useFinishOnboardingMutation();
  const [pick, setPick] = useState<FirstBookChoice | null>(null);
  const { submit, errorUnder } = useStepSubmit<FirstBookControl>();

  const first = books.data?.[0]?.id;
  const selected = pick !== null && pick.variant === variant ? pick.book : first;

  const options = (list: readonly CatalogueBook[]): OptionItem<BookId>[] =>
    list.map((book) => ({
      value: book.id,
      title: book.title,
      detail: book.author,
      tag: t('firstBook.minutes', { m: book.readMinutes }),
      leading: <FirstBookCover cover={book.cover} />,
    }));
  const placeholderHeight = useMemo(() => 3 * s.optMinHeight + 2 * s.optsGap, [s]);

  const start = () => {
    if (selected === undefined) return;
    submit(
      'start',
      async () => {
        await addToReading.mutateAsync(selected);
        await finish.mutateAsync();
        useOnboardingStore.getState().update({ firstBook: selected });
        useSessionStore.getState().update({ onboardingDone: true });
        return 'next';
      },
      () => openCleared('reader', { book: selected, page: FIRST_PAGE }),
    );
  };
  const browse = () =>
    submit(
      'browse',
      async () => {
        await finish.mutateAsync();
        useOnboardingStore.getState().update({ firstBook: null });
        useSessionStore.getState().update({ onboardingDone: true });
        return 'next';
      },
      // "the whole library" is Cread's catalogue, the Explore tab (UI review)
      () => openCleared('library', { tab: 'explore' }),
    );
  const errorLine = (control: FirstBookControl) => {
    const text = errorUnder(control);
    return text === undefined ? null : <FieldHint text={text} tone="bad" />;
  };

  return (
    <CreadScreen testID="screen-firstbook" layout="onboarding" spooky="firstbook">
      <ObHead screen="firstbook" step={6} title={t('firstBook.title')} lead={t('firstBook.lead')} />
      <QuerySection query={books} placeholderHeight={placeholderHeight} testID="firstbook-options">
        {(list) => (
          <Options
            testID="firstbook-options"
            options={options(list)}
            value={selected ?? ''}
            onChange={(book) => setPick({ variant, book })}
          />
        )}
      </QuerySection>
      <Foot>
        <Button
          testID="firstbook-start"
          variant="coal"
          label={t('firstBook.start')}
          unavailable={selected === undefined}
          onPress={start}
        />
        {errorLine('start')}
        <TextLink testID="firstbook-browse" label={t('firstBook.browse')} onPress={browse} accessibilityRole="link" />
        {errorLine('browse')}
      </Foot>
    </CreadScreen>
  );
}
