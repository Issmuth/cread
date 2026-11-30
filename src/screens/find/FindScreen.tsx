/**
 * Find_Screen (36, `#find`, index.html:1090-1117, Requirement 53.1 to 53.3): the Friends icon button,
 * the reader search, "Readers you may know" with "Add friend", "Copy my invite link", "Clubs open to
 * join" with "Join", and "Start a club".
 *
 * Typing in the search lists the readers whose names contain the query, ignoring case, in place of
 * the suggestions (53.2). Joining a club adds it to the Club_Sheet (53.3).
 */
import { memo, useState } from 'react';
import { View } from 'react-native';

import { Avatar } from '@/components/cards';
import { BlockHead, Button, DoneButton, IconButton, ListRow, RowIcon, SearchField } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { EmptyNote } from '@/components/states';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { useCopy } from '@/copy';
import { copyToClipboard } from '@/device';
import type { Club, ReaderSuggestion, ReaderSummary } from '@/domain';
import { ordinal } from '@/engines/format';
import { useOpen } from '@/navigation';
import {
  useBooks,
  useCreateInviteLinkMutation,
  useJoinClubMutation,
  useOpenClubs,
  useReaderSearch,
  useReaderSuggestions,
  useSendFriendRequestMutation,
} from '@/query';
import { useTokens } from '@/theme/ThemeProvider';

import { Nav2 } from '../library/parts/Nav2';
import { useRacePicture } from '../race/parts/racePicture';
import { Press } from '../today/parts/Well';

/** About two rows. */
const ROWS_PLACEHOLDER = 120;
/** `style="margin-top:8px"` on "Copy my invite link" (index.html:1104). */
const LINK_MARGIN_TOP = 8;
/** `style="margin-top:18px"` on "Start a club" (index.html:1114). */
const START_MARGIN_TOP = 18;

export function FindScreen() {
  const t = useCopy();
  const open = useOpen();
  const [query, setQuery] = useState('');
  const q = query.trim();
  const invite = useCreateInviteLinkMutation();
  return (
    <CreadScreen refreshable testID="screen-find" layout="tabs" spooky="find" bar={<RouteTabBar current="club" />}>
      <Nav2
        screen="find"
        title={t('find.title')}
        trailing={
          <IconButton icon="users-three" variant="pb" accessibilityLabel={t('find.friends')} onPress={() => open('friends')} testID="find-friends" />
        }
      />
      <SearchField
        value={query}
        onChangeText={setQuery}
        placeholder={t('find.search')}
        accessibilityLabel={t('find.searchLabel')}
        testID="find-search"
      />
      {q === '' ? <Suggestions /> : <SearchResults query={q} />}
      <DoneButton
        variant="ghost"
        icon="link-simple"
        label={t('find.copyLink')}
        doneLabel={t('find.linkCopied')}
        run={async () => {
          const link = await invite.mutateAsync();
          const copied = await copyToClipboard(link);
          if (copied.kind !== 'ok') throw new Error('The invite link was not copied.');
        }}
        style={{ marginTop: LINK_MARGIN_TOP }}
        testID="find-copy-link"
      />
      <OpenClubs />
      <Button variant="coal" icon="plus" label={t('club.start')} onPress={() => open('newclub')} style={{ marginTop: START_MARGIN_TOP }} testID="find-start" />
    </CreadScreen>
  );
}

function Suggestions() {
  const t = useCopy();
  const suggestions = useReaderSuggestions();
  return (
    <View>
      <BlockHead title={t('find.know')} />
      <QuerySection query={suggestions} placeholderHeight={ROWS_PLACEHOLDER}>
        {(list) => (
          <View testID="find-suggestions">
            {list.map((sg, i) => (
              <SuggestionRow key={sg.reader.id} suggestion={sg} divider={i > 0} />
            ))}
          </View>
        )}
      </QuerySection>
    </View>
  );
}

