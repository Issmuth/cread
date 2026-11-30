/**
 * Friend_Screen (39, `#friend`, index.html:1174-1210, `showFriend()` in app.js:741-758, Requirement 55):
 * the friend who was pressed (the `who` param): their reader Library_Card with its Stamps, "Start a
 * race" and "Send a nudge", the stats, "Reading now", the "Paper shelf" row and their Wax_Seals; the
 * more button opens the Friend_Sheet.
 *
 * A "Reading now" row opens the Races_Screen for a race book and the Club_Screen for a club book
 * (55.2). The paper row opens their shelf, or the offer when they have asked the User for a book (55.3).
 * "Start a race" opens the New_Race_Screen with this friend chosen (48.6).
 */
import { useLocalSearchParams } from 'expo-router';
import { memo, useState } from 'react';
import { Image, StyleSheet, View } from 'react-native';

import { Avatar, CardText, LibraryCard, Stamp } from '@/components/cards';
import { BlockHead, Button, DoneButton, IconButton, ListRow, RowIcon, Stats } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { ordinal } from '@/engines/format';
import { useCopy } from '@/copy';
import type { FriendProfile, ReaderStamp, ReadingNowItem } from '@/domain';
import { monthYear, readerNumber } from '@/engines/onboardingSetup';
import { useOpen } from '@/navigation';
import { useBooks, useFriendProfile, useMyPaperShelf, useNudgeMutation } from '@/query';
import { useTokens } from '@/theme/ThemeProvider';

import { coverSource } from '../library/parts/covers';
import { Nav2 } from '../library/parts/Nav2';
import { newRaceParams } from '../newrace/newRaceParams';
import { useRacePicture } from '../race/parts/racePicture';
import { SealGrid } from '../shared/SealGrid';
import { Press } from '../today/parts/Well';
import { FriendSheet } from './FriendSheet';
import { NotFound } from '@/screens/notfound/NotFound';

/** About the card and the buttons. */
const PLACEHOLDER_HEIGHT = 300;
/** `<img class="cover" width="36" height="54">` in a "Reading now" row (index.html:1192). */
const ROW_COVER = { width: 36, height: 54 } as const;
/** `style="margin-top:12px"` on the paper row's list (index.html:1195). */
const PAPER_MARGIN_TOP = 12;
/** `style="margin-top:16px"` on the buttons (index.html:1187). */
const BUTTONS_MARGIN_TOP = 16;

export function FriendScreen() {
  const who = useLocalSearchParams<{ who?: string }>().who ?? '';
  const profile = useFriendProfile(who, { enabled: who !== '' });
  return (
    <CreadScreen testID="screen-friend" layout="tabs" spooky="friend" bar={<RouteTabBar current="club" />}>
      {who === '' ? (
        <NotFound />
      ) : (
        <QuerySection query={profile} placeholderHeight={PLACEHOLDER_HEIGHT}>
          {(p) => <Friend profile={p} />}
        </QuerySection>
      )}
    </CreadScreen>
  );
}

function Friend({ profile }: { readonly profile: FriendProfile }) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const picture = useRacePicture();
  const nudge = useNudgeMutation();
  const [sheet, setSheet] = useState(false);
  const { reader } = profile;
  const stampText = (stamp: ReaderStamp) =>
    stamp.kind === 'league'
      ? t('friend.stampLeague', { rank: ordinal(stamp.rank) })
      : stamp.kind === 'streak'
        ? t('friend.stampStreak', { d: stamp.days })
        : t('friend.stampWithYou', { d: stamp.days });

  return (
    <>
      <Nav2
        screen="friend"
        title={t('friend.title')}
        trailing={
          <IconButton
            icon="dots-three-vertical"
            variant="pb"
            accessibilityLabel={t('friend.more', { name: reader.name })}
            onPress={() => setSheet(true)}
            testID="friend-more"
          />
        }
      />
      <LibraryCard head={t('friend.head')} style={{ paddingBottom: s.meCardPaddingBottom }} testID="friend-card">
        <View style={[styles.row, { gap: s.lcRowGap }]}>
          <Avatar picture={picture(reader.avatar)} big />
          <View style={styles.text}>
            <CardText textStyle="lcRowB" testID="friend-name">
              {reader.name}
            </CardText>
            <CardText textStyle="lcRowDivSpan">{t('friend.readerNo', { no: readerNumber(profile.readerNo) })}</CardText>
            <CardText textStyle="lcRowDivSpan">{t('friend.since', { date: monthYear(profile.memberSince) })}</CardText>
          </View>
        </View>
        <View style={[styles.stamps, { right: s.meCardStampsRight, bottom: s.meCardStampsBottom, gap: s.meCardStampsGap }]}>
          {profile.stamps.map((stamp, i) => (
            <Stamp key={i} text={stampText(stamp)} ink={stamp.kind === 'league' ? 'blue' : 'red'} inRow />
          ))}
        </View>
      </LibraryCard>
      <View style={[styles.twin, { gap: s.twin2Gap, marginTop: BUTTONS_MARGIN_TOP }]}>
        <Button
          variant="coal"
          icon="sword"
          twin
          label={t('friend.race')}
          onPress={() => open('newrace', newRaceParams({ readers: [reader.id] }))}
          style={styles.half}
          testID="friend-race"
        />
        <DoneButton
          variant="ghost"
          twin
          label={t('friend.nudge')}
          doneLabel={t('friend.nudgeSent')}
          run={() => nudge.mutateAsync({ to: reader.id })}
          style={styles.half}
          testID="friend-nudge"
        />
      </View>
      <Stats
        items={[
          { value: t('friend.racesScore', { you: profile.racesWon.you, them: profile.racesWon.them }), label: t('friend.racesLabel', { name: reader.name }) },
          { value: String(profile.booksInCommon), label: t('friend.inCommon') },
        ]}
        testID="friend-stats"
      />
      <View style={{ marginTop: s.blockMarginTop }}>
        <BlockHead title={t('friend.now')} />
        {profile.readingNow.length > 0 ? <ReadingNow items={profile.readingNow} /> : null}
        <Press rows style={{ marginTop: PAPER_MARGIN_TOP }}>
          <PaperRow profile={profile} />
        </Press>
      </View>
      <View style={{ marginTop: s.blockMarginTop }}>
        <BlockHead title={t('friend.seals')} note={t('friend.sealCount', { n: profile.sealsPressed })} />
        <SealGrid seals={profile.seals} testID="friend-seals" />
      </View>
      <FriendSheet open={sheet} onClose={() => setSheet(false)} reader={reader} />
    </>
  );
}

