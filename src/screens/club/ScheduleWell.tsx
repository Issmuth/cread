/**
 * The Club_Screen's schedule well (`.well.sched`, index.html:1005-1019, app.css:285-290, Requirement
 * 50.2, 50.3, 50.7): the cover, "This week", the week's target and the due line; then, for a club
 * with Track data, a Track with a pin per member, the chapter ticks under it and a nudge row for each
 * member quiet for 3 or more days, whose "Send a nudge" becomes "Nudge sent".
 *
 *   .ticks{display:flex;justify-content:space-between;margin-top:6px}
 *   .nudge{display:grid;grid-template-columns:32px 1fr auto;gap:10px;align-items:center;margin-top:12px;
 *          padding-top:12px;border-top:1px solid rgba(var(--hi-rgb),.07)}
 */
import { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar, Track, type TrackPinSpec } from '@/components/cards';
import { DoneButton } from '@/components/controls';
import { HIDDEN_FROM_SCREEN_READERS } from '@/components/vector/hidden';
import { useCopy } from '@/copy';
import type { CatalogueBook, ClubDetail, ClubMember } from '@/domain';
import { clubTrack, tickChapters } from '@/engines/clubViews';
import { weekdayName } from '@/engines/raceViews';
import { useNudgeMutation } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { BoldText } from '../shared/BoldText';
import { useRacePicture } from '../race/parts/racePicture';
import { Well } from '../today/parts/Well';
import { EventTop } from './EventTop';

/** A member quiet for this many days or more gets a nudge row (50.2). */
export const NUDGE_AFTER_DAYS = 3;

const isYou = (m: ClubMember) => m.reader.avatar.kind === 'self';

export interface ScheduleWellProps {
  readonly detail: ClubDetail;
  readonly book: CatalogueBook | undefined;
}

export const ScheduleWell = memo(function ScheduleWell({ detail, book }: ScheduleWellProps) {
  const t = useCopy();
  const s = useTokens().size;
  const picture = useRacePicture();
  const { club, members } = detail;
  const track = useMemo(
    () => clubTrack(members.map((m) => m.chapter), detail.chapterPages, book?.pages ?? 0),
    [members, detail.chapterPages, book?.pages],
  );
  const due =
    club.due.kind === 'onPace'
      ? t('club.dueOnPace', { day: weekdayName(club.due.day), k: club.due.onPace, n: club.memberCount })
      : club.due.text;
  const you = members.find(isYou);
  const quiet = members.filter((m) => m.status.kind === 'quiet' && m.status.days >= NUDGE_AFTER_DAYS);

  const pins: TrackPinSpec[] =
    track === null
      ? []
      : // the User's pin last, so it draws over the others
        [...members.filter((m) => !isYou(m)), ...members.filter(isYou)].map((m) => ({
          key: m.reader.id,
          at: track.share(m.page),
          me: isYou(m),
          picture: picture(m.reader.avatar),
        }));
  const where = members.map((m) =>
    isYou(m) ? t('club.trackYou', { c: m.chapter }) : t('club.trackAt', { name: m.reader.name, c: m.chapter }),
  );

  return (
    <Well testID="club-schedule">
      <EventTop cover={book?.cover} eyebrow={t('club.thisWeek')} title={club.week} line={due} look="sched" />
      {track !== null ? (
        <>
          <Track
            setting="well"
            fillPct={you === undefined ? 0 : track.share(you.page)}
            pins={pins}
            accessibilityLabel={t('club.trackLabel', { list: where.join(', ') })}
            style={{ marginTop: s.raceCardTrackMarginTop }}
            testID="club-track"
          />
          <View {...HIDDEN_FROM_SCREEN_READERS} style={[styles.ticks, { marginTop: s.ticksMarginTop }]} testID="club-ticks">
            {tickChapters(track).map((c) => (
              <ThemedText key={c} textStyle="ticks" colour="ticksColor">
                {t('club.tick', { c })}
              </ThemedText>
            ))}
          </View>
          {quiet.map((m) => (
            <NudgeRow key={m.reader.id} member={m} bookId={club.bookId} />
          ))}
        </>
      ) : null}
    </Well>
  );
});

const NudgeRow = memo(function NudgeRow({ member, bookId }: { readonly member: ClubMember; readonly bookId: string }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const picture = useRacePicture();
  const nudge = useNudgeMutation();
  const days = member.status.kind === 'quiet' ? member.status.days : 0;
  return (
    <View
      style={[
        styles.nudge,
        {
          gap: s.nudgeGap,
          marginTop: s.nudgeMarginTop,
          paddingTop: s.nudgePaddingTop,
          borderTopWidth: s.nudgeBorderTopWidth,
          borderTopColor: tokens.colour.nudgeBorderTopColor,
        },
      ]}
      testID={`club-nudge-${member.reader.id}`}
    >
      <Avatar picture={picture(member.reader.avatar)} size={s.nudgeAvWidth} textStyle="nudgeAv" />
      <BoldText
        text={t('club.nudgeLine', { name: member.reader.name, d: days })}
        textStyle="nudge"
        colour="nudgeColor"
        boldColour="nudgeBColor"
        style={styles.text}
      />
      <DoneButton
        size="small"
        variant="cream"
        label={t('club.sendNudge')}
        doneLabel={t('club.nudgeSent')}
        run={() => nudge.mutateAsync({ to: member.reader.id, bookId })}
        testID={`club-nudge-send-${member.reader.id}`}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  ticks: { flexDirection: 'row', justifyContent: 'space-between' },
  nudge: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
});
