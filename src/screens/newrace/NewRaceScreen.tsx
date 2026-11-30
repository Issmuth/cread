/**
 * New_Race_Screen (30, `#newrace`, index.html:896-927, Requirement 48): the Book pick, the Readers
 * chips with "Invite by link", the Length options, the Rules and the send button.
 *
 * - The book is the `book` param (the Book_Screen's "Start a race", 48.5; the Rematch, 49.2), or the
 *   Book_Screen's own first book when none is given, as the Prototype fills `#nrBook` from the book page.
 * - The readers chosen on opening are the `readers` param (the Rematch's readers, 49.2; the friend of
 *   the Friend_Screen, 48.6); none otherwise.
 * - "4 weeks" and both Rules start selected (48.1, 48.2). The send button reads "Send {n} invitation(s)",
 *   or "Pick a reader first" and stays put while nobody is chosen (48.3, 48.8). With a reader chosen it
 *   creates the race and opens the Races_Screen (48.7); a failure shows its line under the button.
 */
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';

import { Button, errorCodeOf, FieldHint, Options, type OptionItem } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { QuerySection } from '@/components/QuerySection';
import { errorCopy, useCopy } from '@/copy';
import type { CatalogueBook, FriendListItem, RaceLength, RaceRules, ReaderId } from '@/domain';
import { useOpen } from '@/navigation';
import { useBook, useClubMates, useCreateRaceMutation, useFriends, useTodaySummary } from '@/query';

import { FIRST_BOOK } from '../book/BookScreen';
import { Nav2 } from '../library/parts/Nav2';
import { BookPickerSheet } from './BookPickerSheet';
import { BookPick, FieldLabel, RaceRulesPanel, ReaderChips } from './NewRaceParts';
import { readersOf } from './newRaceParams';

/** About the Book pick row. */
const BOOK_PLACEHOLDER = 84;
/** About two rows of reader chips. */
const READERS_PLACEHOLDER = 96;

const DEFAULT_RULES: RaceRules = { evenStart: true, ghostPace: true };

/** Pages a day to finish `pages` in `days` (48.2). */
export function pagesPerDay(pages: number, days: number): number {
  return Math.ceil(pages / days);
}

export function NewRaceScreen() {
  const t = useCopy();
  const params = useLocalSearchParams<{ book?: string; readers?: string }>();
  // the book the User is reading, unless a Book_Screen named one (UI review)
  const current = useTodaySummary({ enabled: params.book === undefined }).data?.currentBookId ?? undefined;
  const book = useBook(params.book ?? current ?? FIRST_BOOK);
  const friends = useFriends();
  return (
    <CreadScreen testID="screen-newrace" spooky="newrace">
      <Nav2 screen="newrace" title={t('newRace.title')} />
      <FieldLabel text={t('newRace.book')} style={{ marginTop: 0 }} />
      <QuerySection query={book} placeholderHeight={BOOK_PLACEHOLDER}>
        {(b) => (
          <QuerySection query={friends} placeholderHeight={READERS_PLACEHOLDER}>
            {(list) => <NewRaceForm key={b.id} initialBook={b} friends={list} initial={readersOf(params.readers)} />}
          </QuerySection>
        )}
      </QuerySection>
    </CreadScreen>
  );
}

interface NewRaceFormProps {
  readonly initialBook: CatalogueBook;
  readonly friends: readonly FriendListItem[];
  readonly initial: readonly ReaderId[];
}

function NewRaceForm({ initialBook, friends, initial }: NewRaceFormProps) {
  const t = useCopy();
  const open = useOpen();
  const create = useCreateRaceMutation();
  // the book can change in the picker sheet without losing the rest of the form (UI review)
  const [bookId, setBookId] = useState(initialBook.id);
  const [picking, setPicking] = useState(false);
  const book = useBook(bookId).data ?? initialBook;
  // friends first, then members of the User's clubs who are not friends (UI review)
  const mates = useClubMates().data;
  const invitable = useMemo(
    () => [...friends.map((f) => ({ reader: f.reader })), ...(mates ?? []).map((reader) => ({ reader }))],
    [friends, mates],
  );
  const known = useMemo(() => new Set(invitable.map((f) => f.reader.id)), [invitable]);
  const [chosen, setChosen] = useState<ReadonlySet<ReaderId>>(() => new Set(initial.filter((id) => known.has(id))));
  const [length, setLength] = useState<RaceLength>('fourWeeks');
  const [rules, setRules] = useState<RaceRules>(DEFAULT_RULES);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);

  const lengths: OptionItem<RaceLength>[] = [
    { value: 'twoWeeks', title: t('newRace.twoWeeks'), detail: t('newRace.perDay', { n: pagesPerDay(book.pages, 14) }) },
    { value: 'fourWeeks', title: t('newRace.fourWeeks'), detail: t('newRace.perDay', { n: pagesPerDay(book.pages, 28) }) },
    { value: 'noDeadline', title: t('newRace.noDeadline'), detail: t('newRace.firstToLast') },
  ];

  const toggle = (id: ReaderId, on: boolean) => {
    setChosen((was) => {
      const next = new Set(was);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  };

  const n = chosen.size;
  const label = n === 0 ? t('newRace.pickFirst') : n === 1 ? t('newRace.sendOne', { n }) : t('newRace.sendMany', { n });

  const send = async () => {
    if (n === 0 || pending.current) return;
    pending.current = true;
    setError(null);
    try {
      // the chips' order, as the Prototype reads the pressed chips
      const readers = invitable.map((f) => f.reader.id).filter((id) => chosen.has(id));
      await create.mutateAsync({ bookId: book.id, readers, length, rules });
      open('race');
    } catch (reason) {
      setError(t(errorCopy(errorCodeOf(reason), 'action')));
    } finally {
      pending.current = false;
    }
  };

  return (
    <>
      <BookPick book={book} onChange={() => setPicking(true)} />
      <BookPickerSheet
        open={picking}
        onClose={() => setPicking(false)}
        onPick={(id) => {
          setBookId(id);
          setPicking(false);
        }}
      />
      <FieldLabel text={t('newRace.readers')} />
      <ReaderChips friends={invitable} chosen={chosen} onToggle={toggle} />
      <FieldLabel text={t('newRace.length')} />
      <Options options={lengths} value={length} onChange={setLength} style={{ marginTop: 0 }} testID="newrace-length" />
      <FieldLabel text={t('newRace.rules')} />
      <RaceRulesPanel rules={rules} onChange={setRules} />
      <Button variant="coal" label={label} unavailable={n === 0} onPress={send} testID="newrace-send" />
      {error !== null ? <FieldHint text={error} tone="bad" /> : null}
    </>
  );
}
