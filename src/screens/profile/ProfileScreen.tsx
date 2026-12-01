/**
 * Profile_Screen (47, `#profile`, index.html:1463-1499, Requirement 61.1 to 61.3): "Your card" with
 * Back and Settings, the User's reader Library_Card (the face with "Change your photo", the name, the
 * reader number, member since, and the league and streak Stamps), the stats, eight Wax_Seals (the
 * pressed first) with "See all 24", the Finished Niche with its plate and "See the whole shelf", and
 * the "Words to review" and "Find readers" rows.
 *
 * "Change your photo" picks and crops a photo as the Card_Screen does (22.7) and saves it on the card,
 * which every picture of the User reads (61.2).
 */
import { memo, useMemo, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Avatar, CardText, LibraryCard, Stamp } from '@/components/cards';
import { BlockHead, FieldHint, IconButton, ListRow, RowIcon, Stats, ToggleRow } from '@/components/controls';
import { CreadScreen } from '@/components/frame';
import { RouteTabBar } from '@/components/navigation';
import { QuerySection } from '@/components/QuerySection';
import { BrassPlate, Ledge, Niche, Spine } from '@/components/shelf';
import { Icon } from '@/components/vector';
import { ordinal } from '@/engines/format';
import { useCopy } from '@/copy';
import { cropToSquare192, pickPhoto, saveKeptPhoto } from '@/device';
import type { CatalogueBook, Library, MyProfile, Seal } from '@/domain';
import { monthYear, readerNumber } from '@/engines/onboardingSetup';
import { useOpen } from '@/navigation';
import { useBooks, useLibrary, useMyProfile, useSaveCardMutation, useSeals } from '@/query';
import { useOnboardingStore } from '@/state/onboarding';
import { useUiStore } from '@/state/ui';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { useContentVariant } from '../library/parts/covers';
import { SealGrid } from '../shared/SealGrid';
import { Press } from '../today/parts/Well';

/** Eight seals show on the card (index.html:1481-1482). */
const SEALS_SHOWN = 8;
/** About the card and the stats. */
const PLACEHOLDER_HEIGHT = 360;
/** `style="margin-top:22px"` on the rows (index.html:1492). */
const ROWS_MARGIN_TOP = 22;

/** The pressed seals first, each group in the order of the 24 (61.3). */
export function profileSeals(seals: readonly Seal[]): Seal[] {
  return [...seals.filter((s) => s.pressed), ...seals.filter((s) => !s.pressed)].slice(0, SEALS_SHOWN);
}

export function ProfileScreen() {
  const profile = useMyProfile();
  return (
    // the reader's own tab (UI review, 30 Nov): over the Tab_Bar, reachable from every tab screen
    <CreadScreen refreshable testID="screen-profile" layout="tabs" spooky="profile" bar={<RouteTabBar current="reader" />}>
      <QuerySection query={profile} placeholderHeight={PLACEHOLDER_HEIGHT}>
        {(p) => <Profile profile={p} />}
      </QuerySection>
    </CreadScreen>
  );
}

