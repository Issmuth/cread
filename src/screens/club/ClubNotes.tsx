/**
 * The Club_Screen's "Margin notes" block (`#clubNotes`, index.html:1021-1027, app.css:295-304,
 * Requirement 50.4): "Up to your page", each club note the User may read (the writer's avatar, the
 * name linking to the Friend_Screen, "· ch. {c}, p. {p}", the note in the book face and its kudos),
 * the locked panel of notes waiting further on, and "Leave a note at page {p}".
 *
 *   .mnote{display:grid;grid-template-columns:36px 1fr;gap:12px;padding:14px 0}
 *   .mnote+.mnote{border-top:1px solid rgba(var(--ink-rgb),.16)}
 */
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/cards';
import { BlockHead, Button } from '@/components/controls';
import { useCopy } from '@/copy';
import type { NotesForReader, NoteView } from '@/domain';
import { useOpen } from '@/navigation';
import { useNoteKudosMutation } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { useRacePicture } from '../race/parts/racePicture';
import { LockedPanel } from '../reading/Press';
import { ClapButton } from '../today/ClapButton';

export interface ClubNotesProps {
  readonly notes: NotesForReader;
  /** The User's page in the club's book: where a new note is pinned. */
  readonly page: number;
  readonly onLeaveNote: () => void;
}

export const ClubNotes = memo(function ClubNotes({ notes, page, onLeaveNote }: ClubNotesProps) {
  const t = useCopy();
  const s = useTokens().size;
  const waiting = notes.waiting;
  const chapter = notes.waitingChapter ?? 0;
  return (
    <View style={{ marginTop: s.blockMarginTop }} testID="club-notes">
      <BlockHead title={t('club.notes')} note={t('club.notesNote')} />
      {notes.shown.map((n, i) => (
        <NoteRow key={n.note.id} view={n} divider={i > 0} />
      ))}
      {waiting > 0 ? (
        <LockedPanel
          title={waiting === 1 ? t('club.notesWaitOne', { c: chapter }) : t('club.notesWait', { n: waiting, c: chapter })}
          line={t('club.notesWaitLine')}
        />
      ) : null}
      <Button
        variant="coal"
        icon="note-pencil"
        label={t('club.leaveNote', { p: page })}
        onPress={onLeaveNote}
        style={{ marginTop: s.composeMarginTop }}
        testID="club-leave-note"
      />
    </View>
  );
});

const NoteRow = memo(function NoteRow({ view, divider }: { readonly view: NoteView; readonly divider: boolean }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const open = useOpen();
  const picture = useRacePicture();
  const kudos = useNoteKudosMutation();
  const { note, writer, chapter } = view;
  const you = writer.avatar.kind === 'self';
  return (
    <View
      style={[
        styles.mnote,
        { gap: s.mnoteGap, paddingVertical: s.mnotePaddingVertical },
        divider && { borderTopWidth: s.mnoteNextMnoteBorderTopWidth, borderTopColor: tokens.colour.mnoteNextMnoteBorderTopColor },
      ]}
      testID={`club-note-${note.id}`}
    >
      <Avatar picture={picture(writer.avatar)} />
      <View style={styles.text}>
        <ThemedText textStyle="mnoteH4">
          {you ? (
            t('club.you')
          ) : (
            <ThemedText
              textStyle="mnoteH4"
              accessibilityRole="link"
              onPress={() => open('friend', { who: writer.id })}
              style={styles.link}
            >
              {writer.name}
            </ThemedText>
          )}{' '}
          <ThemedText textStyle="mnoteH4Span" colour="mnoteH4SpanColor">
            {t('club.noteWhere', { c: chapter, p: note.page })}
          </ThemedText>
        </ThemedText>
        <ThemedText textStyle="mnoteP" style={{ marginTop: s.mnotePMarginTop }}>
          {note.text}
        </ThemedText>
        <View style={styles.clapRow}>
          <ClapButton
            kudos={view.kudos}
            onPress={() => kudos.mutate({ id: note.id, given: !view.kudos.given })}
            height={s.mnoteClapHeight}
            style={{
              marginTop: s.mnoteClapMarginTop,
              marginRight: s.mnoteClapMarginRight,
              marginBottom: s.mnoteClapMarginBottom,
              marginLeft: s.mnoteClapMarginLeft,
            }}
            testID={`club-note-kudos-${note.id}`}
          />
        </View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  mnote: { flexDirection: 'row', alignItems: 'flex-start' },
  text: { flex: 1, minWidth: 0 },
  // `a{color:inherit}` leaves the browser's underline on the name link
  link: { textDecorationLine: 'underline' },
  clapRow: { alignSelf: 'flex-start' },
});
