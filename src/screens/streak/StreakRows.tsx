/**
 * The Streak_Screen's four rows (index.html:349-354, Requirements 28.7, 28.8, 28.10): Freezes with
 * "Buy for 200 XP", the Friend_Streak with PixelPioneer, the next Streak seal and "If you miss a day".
 * Only the first `li` is itself a `.row`, so no `.row+.row` rule draws between them.
 *
 * UI review: XP is one currency. The Freezes row names the XP the User has and, when buying would
 * cost league places, the place it would leave them in; the store holds at most 2 (a 7-night streak
 * earns one), so the button says so when it is full.
 */
import { memo, useState } from 'react';

import { Avatar, WaxSeal } from '@/components/cards';
import { Button, DoneButton, ListRow, RowIcon } from '@/components/controls';
import { useCopy } from '@/copy';
import type { StreakInfo } from '@/domain';
import { nextStreakSeal } from '@/engines/progressViews';
import { useOpen } from '@/navigation';
import { useBuyFreezeMutation, useFriendProfile, useFriendStreak, useLeague } from '@/query';
import { MAX_FREEZES } from '@/engines/streak';
import { ordinal } from '@/engines/format';

import { useAvatarPicture } from '../today/parts/readerPicture';
import { Press } from '../today/parts/Well';

/** `<a class="row" href="#friend" data-who="pixel">` (index.html:351). */
const FRIEND_STREAK_WHO = 'pixel';
/** "Buy for 200 XP" (28.7). */
const FREEZE_PRICE_XP = 200;

function FreezeRow({ streak }: { readonly streak: StreakInfo }) {
  const t = useCopy();
  const buy = useBuyFreezeMutation();
  // The count the confirmation names, fixed at the press: the store grows by one once it succeeds.
  const [doneCount, setDoneCount] = useState<number | null>(null);
  const f = streak.freezes;
  const full = f >= MAX_FREEZES && doneCount === null;
  const label = full ? t('streak.storeFull') : t('streak.buyFreeze');
  // buying spends league XP too: the place it would leave the User in, when that is lower
  const rows = useLeague().data?.rows ?? [];
  const you = rows.find((r) => r.you);
  const after = you === undefined ? null : 1 + rows.filter((r) => !r.you && r.xp > you.xp - FREEZE_PRICE_XP).length;
  const drop = you !== undefined && after !== null && after > you.rank ? after : null;
  const detail = full
    ? t('streak.freezeCovers')
    : drop !== null
      ? t('streak.balanceDrop', { xp: streak.xpBalance, place: ordinal(drop) })
      : t('streak.balance', { xp: streak.xpBalance });
  // A purchase may take the balance under 200; the bought button keeps its Done_State.
  const end =
    !full && (streak.xpBalance >= FREEZE_PRICE_XP || doneCount !== null) ? (
      <DoneButton
        size="small"
        variant="coal"
        label={label}
        doneLabel={t('streak.inStore', { n: doneCount ?? f + 1 })}
        run={() => {
          setDoneCount(f + 1);
          return buy.mutateAsync().then(
            () => undefined,
            (reason: unknown) => {
              setDoneCount(null);
              throw reason;
            },
          );
        }}
        testID="streak-buy"
      />
    ) : (
      <Button size="small" variant="coal" label={label} disabled testID="streak-buy" />
    );
  return (
    <ListRow
      leading={<RowIcon icon="snowflake" />}
      title={f === 1 ? t('streak.freezeInStore') : t('streak.freezesInStore', { f })}
      detail={detail}
      end={end}
      testID="streak-freezes"
    />
  );
}

function FriendRow() {
  const t = useCopy();
  const open = useOpen();
  const picture = useAvatarPicture();
  const friend = useFriendProfile(FRIEND_STREAK_WHO).data;
  const days = useFriendStreak(FRIEND_STREAK_WHO).data;
  if (friend === undefined || days === undefined) return null;
  const name = friend.reader.name;
  return (
    <ListRow
      leading={<Avatar picture={picture(friend.reader.avatar)} />}
      title={days === 1 ? t('streak.friendDay', { name }) : t('streak.friendDays', { d: days, name })}
      detail={t('streak.friendNeeds')}
      endIcon="caret-right"
      onPress={() => open('friend', { who: FRIEND_STREAK_WHO })}
      testID="streak-friend"
    />
  );
}

export const StreakRows = memo(function StreakRows({ streak }: { readonly streak: StreakInfo }) {
  const t = useCopy();
  const open = useOpen();
  const seal = nextStreakSeal(streak.longest);
  const toGo = seal === null ? 0 : seal - streak.current;
  return (
    <Press rows testID="streak-rows">
      <FreezeRow streak={streak} />
      <FriendRow />
      {seal !== null ? (
        <ListRow
          leading={<WaxSeal emblem="fire-simple" tone="gold" pressed size="sm" />}
          title={t('streak.nextSeal', { t: seal })}
          detail={toGo === 1 ? t('streak.toGoOne') : t('streak.toGo', { n: toGo })}
          endIcon="caret-right"
          onPress={() => open('seals')}
          testID="streak-seal"
        />
      ) : null}
      <ListRow
        leading={<RowIcon icon="fire-simple" />}
        title={t('streak.ifMiss')}
        detail={t('streak.morningAfter')}
        endIcon="caret-right"
        onPress={() => open('lapsed')}
        testID="streak-lapsed"
      />
    </Press>
  );
});