function Profile({ profile }: { readonly profile: MyProfile }) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const seals = useSeals();
  const n = profile.suggestions;
  return (
    <>
      {/* a tab root: the title and Settings, no way back (as Races and Club) */}
      <View style={[styles.head, { marginTop: s.clubHeadMarginTop, marginBottom: s.clubHeadMarginBottom }]}>
        <ThemedText textStyle="title" accessibilityRole="header" style={{ margin: s.clubHeadTitleMargin }}>
          {t('profile.title')}
        </ThemedText>
        <IconButton icon="gear-six" variant="pb" accessibilityLabel={t('profile.settings')} onPress={() => open('settings')} testID="profile-settings" />
      </View>
      <MeCard profile={profile} />
      <PhotoTone face={profile.card.face} />
      <Stats
        items={[
          { value: String(profile.booksFinished), label: t('profile.booksFinished') },
          { value: String(profile.pagesRead), label: t('profile.pagesRead') },
          { value: t('profile.pct', { n: profile.checkpointsPassedPct }), label: t('profile.checkpointsPassed') },
          { value: String(profile.friends), label: t('profile.friends'), onPress: () => open('friends'), testID: 'profile-friends' },
        ]}
        testID="profile-stats"
      />
      <View style={{ marginTop: s.blockMarginTop }}>
        <BlockHead title={t('profile.seals')} action={{ label: t('profile.allSeals'), onPress: () => open('seals') }} />
        {seals.data !== undefined ? <SealGrid seals={profileSeals(seals.data)} testID="profile-seals" /> : null}
      </View>
      <Finished />
      <Press rows style={{ marginTop: ROWS_MARGIN_TOP }}>
        <ListRow
          leading={<RowIcon icon="bookmark-simple" />}
          title={t('profile.words')}
          detail={t('words.dueToday', { n: profile.wordsDueToday })}
          onPress={() => open('words')}
          testID="profile-words"
        />
        <ListRow
          divider
          leading={<RowIcon icon="users-three" />}
          title={t('profile.yourFriends')}
          detail={profile.friends === 1 ? t('profile.friendsOne') : t('profile.friendsMany', { n: profile.friends })}
          onPress={() => open('friends')}
          testID="profile-friends-row"
        />
        <ListRow
          divider
          leading={<RowIcon icon="magnifying-glass" />}
          title={t('profile.find')}
          detail={n === 1 ? t('profile.suggestionsOne') : t('profile.suggestions', { n })}
          onPress={() => open('find')}
          testID="profile-find"
        />
      </Press>
    </>
  );
}

/** `.libcard.me-card` (index.html:1469-1473): the card with the photo button and the Stamps. */
const MeCard = memo(function MeCard({ profile }: { readonly profile: MyProfile }) {
  const t = useCopy();
  const { card } = profile;
  const s = useTokens().size;
  return (
    <LibraryCard head={t('profile.head')} style={{ paddingBottom: s.meCardPaddingBottom }} testID="profile-card">
      <View style={[styles.row, { gap: s.lcRowGap }]}>
        <PhotoButton name={card.name} face={card.face} />
        <View style={styles.text}>
          <CardText textStyle="lcRowB" testID="profile-name">
            {card.name}
          </CardText>
          <CardText textStyle="lcRowDivSpan">{t('friend.readerNo', { no: readerNumber(card.readerNo) })}</CardText>
          <CardText textStyle="lcRowDivSpan">{t('friend.since', { date: monthYear(card.memberSince) })}</CardText>
        </View>
      </View>
      <View style={[styles.stamps, { right: s.meCardStampsRight, bottom: s.meCardStampsBottom, gap: s.meCardStampsGap }]}>
        <Stamp text={t('friend.stampLeague', { rank: ordinal(profile.league.rank) })} ink="blue" inRow />
        <Stamp text={t('friend.stampStreak', { d: profile.streak })} inRow />
      </View>
    </LibraryCard>
  );
});

