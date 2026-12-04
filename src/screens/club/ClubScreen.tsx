/**
 * Club_Screen (33, `#club`, index.html:995-1039, `showClub()` in app.js:815-820, Requirement 50): the
 * club head with its Club_Sheet, the schedule well and the "Margin notes" block, over the Tab_Bar.
 *
 * - The club shown is the `club` param (an inbox row, a new club, 53.6) or the User's first club; the
 *   Club_Sheet switches it in place (50.6), and a club the User has left gives way to the first one.
 * - A club with no Track data and no notes hides the Track, ticks, nudges, notes and avatar stack and
 *   shows "No notes yet" (50.7). With no club at all the screen offers Find and Start (50.8).
 * - "Leave a note at page {p}" opens the Note_Screen on the User's page in the club's book.
 */
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

import { Button, PickChip } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { EmptyNote } from '@/components/states';
import { useCopy } from '@/copy';
import type { Club, ClubDetail, ClubId, ReadAlongId } from '@/domain';
import { useOpen } from '@/navigation';
import { useBook, useClub, useMyClubs, useReadAlong, useReadingState } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { LockedPanel } from '../reading/Press';
import { ClubHead } from './ClubHead';
import { ClubNotes } from './ClubNotes';
import { ClubSheet } from './ClubSheet';
import { ReadAlongEvent } from '../today/ReadAlongWell';
import { ScheduleWell } from './ScheduleWell';

/** About the head and the schedule well. */
const PLACEHOLDER_HEIGHT = 320;
/** `quiet.style.marginTop='18px'` (app.js:818). */
const QUIET_MARGIN_TOP = 18;
/** The gap between club chips (`.pick` gap). */
const CHIP_GAP = 8;
/** Room under the chips inside the scroll view, and the space from them to the club's head. */
const CHIP_ROOM = 8;
const CHIPS_BELOW = 10;

export function ClubScreen() {
  const clubs = useMyClubs();
  // a new `club` param (from the inbox or a new club) starts the choice again
  const param = useLocalSearchParams<{ club?: string }>().club;
  return (
    <CreadScreen refreshable testID="screen-club" layout="tabs" spooky="club" guide="club" bar={<RouteTabBar current="club" />}>
      <QuerySection query={clubs} placeholderHeight={PLACEHOLDER_HEIGHT}>
        {(list) => (list.length === 0 ? <NoClub /> : <Clubs key={param ?? ''} clubs={list} param={param} />)}
      </QuerySection>
    </CreadScreen>
  );
}

function Clubs({ clubs, param }: { readonly clubs: readonly Club[]; readonly param: string | undefined }) {
  const [shown, setShown] = useState<ClubId>(param ?? clubs[0].id);
  const [sheet, setSheet] = useState(false);
  // a club the User has left (52.4) is no longer theirs: show their first club
  const id = clubs.some((c) => c.id === shown) ? shown : clubs[0].id;
  const detail = useClub(id);
  return (
    <>
      {/* two or more clubs: the clubs as chips over the shown one (UI review); the caret sheet stays */}
      {clubs.length > 1 ? <ClubChips clubs={clubs} shown={id} onPick={setShown} /> : null}
      <QuerySection query={detail} placeholderHeight={PLACEHOLDER_HEIGHT}>
        {(d) => <ShownClub detail={d} onPick={() => setSheet(true)} />}
      </QuerySection>
      <ClubSheet
        open={sheet}
        onClose={() => setSheet(false)}
        clubs={clubs}
        shown={id}
        onPick={(next) => {
          setShown(next);
          setSheet(false);
        }}
      />
    </>
  );
}

/**
 * The User's clubs as chips (UI review). The row runs to the screen's edges and scrolls sideways, and
 * keeps the shown club's chip in view (device check: the third chip was cut off at the gutter).
 */
