/**
 * Friends_Screen (48, `#friends`, index.html:1500-1522, Requirement 61.4 to 61.6): Back, "Friends" and
 * the plus button to the Find_Screen; "Requests" with their count, each row with "Decline" and
 * "Accept" as Done_Controls; "Friends" with their count, each row "{status} · reading {title}" opening
 * the Friend_Screen; and "Find readers and clubs".
 *
 * An answered request keeps its row, with the other button unavailable, until the screen is left;
 * accepting adds the friend to the list below at once (61.5).
 */
import { memo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/cards';
import { BlockHead, Button, DoneButton, IconButton, ListRow } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { QuerySection } from '@/components/QuerySection';
import { EmptyNote } from '@/components/states';
import { useCopy } from '@/copy';
import type { FriendListItem, FriendRequest, FriendStatus } from '@/domain';
import { useOpen } from '@/navigation';
import { useAnswerFriendRequestMutation, useBooks, useFriendRequests, useFriends } from '@/query';
import { useTokens } from '@/theme/ThemeProvider';

import { Nav2 } from '../library/parts/Nav2';
import { useRacePicture } from '../race/parts/racePicture';
import { Press } from '../today/parts/Well';

/** About the two lists. */
const PLACEHOLDER_HEIGHT = 260;
/** `style="margin-top:18px"` on "Find readers and clubs" (index.html:1518). */
const FIND_MARGIN_TOP = 18;

export function FriendsScreen() {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  return (
    <CreadScreen refreshable testID="screen-friends" spooky="friends">
      <Nav2
        screen="friends"
        title={t('friends.title')}
        trailing={<IconButton icon="plus" variant="pb" accessibilityLabel={t('friends.find')} onPress={() => open('find')} testID="friends-find" />}
      />
      <Requests />
      <View style={{ marginTop: s.blockMarginTop }}>
        <Friends />
      </View>
      <Button variant="ghost" icon="users-three" label={t('friends.findAll')} onPress={() => open('find')} style={{ marginTop: FIND_MARGIN_TOP }} testID="friends-findall" />
    </CreadScreen>
  );
}

function Requests() {
  const t = useCopy();
  const requests = useFriendRequests();
  // the requests answered on this visit keep their rows (61.4)
  const answered = useRef(new Set<string>());
  return (
    <QuerySection query={requests} placeholderHeight={PLACEHOLDER_HEIGHT / 2}>
      {(list) => {
        const shown = list.filter((r) => r.answer === undefined || answered.current.has(r.id));
        const open = list.filter((r) => r.answer === undefined).length;
        if (shown.length === 0) return null;
        return (
          <View testID="friends-requests">
            <BlockHead title={t('friends.requests')} note={String(open)} />
            <Press rows>
              {shown.map((r, i) => (
                <RequestRow key={r.id} request={r} divider={i > 0} onAnswered={() => answered.current.add(r.id)} />
              ))}
            </Press>
          </View>
        );
      }}
    </QuerySection>
  );
}

const RequestRow = memo(function RequestRow({
  request,
  divider,
  onAnswered,
}: {
  readonly request: FriendRequest;
  readonly divider: boolean;
  readonly onAnswered: () => void;
}) {
  const t = useCopy();
  const s = useTokens().size;
  const picture = useRacePicture();
  const answer = useAnswerFriendRequestMutation();
  const { from, friendOf, xp } = request;
  const run = (accept: boolean) => async () => {
    onAnswered();
    await answer.mutateAsync({ id: request.id, accept });
  };
  const done = request.answer !== undefined;
  return (
    <ListRow
      leading={<Avatar picture={picture(from.avatar)} />}
      title={from.name}
      detail={friendOf !== undefined ? t('friends.friendOf', { name: friendOf.name, xp }) : t('friends.xp', { xp })}
      end={
        <View style={[styles.duo, { gap: s.duoGap }]}>
          <DoneButton
            size="small"
            variant="cream"
            label={t('friends.decline')}
            doneLabel={t('friends.declined')}
            unavailable={done && request.answer !== 'declined'}
            run={run(false)}
            testID={`friends-decline-${request.id}`}
          />
          <DoneButton
            size="small"
            variant="coal"
            label={t('friends.accept')}
            doneLabel={t('friends.accepted')}
            unavailable={done && request.answer !== 'accepted'}
            run={run(true)}
            testID={`friends-accept-${request.id}`}
          />
        </View>
      }
      divider={divider}
      testID={`friends-request-${request.id}`}
    />
  );
});

/** "30-day streak", "9 days running with you" or "Quiet for 3 days" (index.html:1513-1515). */
export function friendStatusText(status: FriendStatus, t: ReturnType<typeof useCopy>): string {
  switch (status.kind) {
    case 'streak':
      return t('friends.streak', { d: status.days });
    case 'friendStreak':
      return t('friends.withYou', { d: status.days });
    case 'quiet':
      return t('friends.quiet', { d: status.days });
  }
}

function Friends() {
  const friends = useFriends();
  return (
    <QuerySection query={friends} placeholderHeight={PLACEHOLDER_HEIGHT}>
      {(list) => <FriendList friends={list} />}
    </QuerySection>
  );
}

function FriendList({ friends }: { readonly friends: readonly FriendListItem[] }) {
  const t = useCopy();
  const open = useOpen();
  const picture = useRacePicture();
  const ids = friends.flatMap((f) => (f.readingBookId !== undefined ? [f.readingBookId] : []));
  const books = useBooks(ids).data ?? [];
  const titleOf = (id: string | undefined) => books.find((b) => b.id === id)?.title;
  return (
    <View testID="friends-list">
      <BlockHead title={t('friends.list')} note={String(friends.length)} />
      {friends.length > 0 ? (
        <Press rows>
          {friends.map((f, i) => {
            const status = friendStatusText(f.status, t);
            const title = titleOf(f.readingBookId);
            return (
              <ListRow
                key={f.reader.id}
                leading={<Avatar picture={picture(f.reader.avatar)} />}
                title={f.reader.name}
                detail={
                  title === undefined
                    ? status
                    : (f.otherBooks ?? 0) > 0
                      ? t('friends.readingMore', { status, title, n: f.otherBooks ?? 0 })
                      : t('friends.reading', { status, title })
                }
                endIcon="caret-right"
                onPress={() => open('friend', { who: f.reader.id })}
                divider={i > 0}
                testID={`friends-friend-${f.reader.id}`}
              />
            );
          })}
        </Press>
      ) : (
        // the screen's Find readers button is the way in, so the note only says what will be here
        <EmptyNote icon="users-three" title={t('empty.friendsTitle')} text={t('empty.friends')} testID="friends-empty" />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  // .duo { display: flex }
  duo: { flexDirection: 'row' },
});