/** `.av-wrap` with `.av-cam` (app.css:840-843): the face, and the camera that changes it (61.2). */
const PhotoButton = memo(function PhotoButton({ name, face }: { readonly name: string; readonly face: MyProfile['card']['face'] }) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const saveCard = useSaveCardMutation();
  const picking = useRef(false);
  const [failed, setFailed] = useState(false);

  const change = async () => {
    if (picking.current) return;
    picking.current = true;
    setFailed(false);
    try {
      const picked = await pickPhoto();
      if (picked.kind === 'cancelled') return;
      const crop = picked.kind === 'ok' ? await cropToSquare192(picked.picture.uri) : null;
      const kept = crop?.kind === 'ok' ? await saveKeptPhoto(crop.uri) : null;
      if (kept?.kind !== 'ok') {
        setFailed(true);
        return;
      }
      await saveCard.mutateAsync({ name, face: { kind: 'photo' } });
      useOnboardingStore.getState().update({ face: { kind: 'photo', path: kept.path } });
    } catch {
      setFailed(true);
    } finally {
      picking.current = false;
    }
  };

  const slop = -s.avCamBeforeTop;
  return (
    <View>
      <View style={styles.wrap}>
        <Avatar picture={{ kind: 'face', choice: face }} big />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t('profile.photo')}
          hitSlop={slop}
          onPress={change}
          style={({ pressed }) => [
            styles.cam,
            {
              right: s.avCamRight,
              bottom: s.avCamBottom,
              width: s.avCamWidth,
              height: s.avCamHeight,
              borderRadius: s.avCamWidth / 2,
              backgroundColor: tokens.colour.avCamBackground,
              boxShadow: [...tokens.shadow.avCam],
            },
            pressed && { transform: [{ scale: s.avCamActiveScale }] },
          ]}
          testID="profile-photo"
        >
          <Icon name="camera" size={tokens.text.avCam.fontSize} colour="avCamColor" />
        </Pressable>
      </View>
      {failed ? <FieldHint text={t('profile.photoFailed')} tone="bad" live /> : null}
    </View>
  );
});

/**
 * Whether a photo face is toned after dark, as on the Card_Screen (`card-photo-tone`): the same switch
 * here, where the photo is changed, so it can be untinted without going back to the card (UI review).
 * It shows for a photo only and applies at once.
 */
function PhotoTone({ face }: { readonly face: MyProfile['card']['face'] }) {
  const t = useCopy();
  const s = useTokens().size;
  const toned = useUiStore((st) => st.keptPhotoToned);
  if (face.kind !== 'photo') return null;
  return (
    <ToggleRow
      testID="profile-photo-tone"
      label={t('card.photoTone')}
      detail={t('card.photoToneDetail')}
      value={toned}
      onChange={(next) => useUiStore.getState().update({ keptPhotoToned: next })}
      style={{ marginTop: s.twin2MarginTop, paddingHorizontal: 0 }}
    />
  );
}

/** "Finished": the finished Spines over the plate "{n} books" (61.3). */
function Finished() {
  const library = useLibrary(useContentVariant());
  return (
    <QuerySection query={library} placeholderHeight={0}>
      {(lib) => <FinishedBooks library={lib} />}
    </QuerySection>
  );
}

function FinishedBooks({ library }: { readonly library: Library }) {
  const t = useCopy();
  const s = useTokens().size;
  const open = useOpen();
  const ids = useMemo(() => library.finished.map((f) => f.bookId), [library]);
  const books = useBooks(ids).data ?? [];
  const n = library.finished.length;
  return (
    <View style={{ marginTop: s.blockMarginTop }} testID="profile-finished">
      <BlockHead title={t('profile.finished')} action={{ label: t('profile.wholeShelf'), onPress: () => open('shelf', { shelf: 'finished' }) }} />
      <Niche variant="short" accessibilityLabel={t('profile.finished')}>
        {books.map((book: CatalogueBook) => (
          <Spine key={book.id} book={book.spine} done onPress={() => open('book', { book: book.id })} testID={`profile-spine-${book.id}`} />
        ))}
      </Niche>
      <Ledge>
        <BrassPlate label={n === 1 ? t('profile.finishedPlateOne') : t('profile.finishedPlate', { n })} testID="profile-plate" />
      </Ledge>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  row: { flexDirection: 'row', alignItems: 'center' },
  text: { flex: 1, minWidth: 0 },
  // .me-card .stamps { position: absolute; display: flex }
  stamps: { position: 'absolute', flexDirection: 'row' },
  // .av-wrap { position: relative; flex: none }
  wrap: { position: 'relative', flexGrow: 0, flexShrink: 0 },
  // .av-cam { position: absolute; display: grid; place-items: center }
  cam: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});
