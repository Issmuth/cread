/**
 * Members_Screen (35, `#members`, index.html:1058-1088, Requirement 52): the club's name, the lead,
 * the "Members" rows and "The club" block with the meeting, the notes toggle, the invite, "Find
 * other clubs", "Leave the club" and the footnote on the meeting place.
 *
 * A member's row (52.2): the User's opens the Profile_Screen; a quiet or behind member gets "Nudge"
 * (their avatar still opening a friend's card); otherwise a friend's row opens the Friend_Screen and a
 * stranger's offers "Add friend".
 */
import { useLocalSearchParams } from 'expo-router';
import { memo } from 'react';
import { Pressable, View } from 'react-native';

import { Avatar } from '@/components/cards';
import { BlockHead, DoneButton, ListRow, SettingDoneRow, SettingRow, ToggleRow } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { useCopy } from '@/copy';
import type { ClubDetail, ClubMember } from '@/domain';
import { numberWord } from '@/engines/progressViews';
import { weekdayName } from '@/engines/raceViews';
import { useOpen } from '@/navigation';
import {
  useBook,
  useClub,
  useCreateInviteLinkMutation,
  useLeaveClubMutation,
  useMyClubs,
  useNudgeMutation,
  useSendFriendRequestMutation,
  useSetClubNotifyMutation,
} from '@/query';
import { copyToClipboard } from '@/device';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { Nav2 } from '../library/parts/Nav2';
import { useRacePicture } from '../race/parts/racePicture';
import { XRule } from '../shared/XRule';
import { Press } from '../today/parts/Well';

/** About the lead and the member rows. */
const PLACEHOLDER_HEIGHT = 420;

const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);
const isYou = (m: ClubMember) => m.reader.avatar.kind === 'self';

export function MembersScreen() {
  const param = useLocalSearchParams<{ club?: string }>().club;
  const mine = useMyClubs().data;
  const id = param ?? mine?.[0]?.id ?? '';
  const detail = useClub(id, { enabled: id !== '' });
  return (
    <CreadScreen testID="screen-members" layout="tabs" spooky="members" bar={<RouteTabBar current="club" />}>
      <QuerySection query={detail} placeholderHeight={PLACEHOLDER_HEIGHT}>
        {(d) => <Members detail={d} />}
      </QuerySection>
    </CreadScreen>
  );
}

function Members({ detail }: { readonly detail: ClubDetail }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const open = useOpen();
  const book = useBook(detail.club.bookId).data;
  const notify = useSetClubNotifyMutation();
  const invite = useCreateInviteLinkMutation();
  const leave = useLeaveClubMutation();
  const { club, members } = detail;
  const title = book?.title ?? '';
  const n = capital(numberWord(club.memberCount));
  const meeting = club.meeting;
  const lead =
    meeting === undefined
      ? t('members.leadNoPlace', { n, title })
      : meeting.day === undefined
        ? t('members.leadPlace', { n, title, place: meeting.place.name })
        : t('members.lead', { n, title, day: weekdayName(meeting.day), place: meeting.place.name });
  const onPace = members.filter((m) => m.status.kind === 'founder' || m.status.kind === 'onPace').length;
  const founder = members.find((m) => m.status.kind === 'founder')?.reader.name;

  return (
    <>
      <Nav2 screen="members" title={club.name} />
      <ThemedText textStyle="lead2" colour="lead2Color" style={{ marginBottom: s.lead2MarginBottom }} testID="members-lead">
        {lead}
      </ThemedText>
      {members.length > 0 ? (
        <View>
          <BlockHead title={t('members.block')} note={t('members.onPace', { k: onPace, n: club.memberCount })} />
          <Press rows testID="members-rows">
            {members.map((m, i) => (
              <MemberRow key={m.reader.id} member={m} bookId={club.bookId} divider={i > 0} />
            ))}
          </Press>
        </View>
      ) : null}
      <View style={{ marginTop: s.blockMarginTop }}>
        <BlockHead title={t('members.club')} />
        <Press testID="members-club">
          {meeting !== undefined ? (
            <SettingRow
              label={t('members.meetsAt')}
              value={
                meeting.day !== undefined && meeting.time !== undefined
                  ? t('members.meeting', { place: meeting.place.name, day: weekdayName(meeting.day), time: meeting.time })
                  : meeting.place.name
              }
            />
          ) : null}
          <ToggleRow
            label={t('members.notify')}
            value={detail.notifyNewNotes}
            onChange={(on) => notify.mutate({ id: club.id, on })}
            divider={meeting !== undefined}
            testID="members-notify"
          />
          <SettingDoneRow
            label={t('members.invite')}
            doneLabel={t('members.inviteDone')}
            icon="link-simple"
            divider
            run={async () => {
              const link = await invite.mutateAsync();
              const copied = await copyToClipboard(link);
              if (copied.kind !== 'ok') throw new Error('The invite link was not copied.');
            }}
            testID="members-invite"
          />
          <SettingRow
            label={t('members.findOther')}
            icon="caret-right"
            divider
            accessibilityRole="link"
            onPress={() => open('find')}
            testID="members-find"
          />
          <SettingDoneRow
            confirm
            label={t('members.leave')}
            confirmLabel={t('members.leaveConfirm', { club: club.name })}
            doneLabel={t('members.leaveDone', { club: club.name })}
            tone="bad"
            divider
            run={() => leave.mutateAsync(club.id)}
            testID="members-leave"
          />
        </Press>
        {meeting !== undefined && founder !== undefined ? (
          <XRule icon="map-pin" text={t('members.placeNote', { founder })} testID="members-place-note" />
        ) : null}
      </View>
    </>
  );
}

