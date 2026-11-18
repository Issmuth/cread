/**
 * New_Club_Screen (37, `#newclub`, index.html:1119-1146, Requirement 53.4 to 53.7): the Name field,
 * the Book pick with "Change", the Pace options, "Where you meet", the Readers chips, "Open to anyone"
 * and the start button.
 *
 * - The book is the `book` param, or the Prototype's Frankenstein (index.html:1128).
 * - "Four chapters a week" is chosen to begin with; each pace says when the book is done from the
 *   book's chapters (a bundled book's chapter headings, or the catalogue's count), and leaves that
 *   line out for a book whose chapters are not known.
 * - The start button counts the chosen readers, or asks for one first; it also waits for a name. It
 *   creates the club and opens the Club_Screen on it (53.6), with any meeting place (53.7).
 */
import { useLocalSearchParams } from 'expo-router';
import { useMemo, useRef, useState } from 'react';

import { Button, errorCodeOf, Field, FieldHint, Options, ToggleRow, type OptionItem } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { errorCopy, useCopy } from '@/copy';
import type { CatalogueBook, ClubPace, FriendListItem, ReaderId } from '@/domain';
import { useOpen } from '@/navigation';
import { useBook, useCreateClubMutation, useFriends } from '@/query';

import { Nav2 } from '../library/parts/Nav2';
import { BookPick, FieldLabel, ReaderChips } from '../newrace/NewRaceParts';
import { readerBookOf } from '../reading/useReaderBook';
import { Press } from '../today/parts/Well';

/** The Prototype's club book (index.html:1128). */
export const NEW_CLUB_BOOK = 'frankenstein';
/** `maxlength="24"` (index.html:1126). */
export const CLUB_NAME_MAX = 24;
/** `style="margin:16px 0 18px"` around "Open to anyone" (index.html:1140). */
const OPEN_MARGIN_TOP = 16;
const OPEN_MARGIN_BOTTOM = 18;
/** `style="margin-top:6px"` on "Where you meet" (index.html:1134). */
const WHERE_MARGIN_TOP = 6;
/** Four chapters a week. */
const CHAPTERS_A_WEEK = 4;
/** About the Book pick row and the chips. */
const PLACEHOLDER_HEIGHT = 180;

/** A book's chapters: its chapter headings when its text is bundled, else the catalogue's count. */
export function chaptersOf(book: CatalogueBook): number | undefined {
  if (book.chapters !== undefined) return book.chapters;
  const text = book.bundled ? readerBookOf(book.id) : null;
  const n = text?.headings.filter((h) => h.level === 'chapter').length ?? 0;
  return n > 0 ? n : undefined;
}

export function NewClubScreen() {
  const t = useCopy();
  const param = useLocalSearchParams<{ book?: string }>().book;
  const book = useBook(param ?? NEW_CLUB_BOOK);
  const friends = useFriends();
  return (
    <CreadScreen testID="screen-newclub" layout="tabs" spooky="newclub" bar={<RouteTabBar current="club" />}>
      <Nav2 screen="newclub" title={t('newClub.title')} />
      <QuerySection query={book} placeholderHeight={PLACEHOLDER_HEIGHT}>
        {(b) => (
          <QuerySection query={friends} placeholderHeight={PLACEHOLDER_HEIGHT}>
            {(list) => <NewClubForm book={b} friends={list} />}
          </QuerySection>
        )}
      </QuerySection>
    </CreadScreen>
  );
}

function NewClubForm({ book, friends }: { readonly book: CatalogueBook; readonly friends: readonly FriendListItem[] }) {
  const t = useCopy();
  const open = useOpen();
  const create = useCreateClubMutation();
  const [name, setName] = useState('');
  const [pace, setPace] = useState<ClubPace>('fourChaptersAWeek');
  const [place, setPlace] = useState('');
  const [chosen, setChosen] = useState<ReadonlySet<ReaderId>>(() => new Set());
  const [openToAnyone, setOpenToAnyone] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);

  const chapters = useMemo(() => chaptersOf(book), [book]);
  const paces: OptionItem<ClubPace>[] = [
    {
      value: 'chapterADay',
      title: t('newClub.chapterADay'),
      ...(chapters !== undefined ? { detail: t('newClub.doneDays', { n: chapters }) } : {}),
    },
    {
      value: 'fourChaptersAWeek',
      title: t('newClub.fourAWeek'),
      ...(chapters !== undefined ? { detail: t('newClub.doneWeeks', { n: Math.ceil(chapters / CHAPTERS_A_WEEK) }) } : {}),
    },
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
  const trimmed = name.trim();
  const label = n === 0 ? t('newClub.pickFirst') : n === 1 ? t('newClub.startOne', { n }) : t('newClub.startMany', { n });

  const start = async () => {
    if (n === 0 || trimmed === '' || pending.current) return;
    pending.current = true;
    setError(null);
    try {
      const readers = friends.map((f) => f.reader.id).filter((id) => chosen.has(id));
      const where = place.trim();
      const club = await create.mutateAsync({
        name: trimmed,
        bookId: book.id,
        pace,
        readers,
        openToAnyone,
        ...(where !== '' ? { meetingPlace: where } : {}),
      });
      open('club', { club: club.id });
    } catch (reason) {
      setError(t(errorCopy(errorCodeOf(reason), 'action')));
    } finally {
      pending.current = false;
    }
  };

  return (
    <>
      <Field
        label={t('newClub.name')}
        value={name}
        onChangeText={setName}
        placeholder={t('newClub.namePlaceholder')}
        maxLength={CLUB_NAME_MAX}
        autoComplete="off"
        containerStyle={{ marginTop: 0 }}
        testID="newclub-name"
      />
      <FieldLabel text={t('newClub.book')} />
      <BookPick book={book} meta={t('newClub.bookMeta', { author: book.author, pages: book.pages })} testID="newclub-book" />
      <FieldLabel text={t('newClub.pace')} />
      <Options options={paces} value={pace} onChange={setPace} style={{ marginTop: 0 }} testID="newclub-pace" />
      <Field
        label={t('newClub.where')}
        value={place}
        onChangeText={setPlace}
        placeholder={t('newClub.wherePlaceholder')}
        hint={t('newClub.whereHint')}
        autoComplete="off"
        containerStyle={{ marginTop: WHERE_MARGIN_TOP }}
        testID="newclub-where"
      />
      <FieldLabel text={t('newClub.readers')} />
      <ReaderChips friends={friends} chosen={chosen} onToggle={toggle} inviteLink={false} testID="newclub-reader" />
      <Press style={{ marginTop: OPEN_MARGIN_TOP, marginBottom: OPEN_MARGIN_BOTTOM }}>
        <ToggleRow
          label={t('newClub.open')}
          detail={openToAnyone ? t('newClub.openOn') : t('newClub.openOff')}
          value={openToAnyone}
          onChange={setOpenToAnyone}
          testID="newclub-open"
        />
      </Press>
      <Button variant="coal" label={label} unavailable={n === 0 || trimmed === ''} onPress={start} testID="newclub-start" />
      {error !== null ? <FieldHint text={error} tone="bad" /> : null}
    </>
  );
}