const SuggestionRow = memo(function SuggestionRow({ suggestion, divider }: { readonly suggestion: ReaderSuggestion; readonly divider: boolean }) {
  const t = useCopy();
  const { reader, reason, xp } = suggestion;
  const detail =
    reason.kind === 'club'
      ? t('find.inClub', { club: reason.clubName, xp })
      : t('find.inLeague', { rank: ordinal(reason.rank), xp });
  return <ReaderRow reader={reader} detail={detail} requested={suggestion.requested} divider={divider} />;
});

function SearchResults({ query }: { readonly query: string }) {
  const t = useCopy();
  const found = useReaderSearch(query);
  return (
    <View>
      <BlockHead title={t('find.found', { q: query })} />
      <QuerySection query={found} placeholderHeight={ROWS_PLACEHOLDER}>
        {(list) =>
          list.length === 0 ? (
            <EmptyNote icon="users-three" text={t('find.noneFound')} testID="find-none" />
          ) : (
            <View testID="find-results">
              {list.map((r, i) => (
                <ReaderRow key={r.id} reader={r} divider={i > 0} />
              ))}
            </View>
          )
        }
      </QuerySection>
    </View>
  );
}

interface ReaderRowProps {
  readonly reader: ReaderSummary;
  readonly detail?: string;
  readonly requested?: boolean;
  readonly divider: boolean;
}

const ReaderRow = memo(function ReaderRow({ reader, detail, requested = false, divider }: ReaderRowProps) {
  const t = useCopy();
  const picture = useRacePicture();
  const add = useSendFriendRequestMutation();
  return (
    <ListRow
      leading={<Avatar picture={picture(reader.avatar)} />}
      title={reader.name}
      detail={detail}
      end={
        reader.avatar.kind === 'self' ? undefined : (
          <DoneButton
            key={String(requested)}
            size="small"
            variant="coal"
            label={requested ? t('members.requestSent') : t('members.addFriend')}
            doneLabel={t('members.requestSent')}
            unavailable={requested}
            run={() => add.mutateAsync(reader.id)}
            testID={`find-add-${reader.id}`}
          />
        )
      }
      divider={divider}
      testID={`find-reader-${reader.id}`}
    />
  );
});

function OpenClubs() {
  const t = useCopy();
  const s = useTokens().size;
  const clubs = useOpenClubs();
  return (
    <View style={{ marginTop: s.blockMarginTop }}>
      <BlockHead title={t('find.clubs')} />
      <QuerySection query={clubs} placeholderHeight={ROWS_PLACEHOLDER}>
        {(list) => (
          <Press rows testID="find-clubs">
            {list.map((club, i) => (
              <ClubRow key={club.id} club={club} divider={i > 0} />
            ))}
          </Press>
        )}
      </QuerySection>
    </View>
  );
}

const ClubRow = memo(function ClubRow({ club, divider }: { readonly club: Club; readonly divider: boolean }) {
  const t = useCopy();
  const join = useJoinClubMutation();
  const open = useOpen();
  const book = useBooks([club.bookId]).data?.[0];
  // the club's own line: its tagline, or the first part of its due line ("10 pages a day"), or its book
  const line =
    club.tagline ?? (club.due.kind === 'note' ? club.due.text.split(' · ')[0] : t('club.reading', { title: book?.title ?? '' }));
  return (
    <ListRow
      leading={<RowIcon icon="users-three" />}
      title={club.name}
      detail={t('find.clubRow', { n: club.memberCount, line })}
      end={
        <DoneButton
          size="small"
          variant="coal"
          label={t('find.join')}
          doneLabel={t('find.joined')}
          // joining shows the club (device check): the row leaves the open list as soon as it is joined
          run={() => join.mutateAsync(club.id).then(() => open('club', { club: club.id }))}
          testID={`find-join-${club.id}`}
        />
      }
      divider={divider}
      testID={`find-club-${club.id}`}
    />
  );
});