const ReadingNow = memo(function ReadingNow({ items }: { readonly items: readonly ReadingNowItem[] }) {
  const t = useCopy();
  const tokens = useTokens();
  const open = useOpen();
  const books = useBooks(items.map((i) => i.bookId)).data ?? [];
  const detail = ({ via, note }: ReadingNowItem): string => {
    if (via.kind === 'race') {
      const p = via.page;
      if (note.kind === 'ahead') return t('friend.ahead', { p, n: note.pages });
      if (note.kind === 'behind') return t('friend.behind', { p, n: note.pages });
      return t('friend.rereading', { p });
    }
    const c = via.chapter;
    if (note.kind === 'quiet') return t('friend.quiet', { c, d: note.days });
    return t('friend.inClub', { c, club: note.kind === 'club' ? note.clubName : '' });
  };
  return (
    <Press rows testID="friend-now">
      {items.map((item, i) => {
        const book = books.find((b) => b.id === item.bookId);
        const source = coverSource(book?.cover);
        return (
          <ListRow
            key={`${item.bookId}-${item.via.kind}`}
            leading={
              source !== undefined ? (
                <Image
                  accessible={false}
                  source={source}
                  resizeMode="cover"
                  style={[ROW_COVER, { borderRadius: tokens.size.coverBorderRadius, boxShadow: [...tokens.shadow.cover] }]}
                />
              ) : (
                <View style={ROW_COVER} />
              )
            }
            title={book?.title ?? ''}
            detail={detail(item)}
            endIcon="caret-right"
            onPress={() => (item.via.kind === 'race' ? open('race') : open('club', { club: item.via.clubId }))}
            divider={i > 0}
            testID={`friend-now-${item.bookId}`}
          />
        );
      })}
    </Press>
  );
});

const PaperRow = memo(function PaperRow({ profile }: { readonly profile: FriendProfile }) {
  const t = useCopy();
  const open = useOpen();
  const mine = useMyPaperShelf().data ?? [];
  const n = profile.paper.openToSwap;
  const tag = profile.paper.tag;
  const detail =
    tag === undefined
      ? t('friend.openToSwap', { n })
      : tag.kind === 'onYourUpNext'
        ? t('friend.onUpNext', { n, k: tag.count })
        : tag.kind === 'asksForYours'
          ? t('friend.asksForYours', { n, title: mine.find((b) => b.id === tag.bookId)?.title ?? '' })
          : t('friend.youAsked', { n });
  const who = profile.reader.id;
  return (
    <ListRow
      leading={<RowIcon icon="arrows-down-up" />}
      title={t('friend.paper')}
      detail={detail}
      endIcon="caret-right"
      onPress={() => (profile.requestToYou ? open('swapoffer', { who }) : open('theirshelf', { who }))}
      testID="friend-paper"
    />
  );
});

const styles = StyleSheet.create({
  // .lc-row { display: flex; align-items: center }
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
  // .me-card .stamps { position: absolute; display: flex }
  stamps: { position: 'absolute', flexDirection: 'row' },
  // .twin2 { display: grid; grid-template-columns: 1fr 1fr }
  twin: { flexDirection: 'row' },
  half: { flex: 1 },
});