function ClubChips({ clubs, shown, onPick }: { readonly clubs: readonly Club[]; readonly shown: ClubId; readonly onPick: (id: ClubId) => void }) {
  const gutter = useTokens().size.screenPaddingHorizontal;
  const scroll = useRef<ScrollViewInstance>(null);
  const xs = useRef(new Map<ClubId, number>());
  const [laidOut, setLaidOut] = useState(0);
  useEffect(() => {
    const x = xs.current.get(shown);
    if (x !== undefined) scroll.current?.scrollTo({ x: Math.max(0, x - gutter), animated: true });
  }, [shown, gutter, laidOut]);
  return (
    <ScrollView
      ref={scroll}
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -gutter, marginBottom: CHIPS_BELOW, flexGrow: 0 }}
      contentContainerStyle={[styles.chips, { gap: CHIP_GAP, paddingHorizontal: gutter }]}
      testID="club-chips"
    >
      {clubs.map((c) => (
        <View
          key={c.id}
          onLayout={(e) => {
            xs.current.set(c.id, e.nativeEvent.layout.x);
            if (c.id === shown) setLaidOut((n) => n + 1);
          }}
        >
          <PickChip label={c.name} selected={c.id === shown} onPress={() => onPick(c.id)} testID={`club-chip-${c.id}`} />
        </View>
      ))}
    </ScrollView>
  );
}

function ShownClub({ detail, onPick }: { readonly detail: ClubDetail; readonly onPick: () => void }) {
  const t = useCopy();
  const open = useOpen();
  const { club, members, notes } = detail;
  const book = useBook(club.bookId).data;
  const reading = useReadingState(club.bookId).data;
  const tracked = members.length > 0 || notes.shown.length > 0 || notes.waiting > 0;
  const line =
    club.tagline !== undefined
      ? t('club.subTagline', { n: club.memberCount, tagline: club.tagline })
      : t('club.sub', { n: club.memberCount, title: book?.title ?? '' });
  // where the User is in the club's book: their place on the Track, else their reading position
  const page = members.find((m) => m.reader.avatar.kind === 'self')?.page ?? reading?.furthestPage ?? 1;
  return (
    <View>
      <ClubHead
        name={club.name}
        line={line}
        memberCount={club.memberCount}
        members={tracked ? members : []}
        onPick={onPick}
        onMembers={() => open('members', { club: club.id })}
      />
      {/* a club that hosts a read-along keeps its schedule there; the week well would say it twice (device check) */}
      {club.readAlongId !== undefined ? (
        <ClubReadAlong id={club.readAlongId} />
      ) : (
        <ScheduleWell detail={tracked ? detail : { ...detail, members: [] }} book={book} />
      )}
      {tracked ? (
        <ClubNotes
          notes={notes}
          page={page}
          onLeaveNote={() => open('note', { book: club.bookId, page: String(page), club: club.id })}
        />
      ) : (
        <LockedPanel
          icon="note-pencil"
          title={t('club.noNotes')}
          line={t('club.noNotesLine')}
          style={{ marginTop: QUIET_MARGIN_TOP }}
          testID="club-quiet"
        />
      )}
    </View>
  );
}

/** The read-along the club hosts, as on Today (UI review). */
function ClubReadAlong({ id }: { readonly id: ReadAlongId }) {
  const readAlong = useReadAlong(id).data;
  return readAlong === undefined ? null : (
    <View testID="club-readalong">
      <ReadAlongEvent readAlong={readAlong} />
    </View>
  );
}

/** "You are not in a club yet" with "Find clubs to join" and "Start a club" (50.8). */
function NoClub() {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  return (
    <View testID="club-none">
      <ThemedText textStyle="title" accessibilityRole="header" style={{ marginTop: s.titleMarginTop, marginBottom: s.titleMarginBottom }}>
        {t('club.title')}
      </ThemedText>
      {/* the empty club in the slip every empty state shares, with both ways in (UI review) */}
      <EmptyNote icon="users-three" title={t('club.none')} text={t('club.noneLine')}>
        <Button variant="coal" icon="magnifying-glass" label={t('club.find')} onPress={() => open('find')} testID="club-none-find" />
        <Button variant="ghost" icon="plus" label={t('club.start')} onPress={() => open('newclub')} testID="club-none-start" />
      </EmptyNote>
    </View>
  );
}

const styles = StyleSheet.create({
  // the chips sit under the status bar, above the club's head, and scroll sideways when they overflow
  // a scroll view clips what overflows it: room above and below for the chip's 1 pt highlight and its
  // grow on press (device review, 30 Nov: the pills were cut at the bottom)
  chips: { flexDirection: 'row', paddingTop: 12, paddingBottom: CHIP_ROOM },
});