const MemberRow = memo(function MemberRow({ member, bookId, divider }: { readonly member: ClubMember; readonly bookId: string; readonly divider: boolean }) {
  const t = useCopy();
  const open = useOpen();
  const picture = useRacePicture();
  const nudge = useNudgeMutation();
  const add = useSendFriendRequestMutation();
  const { reader, chapter: c, status, friend } = member;
  const you = isYou(member);
  const detail =
    status.kind === 'founder'
      ? t('members.founder', { c })
      : status.kind === 'quiet'
        ? t('members.quiet', { c, d: status.days })
        : status.kind === 'behind'
          ? status.chapters === 1
            ? t('members.behindOne', { c })
            : t('members.behind', { c, n: numberWord(status.chapters) })
          : t('members.statusOnPace', { c });
  const lagging = !you && (status.kind === 'quiet' || status.kind === 'behind');
  const toFriend = () => open('friend', { who: reader.id });
  const avatar = <Avatar picture={picture(reader.avatar)} />;
  const testID = `members-row-${reader.id}`;

  if (you) {
    return (
      <ListRow leading={avatar} title={t('club.you')} detail={detail} endIcon="caret-right" onPress={() => open('profile')} divider={divider} testID={testID} />
    );
  }
  if (lagging) {
    return (
      <ListRow
        leading={
          friend ? (
            <Pressable accessibilityRole="link" accessibilityLabel={reader.name} onPress={toFriend}>
              {avatar}
            </Pressable>
          ) : (
            avatar
          )
        }
        title={reader.name}
        detail={detail}
        end={
          <DoneButton
            size="small"
            variant="cream"
            label={t('members.nudge')}
            doneLabel={t('members.nudgeSent')}
            run={() => nudge.mutateAsync({ to: reader.id, bookId })}
            testID={`members-nudge-${reader.id}`}
          />
        }
        divider={divider}
        testID={testID}
      />
    );
  }
  if (friend) {
    return <ListRow leading={avatar} title={reader.name} detail={detail} endIcon="caret-right" onPress={toFriend} divider={divider} testID={testID} />;
  }
  return (
    <ListRow
      leading={avatar}
      title={reader.name}
      detail={detail}
      end={
        <DoneButton
          size="small"
          variant="cream"
          label={t('members.addFriend')}
          doneLabel={t('members.requestSent')}
          run={() => add.mutateAsync(reader.id)}
          testID={`members-add-${reader.id}`}
        />
      }
      divider={divider}
      testID={testID}
    />
  );
});

