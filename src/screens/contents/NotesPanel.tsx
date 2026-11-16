/**
 * The Contents_Screen's Notes and Words panels (index.html:670-686; 40.5, 40.6).
 * - Notes: each note the User may read, with the writer's avatar, "<b>{writer}</b> · page {p}" ("You"
 *   for the User) and the note, opening the Reader_Screen at its page; the locked panel "{n} notes
 *   wait past page {p}"; and the ghost button "Leave a note on page {p}" for the current page.
 * - Words: each word saved from this book with "Page {p} · due today" or its due date, opening the
 *   Words_Screen.
 */
import { memo, type ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar, type AvatarPicture } from '@/components/cards';
import { Button, RowIcon } from '@/components/controls';
import { Icon } from '@/components/vector';
import { useCopy } from '@/copy';
import type { NoteView, SavedWord } from '@/domain';
import { resolveFont } from '@/theme/fonts';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { LockedPanel, Press } from '../reading/Press';

/** `style="margin-top:14px"` (index.html:676, 677). */
const INLINE_GAP = 14;
/** `.row p b`. */
const BOLD = 700;

interface RowProps {
  readonly leading: ReactNode;
  readonly title: string;
  readonly after?: string;
  readonly detail: string;
  readonly divider: boolean;
  readonly onPress: () => void;
}

/** `.row` with a bold title run followed by plain text and a `small` line. */
const Row = memo(function Row({ leading, title, after, detail, divider, onPress }: RowProps) {
  const { size, colour, text } = useTokens();
  return (
    <Pressable
      accessibilityRole="link"
      onPress={onPress}
      style={[
        styles.row,
        { gap: size.rowGap, minHeight: size.rowMinHeight, paddingVertical: size.rowPaddingVertical },
        divider && { borderTopWidth: size.rowNextRowBorderTopWidth, borderTopColor: colour.rowNextRowBorderTopColor },
      ]}
    >
      {leading}
      <View style={styles.text}>
        <ThemedText textStyle="rowP">
          <ThemedText textStyle="rowP" style={{ fontFamily: resolveFont(text.rowP.family, BOLD) }}>
            {title}
          </ThemedText>
          {after ?? ''}
        </ThemedText>
        <ThemedText textStyle="rowSmall" colour="rowSmallColor" style={{ marginTop: size.rowSmallMarginTop }}>
          {detail}
        </ThemedText>
      </View>
      <Icon name="caret-right" size={size.rowIconFontSize} colour="rowIconColor" />
    </Pressable>
  );
});

export interface NotesPanelProps {
  readonly notes: readonly NoteView[];
  readonly waiting: number;
  readonly furthest: number;
  readonly currentPage: number;
  readonly picture: (note: NoteView) => AvatarPicture;
  readonly onNote: (note: NoteView) => void;
  readonly onLeaveNote: () => void;
}

export const NotesPanel = memo(function NotesPanel(props: NotesPanelProps) {
  const t = useCopy();
  return (
    <View>
      {props.notes.length > 0 ? (
        <Press>
          {props.notes.map((n, i) => (
            <Row
              key={n.note.id}
              leading={<Avatar picture={props.picture(n)} />}
              title={n.writer.avatar.kind === 'self' ? t('contents.you') : n.writer.name}
              after={t('contents.notePage', { p: n.note.page })}
              detail={n.note.text}
              divider={i > 0}
              onPress={() => props.onNote(n)}
            />
          ))}
        </Press>
      ) : null}
      {props.waiting > 0 ? (
        <LockedPanel
          title={t('contents.notesWait', { n: props.waiting, p: props.furthest })}
          line={t('contents.notesWaitLine')}
          style={{ marginTop: INLINE_GAP }}
        />
      ) : null}
      <Button
        variant="ghost"
        icon="note-pencil"
        label={t('contents.leaveNote', { p: props.currentPage })}
        onPress={props.onLeaveNote}
        style={{ marginTop: INLINE_GAP }}
      />
    </View>
  );
});

export interface WordsPanelProps {
  readonly words: readonly SavedWord[];
  readonly today: string | null;
  readonly onWord: () => void;
}

/** "18 April" for an ISO date. */
function dayMonth(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' });
}

export const WordsPanel = memo(function WordsPanel({ words, today, onWord }: WordsPanelProps) {
  const t = useCopy();
  if (words.length === 0) return null;
  return (
    <Press>
      {words.map((w, i) => (
        <Row
          key={w.word}
          leading={<RowIcon icon="bookmark-simple" />}
          title={w.word}
          detail={
            today !== null && w.due <= today
              ? t('contents.wordDueToday', { p: w.page })
              : t('contents.wordDue', { p: w.page, date: dayMonth(w.due) })
          }
          divider={i > 0}
          onPress={onWord}
        />
      ))}
    </Press>
  );
});

const styles = StyleSheet.create({
  // .row { display: grid; grid-template-columns: 36px 1fr auto; align-items: center }
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
});
