/**
 * The Today_Screen's `.topbar` (index.html:244-247, app.css:98-104, 355-360, Requirements 27.1, 27.2,
 * 27.10, 30.7): the profile link with the User's face, league and weekly rank; the Inbox button with
 * the unread `.dot` while any item is unread; and the streak chip with the User's XP.
 *
 *   .topbar{display:flex;justify-content:space-between;align-items:center;margin-bottom:16px}
 *   .me{display:flex;align-items:center;gap:10px}   .topbar .right{display:flex;align-items:center;gap:6px}
 *   .dot::after{top:9px;right:9px;width:9px;height:9px;border-radius:50%;background:var(--ember);box-shadow:0 0 0 2px var(--paper)}
 *   .streak{height:40px;padding:0 14px 0 10px;border-radius:20px;background:var(--well);border:3px solid var(--coal-rim)}
 *   a.streak:active{transform:translateY(2px)}
 */
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useAnimatedStyle } from 'react-native-reanimated';

import { Avatar } from '@/components/cards';
import { IconButton, hitSlopFor, usePressFeedback } from '@/components/controls';
import { AnimatedShadowView } from '@/components/controls/InsetShadow';
import { Icon } from '@/components/vector';
import { useCopy } from '@/copy';
import { GuideTarget } from '@/guide/GuideTarget';
import { ordinal } from '@/engines/format';
import { useOpen } from '@/navigation';
import { useInboxUnreadCount, useLeagueStanding, useStreak } from '@/query';
import { ThemedText } from '@/theme/ThemedText';
import { useTokens } from '@/theme/ThemeProvider';

import { useAvatarPicture } from './parts/readerPicture';


interface ChipProps {
  readonly days: number;
  readonly xp: number;
  readonly onPress: () => void;
}

/**
 * The `.streak` chip, holding the User's XP too (device review, 30 Nov): the fire and the streak, a
 * thin rule, and the XP with its unit in the small type. Two separate chips beside the Inbox button
 * left the top bar cramped.
 */
function StreakXpChip({ days, xp, onPress }: ChipProps) {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const { progress, onPressIn, onPressOut } = usePressFeedback(true);
  const drop = s.aStreakActiveTranslateY;
  const press = useAnimatedStyle(() => ({ transform: [{ translateY: drop * progress.value }] }));
  return (
    <Pressable
      testID="today-streak"
      accessibilityRole="link"
      accessibilityLabel={`${t('today.streakLabel', { s: days })}. ${t('today.xpLabel', { xp })}`}
      hitSlop={hitSlopFor({ height: s.streakHeight })}
      onPress={onPress}
      onPressIn={onPressIn}
      onPressOut={onPressOut}
    >
      <AnimatedShadowView
        style={[
          styles.chip,
          {
            height: s.streakHeight,
            paddingLeft: s.streakPaddingLeft,
            paddingRight: s.streakPaddingRight,
            gap: s.streakGap,
            borderRadius: s.streakBorderRadius,
            borderWidth: s.streakBorderWidth,
            borderColor: tokens.colour.streakBorderColor,
            backgroundColor: tokens.colour.streakBackground,
            boxShadow: [...tokens.shadow.streak],
          },
          press,
        ]}
      >
        <Icon name="fire-simple" size={s.streakIconFontSize} colour="streakIconColor" />
        <ThemedText textStyle="streak" colour="streakColor">
          {String(days)}
        </ThemedText>
        <View
          style={[
            styles.rule,
            { width: s.streakBorderWidth / 2, marginHorizontal: s.streakGap / 2, backgroundColor: tokens.colour.streakBorderColor },
          ]}
        />
        <View style={styles.xp} testID="today-xp">
          <ThemedText textStyle="streak" colour="streakColor">
            {String(xp)}
          </ThemedText>
          <ThemedText textStyle="meSmall" colour="darkLeadColor" style={{ marginLeft: s.streakGap / 2 }}>
            {t('today.xpUnit')}
          </ThemedText>
        </View>
      </AnimatedShadowView>
    </Pressable>
  );
}

export const TodayTopBar = memo(function TodayTopBar() {
  const t = useCopy();
  const tokens = useTokens();
  const s = tokens.size;
  const open = useOpen();
  const picture = useAvatarPicture();
  const standing = useLeagueStanding().data;
  const unread = useInboxUnreadCount().data ?? 0;
  const streak = useStreak().data;
  const place =
    standing === undefined
      ? null
      : { rank: ordinal(standing.rank), size: standing.size };

  return (
    <View style={[styles.bar, { marginBottom: s.topbarMarginBottom }]} testID="today-topbar">
      <GuideTarget id="rank" style={styles.rank}>
        <Pressable
          testID="today-profile"
          accessibilityRole="link"
          accessibilityLabel={place === null ? undefined : t('today.profileLabel', place)}
          hitSlop={hitSlopFor({ height: s.avWidth })}
          // the week's global ranking, under Compete (UI review)
          onPress={() => open('league')}
          style={[styles.me, { gap: s.meGap }]}
        >
          <Avatar picture={picture({ kind: 'self' })} />
          {place !== null ? (
            <View>
              <ThemedText textStyle="meB">{t('today.leagueTitle')}</ThemedText>
              <ThemedText textStyle="meSmall" colour="meSmallColor" style={{ marginTop: s.meSmallMarginTop }}>
                {t('today.leagueRank', { rank: place.rank, size: place.size })}
              </ThemedText>
            </View>
          ) : null}
        </Pressable>
      </GuideTarget>
      <View style={[styles.right, { gap: s.topbarRightGap }]}>
        <View>
          <IconButton
            icon="bell"
            variant="pb"
            accessibilityLabel={unread > 0 ? t('today.inboxNew', { n: unread }) : t('today.inbox')}
            onPress={() => open('inbox')}
            testID="today-inbox"
          />
          {unread > 0 ? (
            <View
              pointerEvents="none"
              testID="today-inbox-dot"
              style={[
                styles.dot,
                {
                  top: s.dotAfterTop,
                  right: s.dotAfterRight,
                  width: s.dotAfterWidth,
                  height: s.dotAfterHeight,
                  borderRadius: s.dotAfterWidth / 2,
                  backgroundColor: tokens.colour.dotAfterBackground,
                  boxShadow: [...tokens.shadow.dotAfter],
                },
              ]}
            />
          ) : null}
        </View>
        {streak !== undefined ? (
          <GuideTarget id="streak">
            <StreakXpChip days={streak.current} xp={streak.xpBalance} onPress={() => open('streak')} />
          </GuideTarget>
        ) : null}
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  bar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  me: { flexDirection: 'row', alignItems: 'center', flexShrink: 1 },
  // the Guide's mark round the face and rank: it shrinks as the link inside it did
  rank: { flexShrink: 1 },
  right: { flexDirection: 'row', alignItems: 'center' },
  dot: { position: 'absolute' },
  // display: flex; align-items: center
  chip: { flexDirection: 'row', alignItems: 'center' },
  rule: { alignSelf: 'stretch', marginVertical: 9 },
  xp: { flexDirection: 'row', alignItems: 'baseline' },
});
