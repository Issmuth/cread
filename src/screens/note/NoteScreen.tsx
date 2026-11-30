/**
 * Note_Screen (34, `#note`, index.html:1041-1056, Requirement 51): the passage row "{title}, page {p}"
 * with its chapter, the line quoted from that page, "Your note" with its lock hint, "Who can read it"
 * and "Leave the note".
 *
 * The params say where it opened from (51.2): `club` from the Club_Screen ({club}, Friends, Only me);
 * `lastPage` from the Finished_Screen (Friends, Only me, Everyone, with the finish lock hint);
 * otherwise the Contents_Screen (Race readers first for a raced book). The first audience is chosen
 * (51.3); "Leave the note" waits for text (51.4), saves the note and goes back where it came from (51.5).
 */
import { useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Button, errorCodeOf, Field, FieldHint, Segmented, type SegmentOption } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { errorCopy, useCopy } from '@/copy';
import type { Audience } from '@/domain';
import { pageQuote } from '@/engines/clubViews';
import { useBack } from '@/navigation';
import { useAddNoteMutation, useBook, useClub, useRaces } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { FieldLabel } from '../newrace/NewRaceParts';
import { Nav2 } from '../library/parts/Nav2';
import { raceOf, isUserReader } from '../reading/useReadingBook';
import { useReaderBook, type ReaderBook } from '../reading/useReaderBook';
import { PassageThumb } from '../shared/PassageThumb';
import { Scrap } from '../shared/Scrap';
import { Press } from '../today/parts/Well';
import { NotFoundScreen } from '@/screens/notfound/NotFound';

/** `<textarea rows="4">`. */
const NOTE_ROWS = 4;
/** The longest margin note the Cread_API keeps (backend Requirement 31.3). */
export const NOTE_MAX_LENGTH = 500;
/** `style="margin-top:22px"` on "Leave the note" (index.html:1051). */
const POST_MARGIN_TOP = 22;

/** The chapter holding Canonical_Page `page`: the chapter headings at or before its first character. */
function chapterAt(book: ReaderBook, page: number): number {
  const at = book.canonicalOffsets[page - 1] ?? 0;
  return Math.max(1, book.headings.filter((h) => h.level === 'chapter' && h.offset <= at).length);
}

export function NoteScreen() {
  const t = useCopy();
  const bookId = useLocalSearchParams<{ book?: string }>().book ?? '';
  // A note is always on a page of a book; without one there is nothing to write on.
  if (bookId === '') return <NotFoundScreen line={t('notFound.noBook')} />;
  return <NoteForm />;
}

function NoteForm() {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const back = useBack('note');
  const params = useLocalSearchParams<{ book?: string; page?: string; club?: string; lastPage?: string }>();
  const bookId = params.book ?? '';
  const page = Math.max(1, Number(params.page ?? '1') || 1);
  const lastPage = params.lastPage === '1';
  const clubId = params.club;
  const book = useBook(bookId).data;
  const club = useClub(clubId ?? '', { enabled: clubId !== undefined }).data;
  const races = useRaces().data;
  const text = useReaderBook(bookId === '' ? null : bookId);
  const add = useAddNoteMutation();

  const raced = raceOf(races, bookId, isUserReader) !== null;
  const audiences: SegmentOption<Audience>[] =
    clubId !== undefined
      ? [
          { value: 'club', label: club?.club.name ?? '' },
          { value: 'friends', label: t('note.friends') },
          { value: 'me', label: t('note.me') },
        ]
      : lastPage
        ? [
            { value: 'friends', label: t('note.friends') },
            { value: 'me', label: t('note.me') },
            { value: 'everyone', label: t('note.everyone') },
          ]
        : [
            ...(raced ? [{ value: 'race' as const, label: t('note.race') }] : []),
            { value: 'friends', label: t('note.friends') },
            { value: 'me', label: t('note.me') },
          ];
  const [chosen, setChosen] = useState<Audience | null>(null);
  const audience = chosen ?? audiences[0].value;
  const [note, setNote] = useState('');
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);

  const quote = text === null ? null : pageQuote(text.text, text.canonicalOffsets, page);
  const sub = lastPage ? t('note.whereLast') : text === null ? '' : t('note.whereNow', { c: chapterAt(text, page) });
  const empty = note.trim() === '';

  const post = async () => {
    if (empty || pending.current) return;
    pending.current = true;
    setError(null);
    try {
      await add.mutateAsync({ bookId, page, audience, text: note.trim(), ...(lastPage ? { lastPage: true } : {}) });
      back();
    } catch (reason) {
      setError(t(errorCopy(errorCodeOf(reason), 'action')));
    } finally {
      pending.current = false;
    }
  };

  return (
    <CreadScreen testID="screen-note" layout="tabs" spooky="note" bar={<RouteTabBar current="club" />}>
      <Nav2 screen="note" title={t('note.title')} />
      <Press style={[styles.passage, { gap: s.passageGap, paddingVertical: s.passagePaddingVertical, paddingHorizontal: s.passagePaddingHorizontal }]}>
        <PassageThumb />
        <View style={styles.text}>
          <ThemedText textStyle="passageB" testID="note-where">
            {t('note.where', { title: book?.title ?? '', p: page })}
          </ThemedText>
          {sub !== '' ? (
            <ThemedText textStyle="passageSmall" colour="passageSmallColor" testID="note-sub">
              {sub}
            </ThemedText>
          ) : null}
        </View>
      </Press>
      {quote !== null ? <Scrap text={quote} testID="note-quote" /> : null}
      <Field
        label={t('note.label')}
        value={note}
        onChangeText={setNote}
        multiline
        maxLength={NOTE_MAX_LENGTH}
        numberOfLines={NOTE_ROWS}
        hint={lastPage ? t('note.lockFinish') : t('note.lock', { p: page })}
        hintIcon="lock-simple"
        containerStyle={{ marginTop: 0 }}
        testID="note-text"
      />
      <FieldLabel text={t('note.who')} />
      <Segmented options={audiences} value={audience} onChange={setChosen} accessibilityLabel={t('note.who')} testID="note-who" />
      <Button
        variant="coal"
        icon="note-pencil"
        label={t('note.post')}
        unavailable={empty}
        onPress={post}
        style={{ marginTop: POST_MARGIN_TOP }}
        testID="note-post"
      />
      {error !== null ? <FieldHint text={error} tone="bad" /> : null}
    </CreadScreen>
  );
}

const styles = StyleSheet.create({
  // .passage { display: grid; grid-template-columns: 44px 1fr auto; align-items: center }
  passage: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
});
